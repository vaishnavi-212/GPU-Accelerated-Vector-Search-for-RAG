import React, { memo, useState, useEffect, useRef } from "react";
import VectorSpace from "./VectorSpace";
import { sequence, Workers, useVisible } from "./Instruments";
const stages = [
  [
    "PDF ingestion",
    "A PDF arrives as bytes. The server opens the file and extracts text one page at a time.",
    "pypdf.PdfReader reads the upload from memory. Blank pages are skipped and whitespace is collapsed. Each passage keeps its source page.",
  ],
  [
    "Text chunking",
    "A long page becomes shorter passages. Neighboring passages share some words so a thought can cross a boundary.",
    "The MiniLM tokenizer splits each page into windows of up to 200 tokens. A stride of 160 keeps 40 tokens in common. Windows stop at the page boundary.",
  ],
  [
    "Semantic embedding",
    "MiniLM turns each passage into a numerical description of its meaning.",
    "sentence-transformers/all-MiniLM-L6-v2 produces 384 L2-normalized components. The point diagram is a conceptual simplification, not a projection of measured embeddings.",
  ],
  [
    "Vector organization",
    "Related passages may appear near each other. Drag to rotate the example or adjust the zoom.",
    "The engines retain float32 vectors in GPU memory. Search scores all rows directly. The illustrated clusters are not stored groups or a separate vector database.",
  ],
  [
    "Query processing",
    "The question becomes a vector in the same space. A similar direction suggests a relevant passage.",
    "The server encodes the query with the same normalized MiniLM model. The example uses spatial proximity for illustration. Actual retrieval uses a 384-component dot product.",
  ],
  [
    "CPU versus GPU",
    "One CPU thread scores vectors in sequence. The GPU divides the work among many threads.",
    "The naive kernel assigns a thread to each vector. The warp kernels use 32 cooperating lanes per vector. Animation speed does not encode measured latency.",
  ],
  [
    "Native CUDA",
    "The GPU shares the query across threads. Each warp combines partial products to produce a score.",
    "V1 reads scalar floats. V2 uses aligned float4 loads. Both stage the query in shared memory, synchronize the block and reduce sums with warp shuffles.",
  ],
  [
    "Similarity scoring",
    "Multiply matching components and add them together. A larger score means closer alignment.",
    "For normalized vectors, cosine similarity equals the dot product. This two-dimensional example uses q = (1, 0) and v = (cos θ, sin θ). The real kernel sums 384 products.",
  ],
  [
    "Top-K selection",
    "Only the best matching passages are needed. Change K to see how many survive.",
    "V1 transfers every float score to the CPU. V2 selects local candidates, merges them hierarchically on the GPU and transfers K pairs of int32 IDs and float32 scores.",
  ],
  [
    "Grounded response",
    "The question and page-labeled passages give Gemini context for a response. If generation fails, the server can return retrieved excerpts.",
    "Both search paths run. V2 results are selected only if validated and faster than V1. Gemini defaults to gemini-3.1-flash-lite. Retrieval-only mode requires a working backend and retrieved sources.",
  ],
];
const pad = (i) => String(i + 1).padStart(2, "0");
function Diagram({ step, paused }) {
  const [choice, set] = useState(step === 7 ? 45 : step === 8 ? 4 : 0);
  const tabs = (labels) => (
    <div className="switches">
      {labels.map((label, i) => (
        <button key={label} aria-pressed={choice === i} onClick={() => set(i)}>
          {label}
        </button>
      ))}
    </div>
  );
  const slider = (name, max, value, min = 0) => (
    <label>
      {name}{" "}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(+e.target.value - min)}
      />
    </label>
  );
  if (step === 0)
    return (
      <>
        <div className="sheets">
          {sequence(3, (i) => (
            <div key={i} style={{ "--page": i - 1 }}>
              <b>PDF / {pad(i)}</b>
              {sequence(7, (j) => (
                <i key={j} />
              ))}
            </div>
          ))}
        </div>
        <p>Upload → Parse pages → Extract text</p>
      </>
    );
  if (step === 1)
    return (
      <>
        <div className="chunks">
          {sequence(3, (i) => (
            <button
              key={i}
              aria-pressed={i === choice}
              onClick={() => set(i)}
              style={{ marginLeft: i * 28 + "%" }}
            >
              {" "}
              {i * 160 + 1}–{i * 160 + 200}
            </button>
          ))}
        </div>
        {tabs(["Chunk 1", "Chunk 2", "Chunk 3"])}
        <p>
          Example page · tokens {choice * 160 + 1}–{choice * 160 + 200}. Cyan
          marks shared text.
        </p>
      </>
    );
  if (step === 2)
    return (
      <>
        <svg
          className="embedding"
          viewBox="0 0 360 216"
          role="img"
          aria-label="A passage enters MiniLM. Components of one vector converge on one conceptual point."
        >
          <rect x="8" y="24" width="86" height="32" rx="4" fill="#1b3043" />
          <text x="51" y="45">
            Passage
          </text>
          <path
            className="flow"
            d="M94 40H145M181 56V75H81V92"
            stroke="#91ee69"
            fill="none"
          />
          <rect
            x="145"
            y="24"
            width="74"
            height="32"
            rx="4"
            fill="#1c3723"
            stroke="#91ee69"
          />
          <text x="182" y="45">
            MiniLM
          </text>
          <g stroke="#42637d" fill="none">
            <path d="M199 146l75 -30 75 30 -75 30Z M274 176V74" />
            {sequence(5, (i) => (
              <path
                key={i}
                d={`M${211 + i * 15} ${141 - i * 6}l75 30 M${337 - i * 15} ${141 - i * 6}l-75 30`}
              />
            ))}
          </g>
          {sequence(24, (i) => (
            <circle
              key={i}
              cx={275 + Math.sin(i * 3) * 44}
              cy={124 + Math.cos(i * 5) * 23}
              r="2"
              fill="#46d4ed"
            />
          ))}
          {sequence(48, (i) => {
            const x = 16 + (i % 8) * 15,
              y = 96 + Math.floor(i / 8) * 12;
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width="10"
                height="8"
                rx="2"
                fill="#91ee69"
                style={{ "--dx": 272 - x + "px", "--dy": 117 - y + "px" }}
              />
            );
          })}
          <text x="78" y="200">
            384 components
          </text>
          <text x="274" y="200">
            One point
          </text>
        </svg>
        <p>Illustrative component sample · simplified 3D space</p>
      </>
    );
  if (step === 3 || step === 4)
    return (
      <>
        <VectorSpace
          mode={step === 3 ? "index" : "query"}
          stopped={paused}
          zoom={step === 3 ? 1 + choice / 100 : 1}
          neighbors={step === 4 ? choice + 1 : 5}
        />
        {step === 3 ? (
          slider("Zoom", 50, choice)
        ) : (
          <>
            {tabs(["Top 1", "Top 2", "Top 3"])}
            <p>Question → MiniLM → nearest illustrative neighbors</p>
          </>
        )}
      </>
    );
  if (step === 5)
    return (
      <>
        <Workers />
        <p>Each tile represents work on a vector. Timing is illustrative.</p>
      </>
    );
  if (step === 6)
    return (
      <>
        <div className="cuda">
          <b>Device memory</b>
          <span>↓</span>
          <b>Shared query</b>
          <div>
            {sequence(32, (i) => (
              <i key={i} style={{ "--delay": -i * 0.07 + "s" }} />
            ))}
          </div>
          <b>Σ → score</b>
        </div>
        {tabs(["Block", "Warp", "V1", "V2"])}
        <p>
          {
            [
              "A V2 scoring block has 256 threads in eight warps.",
              "The 32 lanes shown cooperate on one vector.",
              "Scalar loads → warp reduction → CPU ranking.",
              "Four floats per load → warp reduction → GPU ranking.",
            ][choice]
          }
        </p>
      </>
    );
  if (step === 7) {
    const x = Math.cos((choice * Math.PI) / 180),
      y = Math.sin((choice * Math.PI) / 180);
    return (
      <>
        <svg className="angle" viewBox="-115 -110 230 145">
          <path
            stroke="#4a6076"
            d="M-100 0H100M0 -100V20M-95 0A95 95 0 0 1 95 0"
            fill="none"
          />
          <path stroke="#91ee69" strokeWidth="3" d="M0 0H95" />
          <path
            stroke="#46d4ed"
            strokeWidth="3"
            d={`M0 0L${95 * x} ${-95 * y}`}
          />
          <path className="flow" stroke="white" d={`M${95 * x} 0v${-95 * y}`} />
        </svg>
        {slider("Angle " + choice + "°", 180, choice)}
        <code>
          1 × {x.toFixed(3)} + 0 × {y.toFixed(3)} = {x.toFixed(3)}
        </code>
      </>
    );
  }
  if (step === 8) {
    const k = choice + 1;
    return (
      <>
        <div className="ranked">
          {sequence(20, (i) => (
            <i
              key={i}
              style={{ "--delay": i * 0.025 + "s" }}
              className={i < k ? "keep" : ""}
            >
              {i + 1}
            </i>
          ))}
        </div>
        {slider("Top " + k, 20, k, 1)}
        <p>
          Example · 20 ranked candidates
          <br />
          V1 transfers 80 bytes · V2 transfers {k * 8} bytes
        </p>
      </>
    );
  }
  return (
    <>
      {tabs(["Generation", "Retrieval only"])}
      <div className="assembly" key={choice}>
        <b>Question</b> + <b>Passages</b>
        <span>↓</span>
        <b>{choice ? "Extract excerpts" : "Gemini Flash-Lite"}</b>
        <span>↓</span>
        <strong>
          {choice ? "Retrieved evidence" : "Answer with page citations"}
        </strong>
      </div>
    </>
  );
}
function Stage({ index, paused, setPaused, technical, toggle, active }) {
  const [ref, visible] = useVisible();
  return (
    <div
      ref={ref}
      className={"plate stage " + (paused || !visible ? "stopped" : "")}
    >
      <div className="eyebrow">Illustration / {pad(index)} of 10</div>
      <h2>{stages[index][0]}</h2>
      <div className="demo" key={index}>
        <Diagram step={index} paused={paused || !visible || !active} />
      </div>
      <div className="switches">
        <button onClick={() => setPaused(!paused)}>
          {paused ? "Resume" : "Pause"}
        </button>
        <button onClick={toggle}>
          {technical ? "Simple explanation" : "Technical explanation"}
        </button>
      </div>
    </div>
  );
}
function Replay({ jump }) {
  const [ref, visible] = useVisible();
  const [current, set] = useState(0),
    [run, play] = useState(false),
    [started, show] = useState(false);
  useEffect(() => {
    if (!visible || !run) return;
    const timer = setTimeout(() => {
      if (current === 9) play(false);
      else set(current + 1);
    }, 2200);
    return () => clearTimeout(timer);
  }, [current, run, visible]);
  return (
    <section className="plate replay" ref={ref}>
      <div className="eyebrow">Pipeline replay · illustration</div>
      <h2>From PDF to response</h2>
      <div className="reel">
        {stages.map(([title], i) => (
          <button
            key={title}
            aria-pressed={i === current}
            onClick={() => {
              set(i);
              play(false);
              show(true);
            }}
          >
            {pad(i)} {title}
          </button>
        ))}
      </div>
      <p>{stages[current][1]}</p>
      <div className="switches">
        <button
          onClick={() => {
            set(0);
            show(true);
            play(true);
          }}
        >
          Replay
        </button>
        <button
          onClick={() => {
            show(true);
            play(!run);
          }}
        >
          {run ? "Pause" : "Resume"}
        </button>
        <button
          onClick={() => {
            set(0);
            play(false);
            show(false);
          }}
        >
          Reset
        </button>
        <button onClick={() => jump(current)}>Explore stage</button>
      </div>
      {started && (
        <div
          key={current}
          className={"demo " + (!run || !visible ? "stopped" : "")}
        >
          <Diagram
            step={current}
            paused={
              !run ||
              !visible ||
              matchMedia("(prefers-reduced-motion: reduce)").matches
            }
          />
        </div>
      )}
      <details>
        <summary>Technical details</summary>
        {stages[current][2]}
      </details>
    </section>
  );
}
export default memo(function Architecture() {
  const [active, set] = useState(0),
    [technical, mode] = useState(false),
    [paused, setPaused] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  const [mobile, small] = useState(
    () => matchMedia("(max-width:900px)").matches,
  );
  const refs = useRef([]);
  useEffect(() => {
    const media = matchMedia("(max-width:900px)");
    const change = () => small(media.matches);
    let frame;
    const read = () => {
      frame = null;
      let next = 0;
      refs.current.forEach((el, i) => {
        if (el.getBoundingClientRect().top < innerHeight * 0.49) next = i;
      });
      set(next);
    };
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    media.addEventListener("change", change);
    window.addEventListener("scroll", scroll);
    window.addEventListener("resize", scroll);
    return () => {
      cancelAnimationFrame(frame);
      media.removeEventListener("change", change);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", scroll);
    };
  }, []);
  function jump(i) {
    refs.current[i].scrollIntoView({ block: "start" });
    set(i);
  }
  const stage = (index) => (
    <Stage
      active={active === index}
      index={index}
      technical={technical}
      toggle={() => mode(!technical)}
      paused={paused}
      setPaused={setPaused}
    />
  );
  return (
    <>
      <div className="story">
        <div className="pin">
          <div className="steps">
            {stages.map(([name], i) => (
              <button
                key={name}
                aria-label={name}
                title={name}
                aria-current={active === i ? "step" : undefined}
                onClick={() => jump(i)}
              >
                {pad(i)}
              </button>
            ))}
          </div>
          {!mobile && stage(active)}
        </div>
        <div>
          {stages.map(([name, plain, detail], i) => (
            <article
              key={name}
              className={active === i ? "current" : ""}
              ref={(el) => (refs.current[i] = el)}
            >
              <div className="eyebrow">Stage {pad(i)}</div>
              <h3>{name}</h3>
              <p>{technical ? detail : plain}</p>
              <details>
                <summary>
                  {technical ? "In plain language" : "Technical details"}
                </summary>
                <p>{technical ? plain : detail}</p>
              </details>
              {mobile && stage(i)}
            </article>
          ))}
        </div>
      </div>
      <Replay jump={jump} />
    </>
  );
});
