import React from "react";
const paths = [
  ["CPU", "Sequential", "CPU ranking", "Top-K", "cpu"],
  ["Naive CUDA", "Thread per vector", "Similarity scores", "", "naive"],
  ["CUDA V1", "Warp reduction", "Transfer scores", "CPU Top-K", "v1"],
  ["CUDA V2", "Vectorized scoring", "GPU Top-K", "Transfer K", "v2"],
];
export default function ExecutionPaths() {
  return (
    <section className="panel">
      <div className="eyebrow">Conceptual diagram · independent paths</div>
      <h2>From vectors to ranked results</h2>
      <div className="compact-paths">
        {paths.map(([name, method, stage, end, color], index) => (
          <div key={name} style={{ color: "var(--" + color + ")" }}>
            <strong>{name}</strong>
            <svg width="100" height="28" aria-hidden="true">
              <path d="M1 14H99" className="flow" stroke="currentColor" />
              {Array.from({ length: index ? 5 : 1 }, (_, i) => (
                <rect
                  key={i}
                  x="26"
                  y={index ? i * 5 + 2 : 12}
                  width="48"
                  height="3"
                  fill="currentColor"
                />
              ))}
            </svg>
            <p>{[method, stage, end].filter(Boolean).join(" → ")}</p>
          </div>
        ))}
      </div>
      <div className="wide-paths">
        <svg
          className="paths"
          viewBox="0 0 780 248"
          role="img"
          aria-label="Sequential CPU and parallel CUDA scoring. V1 transfers all scores for CPU ranking. V2 ranks on GPU before transfer."
        >
          {paths.map(([name, method, stage, end, color], i) => (
            <g
              key={name}
              transform={`translate(0 ${32 + i * 61})`}
              style={{ color: "var(--" + color + ")" }}
            >
              <text fill="currentColor" y="5">
                {name}
              </text>
              <path
                className="flow"
                d={"M118 0H" + (end ? 648 : 475)}
                stroke="currentColor"
              />
              {[0, 1, 2].map((j) => (
                <path
                  key={j}
                  transform={`translate(146 ${7 - j * 7})`}
                  d="M-18 0L0 -8L18 0L0 8Z"
                  fill="var(--surface)"
                  stroke="currentColor"
                />
              ))}
              {Array.from({ length: i ? 6 : 1 }, (_, j) => (
                <rect
                  key={j}
                  x="210"
                  y={(i ? j * 6 - 15 : 0) - 2}
                  width="48"
                  height="4"
                  fill="currentColor"
                />
              ))}
              {[method, stage, end].map(
                (label, j) =>
                  label && (
                    <g key={j} transform={`translate(${[360, 541, 712][j]} 0)`}>
                      <rect
                        x={j === 2 ? -62 : -78}
                        y="-18"
                        rx="6"
                        width={j === 2 ? 124 : 156}
                        height="36"
                        fill="var(--bg)"
                        stroke="var(--border)"
                      />
                      <text textAnchor="middle" fill="var(--text)" y="5">
                        {label}
                      </text>
                    </g>
                  ),
              )}
            </g>
          ))}
        </svg>
      </div>
    </section>
  );
}
