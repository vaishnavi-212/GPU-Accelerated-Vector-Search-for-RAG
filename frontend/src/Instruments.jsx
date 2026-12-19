import React, { memo, useEffect, useRef, useState } from "react";
import {
  FileText,
  Grid3X3,
  Database,
  Cpu,
  ListOrdered,
  MessageSquare,
  Search,
  Check,
  X,
  Minus,
} from "lucide-react";

export const sequence = (length, render) =>
  Array.from({ length }, (_, i) => render(i));
export function useVisible() {
  const ref = useRef(null);
  const [visible, set] = useState(false);
  useEffect(() => {
    let intersects = false;
    const sync = () => set(intersects && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      intersects = entry.isIntersecting;
      sync();
    });
    observer.observe(ref.current);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return [ref, visible];
}
export function Instrument({ children, className = "" }) {
  const [ref, visible] = useVisible();
  return (
    <div
      ref={ref}
      className={className + " instrument" + (visible ? "" : " stopped")}
    >
      {children}
    </div>
  );
}
const nodes = [
  [
    FileText,
    "Document",
    "PyPDF extracts text page by page. Overlapping passages retain their page numbers.",
  ],
  [
    Grid3X3,
    "Embedding",
    "MiniLM converts each passage to a normalized vector with 384 components.",
  ],
  [
    Database,
    "GPU index",
    "The native engines keep document vectors in device memory for repeat searches.",
  ],
  [
    Cpu,
    "CUDA search",
    "Each warp compares a passage with the question using a dot product.",
  ],
  [
    ListOrdered,
    "Top-K",
    "V1 ranks scores on the CPU. V2 ranks on the GPU and returns IDs and scores.",
  ],
  [
    MessageSquare,
    "Response",
    "Gemini uses the retrieved context when available. Retrieval-only mode returns excerpts.",
  ],
];
export const Pipeline = memo(function Pipeline({ query = false }) {
  const [active, set] = useState(0);
  const stages = query
    ? [
        [
          Search,
          "Query",
          "The server encodes the question using the same model as the document.",
        ],
        nodes[1],
        ...nodes.slice(3),
      ]
    : nodes;
  return (
    <Instrument className="plate pipeline-strip">
      <div className="eyebrow">Conceptual flow · select a stage</div>
      <div className="stations">
        {stages.map(([Icon, label], i) => (
          <button
            key={label}
            aria-pressed={active === i}
            onClick={() => set(i)}
          >
            <Icon size={19} />
            {label}
          </button>
        ))}
      </div>
      <p>{stages[active][2]}</p>
    </Instrument>
  );
});
export function Workers() {
  return (
    <Instrument className="workers">
      {["CPU · sequential", "GPU · parallel"].map((label, row) => (
        <div key={label}>
          <span>{label}</span>
          <div>
            {sequence(32, (i) => (
              <i
                key={i}
                style={{
                  "--delay": -(row ? Math.floor(i / 8) * 0.55 : i * 0.07) + "s",
                }}
              />
            ))}
          </div>
        </div>
      ))}
    </Instrument>
  );
}
export function Miniature({ type }) {
  if (type === 0) return <Workers />;
  return (
    <Instrument className="mini">
      <svg
        viewBox="0 0 200 42"
        role="img"
        aria-label={
          [
            "",
            "Illustrative latency interval",
            "Illustrative score compression to five results",
            "16 recorded passes",
          ][type]
        }
      >
        {type === 1 ? (
          <>
            <path stroke="currentColor" d="M6 10V34M194 10V34M6 22H194" />
            {sequence(25, (i) => (
              <path key={i} d={`M${10 + i * 7.5} 18v8`} stroke="currentColor" />
            ))}
            <circle className="sweep" cx="7" cy="22" r="5" fill="var(--v1)" />
          </>
        ) : type === 2 ? (
          <>
            <path stroke="var(--muted)" fill="none" d="M75 6L125 20L75 36" />
            {sequence(32, (i) => (
              <rect
                key={i}
                x={(i % 8) * 9}
                y={4 + Math.floor(i / 8) * 9}
                width="6"
                height="6"
                fill="var(--v1)"
              />
            ))}
            {sequence(5, (i) => (
              <rect
                className="packet"
                key={i}
                x={138 + i * 12}
                y="16"
                width="9"
                height="9"
                fill="currentColor"
              />
            ))}
          </>
        ) : (
          sequence(16, (i) => (
            <g
              key={i}
              transform={`translate(${(i % 8) * 25 + 2} ${Math.floor(i / 8) * 21 + 2})`}
            >
              <rect
                width="20"
                height="16"
                rx="3"
                fill="currentColor"
                opacity=".15"
              />
              <path
                d="M5 8l3 3 7-7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </g>
          ))
        )}
      </svg>
    </Instrument>
  );
}
export function ValidationMatrix({ metrics, benchmark }) {
  const tests = [
    [
      "CPU / V1",
      metrics?.topk_match,
      "Checks whether CPU and warp CUDA return the same ordered IDs.",
    ],
    [
      "V1 / V2",
      metrics?.advanced_topk_match,
      "Checks whether hybrid and GPU-resident query rankings agree.",
    ],
    [
      "Query V2",
      metrics?.advanced_validation,
      "Query · ranking agreement and numerical errors below 1e-5.",
    ],
    [
      "CPU / GPU",
      benchmark?.topk_match,
      "Checks CPU and GPU Top-K agreement for the benchmark.",
    ],
    [
      "GPU selection",
      benchmark?.gpu_selection_match,
      "Compares GPU selection with the benchmark reference.",
    ],
    [
      "Benchmark V2",
      benchmark?.advanced_validation,
      "Advanced validation reported by the latest benchmark.",
    ],
  ];
  const [index, set] = useState(0);
  return (
    <section className="plate matrix">
      <div className="eyebrow">Latest query & benchmark · select a check</div>
      <div className="checks">
        {tests.map(([name, value], i) => {
          const Icon = value == null ? Minus : value ? Check : X;
          return (
            <button
              key={name}
              aria-pressed={index === i}
              onClick={() => set(i)}
            >
              <Icon
                size={20}
                className={value == null ? "" : value ? "pass" : "fail"}
              />
              {name}
              <small key={String(value)}>
                {value == null ? "Unavailable" : value ? "Passed" : "Failed"}
              </small>
            </button>
          );
        })}
      </div>
      <details key={index} open>
        <summary>{tests[index][0]} · test details</summary>
        <p>{tests[index][2]}</p>
      </details>
    </section>
  );
}
const parts = [
  [
    "Compute",
    "Warps of 32 threads cooperate to reduce a vector to a similarity score.",
  ],
  ["Memory", "The document vectors remain in GPU memory between questions."],
  [
    "Controller",
    "Memory controllers route reads and writes between compute units and device memory.",
  ],
  [
    "Transfer",
    "V1 copies all scores to the host. V2 sends only selected IDs and scores.",
  ],
];
export const Hardware = memo(function Hardware({ gpu }) {
  const [part, set] = useState(0);
  const [free, toggle] = useState(false);
  const used = gpu?.vram_used_gb,
    total = gpu?.vram_total_gb;
  const available = Number.isFinite(used) && total > 0;
  return (
    <section className="plate hardware">
      <div>
        <div className="eyebrow">Illustrative GPU · schematic layout</div>
        <svg
          viewBox="-40 0 500 230"
          className="chip"
          aria-label="Illustrative GPU components, selectable below"
        >
          <g transform="matrix(1 .44 -1 .44 210 8)">
            {sequence(3, (i) => (
              <rect
                key={i}
                x={i * 10}
                y={i * 10}
                width={244 - i * 20}
                height={244 - i * 20}
                fill={i === 2 ? "#111f2e" : "#1d3040"}
                stroke="#496071"
                rx="8"
              />
            ))}
            {parts.map(([name], i) => (
              <g
                key={name}
                className={part === i ? "lit" : ""}
                onClick={() => set(i)}
              >
                <title>{name}</title>
                {i === 0
                  ? sequence(64, (j) => (
                      <rect
                        key={j}
                        x={67 + (j % 8) * 14}
                        y={67 + Math.floor(j / 8) * 14}
                        width="12"
                        height="12"
                        rx="2"
                      />
                    ))
                  : i === 1
                    ? sequence(8, (j) => (
                        <rect
                          key={j}
                          x={j < 4 ? 28 : 193}
                          y={47 + (j % 4) * 40}
                          width="23"
                          height="32"
                          rx="2"
                        />
                      ))
                    : i === 2
                      ? [37, 185].map((y) => (
                          <rect
                            key={y}
                            x="67"
                            y={y}
                            width="110"
                            height="20"
                            rx="4"
                          />
                        ))
                      : sequence(8, (j) => (
                          <path
                            key={j}
                            strokeWidth="4"
                            d={`M${69 + j * 15} 209v29`}
                          />
                        ))}
              </g>
            ))}
          </g>
        </svg>
        <div className="switches">
          {parts.map(([name], i) => (
            <button key={name} aria-pressed={i === part} onClick={() => set(i)}>
              {name}
            </button>
          ))}
        </div>
        <p>{parts[part][1]}</p>
      </div>
      <div>
        <div className="eyebrow">NVIDIA compute device</div>
        <h2>{gpu?.name || "GPU unavailable"}</h2>
        {available ? (
          <>
            <div className="switches">
              {["Used", "Available"].map((name, i) => (
                <button
                  key={name}
                  aria-pressed={free === !!i}
                  onClick={() => toggle(!!i)}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="memory">
              {sequence(100, (i) => (
                <i
                  key={i}
                  style={{
                    "--fill": Math.max(
                      0,
                      Math.min(
                        1,
                        ((free ? total - used : used) / total) * 100 - i,
                      ),
                    ),
                  }}
                />
              ))}
            </div>
            <strong>
              {(free ? total - used : used).toFixed(2)} GiB{" "}
              {free ? "available" : "used"} / {total.toFixed(2)} GiB
            </strong>
          </>
        ) : (
          <p>
            {gpu?.name
              ? "Memory readings unavailable."
              : "Connect the backend with NVIDIA telemetry to measure utilization, memory, power and temperature. The schematic remains interactive."}
          </p>
        )}
        <p className="small">
          Native CUDA execution environment · Memory bandwidth is not reported.
        </p>
      </div>
    </section>
  );
});
