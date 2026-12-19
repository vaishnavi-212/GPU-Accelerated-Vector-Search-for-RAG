import React from "react";

// Preserve gaps when a utilization reading is unavailable.
export function Sparkline({ samples, series }) {
  if (samples.length < 2 || !Number.isFinite(samples.at(-1)[series]))
    return null;
  const limit = ["Temperature", "Power"].includes(series)
    ? Math.max(1, ...samples.map((row) => row[series] ?? 0))
    : 100;
  let connected = false;
  const d = samples
    .map((row, i) => {
      const value = row[series];
      if (!Number.isFinite(value)) {
        connected = false;
        return "";
      }
      const point =
        (connected ? "L" : "M") + i * 4 + " " + (31 - (value * 30) / limit);
      connected = true;
      return point;
    })
    .join(" ");
  return (
    <svg
      className="spark"
      viewBox="0 0 156 32"
      role="img"
      aria-label={series + " trend, scale 0 to " + limit}
    >
      <path
        d={d}
        fill="none"
        stroke={series === "CPU" ? "var(--cpu)" : "var(--v2)"}
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function MeasureBars({ rows, max }) {
  const valid = rows.filter((row) => Number.isFinite(row.value));
  if (!valid.length) return null;
  const ceiling = max ?? Math.max(...valid.map((row) => row.value));
  return (
    <div className="measures">
      {valid.map(({ label, value, display, color }) => (
        <div key={label} className="measure">
          <span>{label}</span>
          <div aria-hidden="true">
            <div
              style={{
                width: ceiling ? (value / ceiling) * 100 + "%" : 0,
                background: color,
              }}
            />
          </div>
          <strong>{display}</strong>
        </div>
      ))}
    </div>
  );
}
