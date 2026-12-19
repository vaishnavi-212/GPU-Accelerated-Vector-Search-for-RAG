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
