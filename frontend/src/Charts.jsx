import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LineChart,
  Line,
  Legend,
} from "recharts";

export function ScalingChart({ scalingData, ratio }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={scalingData}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />

        <XAxis
          label={{
            value: "Vectors",
            position: "insideBottom",
            fill: "var(--muted)",
          }}
          height={50}
          dataKey="vectors"
          tick={{
            fill: "var(--muted)",
            fontSize: 11,
          }}
        />

        <YAxis unit="x" tick={{ fill: "var(--muted)" }} />

        <Tooltip
          isAnimationActive={false}
          contentStyle={{
            background: "var(--surface)",
            borderColor: "var(--border)",
          }}
          formatter={(value) => [ratio(value), "V2 retrieval speedup"]}
        />

        <Line
          type="linear"
          dataKey="speedup"
          stroke="var(--v2)"
          strokeWidth={3}
          dot={{ r: 5 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
export function TelemetryChart({ telemetry }) {
  return (
    <ResponsiveContainer width="100%" height={330}>
      <LineChart data={telemetry}>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />

        <XAxis
          dataKey="time"
          tick={{
            fill: "var(--muted)",
            fontSize: 10,
          }}
        />

        <YAxis domain={[0, 100]} unit="%" tick={{ fill: "var(--muted)" }} />

        <Tooltip
          isAnimationActive={false}
          contentStyle={{
            background: "var(--surface)",
            borderColor: "var(--border)",
          }}
        />

        <Legend />

        <Line
          dataKey="GPU"
          stroke="var(--v2)"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />

        <Line
          dataKey="CPU"
          stroke="var(--cpu)"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />

        <Line
          strokeDasharray="7 4"
          dataKey="VRAM"
          stroke="var(--v1)"
          dot={false}
          isAnimationActive={false}
        />

        <Line
          strokeDasharray="3 4"
          dataKey="RAM"
          stroke="var(--naive)"
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
export function PerformanceChart({ metrics, ms, retrieval = false }) {
  if (!metrics) {
    return (
      <div className="empty">
        Run a query or benchmark to view measured performance.
      </div>
    );
  }

  const data = retrieval
    ? [
        {
          name: "CPU",
          value: metrics.cpu_retrieval_ms,
          color: "var(--cpu)",
        },
        {
          name: "Hybrid V1",
          value: metrics.gpu_retrieval_ms,
          color: "var(--v1)",
        },
        {
          name: "GPU V2",
          value: metrics.advanced_retrieval_ms,
          color: "var(--v2)",
        },
      ]
    : [
        {
          name: "CPU",
          value: metrics.cpu_ms,
          color: "var(--cpu)",
        },
        {
          name: "Naive CUDA",
          value: metrics.naive_gpu_ms,
          color: "var(--naive)",
        },
        {
          name: "Warp V1",
          value: metrics.optimized_gpu_ms,
          color: "var(--v1)",
        },
        {
          name: "Vectorized V2",
          value: metrics.advanced_gpu_ms,
          color: "var(--v2)",
        },
      ];

  const validData = data.filter((item) => item.value != null);

  if (!validData.length) {
    return <div className="empty">Timing data unavailable.</div>;
  }

  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height={270}>
        <BarChart
          data={validData}
          layout="vertical"
          margin={{ left: 5, right: 25 }}
        >
          <CartesianGrid
            stroke="var(--border)"
            strokeDasharray="3 3"
            horizontal={false}
          />
          <XAxis
            minTickGap={24}
            type="number"
            unit=" ms"
            tick={{ fill: "var(--muted)", fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={96}
            tick={{ fill: "var(--text)", fontSize: 11 }}
          />
          <Tooltip
            isAnimationActive={false}
            contentStyle={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 8,
            }}
            formatter={(value) => [
              ms(value),
              retrieval ? "Retrieval latency" : "Scoring latency",
            ]}
          />
          <Bar
            dataKey="value"
            radius={[0, 6, 6, 0]}
            isAnimationActive={false}
            barSize={17}
          >
            {validData.map((item) => (
              <Cell key={item.name} fill={item.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
