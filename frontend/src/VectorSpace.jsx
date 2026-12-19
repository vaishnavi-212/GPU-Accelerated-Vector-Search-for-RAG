import React, { memo, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";

// Illustrative coordinates only. Sort by distance from the query at the origin.
function cloud() {
  let seed = 19;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const normal = () => random() + random() + random() + random() - 2;
  const points = [];
  for (const [x, y, z, color] of [
    [-105, -45, 25, "#46d9ff"],
    [88, -60, -40, "#93ef64"],
    [56, 59, 64, "#ac98ff"],
    [-64, 55, -64, "#47e2c0"],
  ]) {
    for (let i = 0; i < 340; i++) {
      const u = normal() * 49,
        v = normal() * 26;
      points.push({
        x: x + u,
        y: y + v - u * 0.32,
        z: z + normal() * 47,
        color,
        size: 0.65 + random() ** 3 * 1.65,
      });
    }
  }
  // Leave space for five distinct foreground candidates in the default view.
  const candidates = [
    [-31, -12, 5],
    [0, -32, -7],
    [32, -7, 9],
    [21, 25, -5],
    [-19, 24, 10],
  ];
  return points
    .filter((p) => Math.hypot(p.x, p.y, p.z) > 40)
    .concat(
      candidates.map(([x, y, z]) => ({ x, y, z, color: "#bdef90", size: 2 })),
    )
    .sort((a, b) => Math.hypot(a.x, a.y, a.z) - Math.hypot(b.x, b.y, b.z));
}
function render(ctx, w, h, points, time, rotation, mode, zoom, neighbors) {
  const stage = mode === "index" ? 0 : time % 12;
  const ramp = (start) => {
    const t = Math.min(1, Math.max(0, (stage - start) / 1.3));
    return t * t * (3 - 2 * t);
  };
  const fade = 1 - ramp(10.7),
    links = ramp(2) * fade,
    chosen = ramp(4) * fade,
    isolate = ramp(6) * fade;
  const yaw = rotation + 0.36 * Math.sin(time * 0.37),
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  function project(x, y, z) {
    const depth = z * c - x * s;
    const k = 620 / (620 - depth * 0.94 + y * 0.34);
    return [(x * c + z * s) * k, (y * 0.94 + depth * 0.34) * k, k];
  }
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h * 0.47);
  const scale = Math.min(w / 470, h / 340);
  ctx.scale(scale * zoom, scale * zoom);
  function line(a, b, color, width = 0.7) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function dot([x, y], r, color, ring = false) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    if (ring) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  for (let i = -150; i <= 150; i += 25) {
    line(project(i, 91, -150), project(i, 91, 150), "#7399ad42");
    line(project(-150, 91, i), project(150, 91, i), "#7399ad42");
  }
  line(project(-150, -120, -150), project(-150, 91, -150), "#7399ad80");
  const q = project(-175 * (1 - ramp(0.3)), -65 * (1 - ramp(0.3)), 0);
  points.forEach(({ x, y, z, size, color }, i) => {
    const selected = i < neighbors;
    const factor = 1 + (selected ? 0.52 : 0.12) * isolate;
    const p = project(x * factor, y * factor, z * factor);
    if (i < 18) {
      ctx.globalAlpha = links * (selected ? 1 : 0.32 * (1 - isolate));
      line(q, p, selected ? "#bdff89" : "#ceedff", selected ? 1.3 : 0.8);
    }
    ctx.globalAlpha = Math.min(1, p[2] * 0.9) * (1 - isolate * 0.28);
    dot(p, size * p[2], color);
    if (selected && chosen) {
      ctx.globalAlpha = chosen;
      dot(p, 10, "#aaff7040");
      dot(p, 6, "#aaff70", true);
      dot(p, 3.8, "#cdff96");
    }
  });
  ctx.globalAlpha = ramp(0.2) * fade;
  dot(q, 17, "#ffffff22");
  dot(q, 10 + 2 * Math.sin(time * 4), "white", true);
  dot(q, 5, "white");
  line(q, [q[0] + 34, q[1] - 42], "white");
  ctx.font = "12px monospace";
  ctx.fillStyle = "#09121e";
  ctx.fillRect(q[0] + 32, q[1] - 59, 54, 20);
  ctx.fillStyle = "white";
  ctx.fillText("Query", q[0] + 40, q[1] - 45);
  ctx.restore();
}

export default memo(function VectorSpace({
  mode = "hero",
  stopped = false,
  zoom = 1,
  neighbors = 5,
}) {
  const canvas = useRef(),
    view = useRef({ time: 7, angle: 0 });
  const [localPause, pause] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const paused = stopped || (mode === "hero" && localPause);
  const [failed, fail] = useState(false);
  useEffect(() => {
    if (failed) return;
    const el = canvas.current,
      ctx = el.getContext("2d"),
      points = cloud(),
      state = view.current;
    if (!ctx) {
      fail(true);
      return;
    }
    let frame,
      last = 0,
      visible = false,
      drag;
    function draw() {
      render(
        ctx,
        el.clientWidth,
        el.clientHeight,
        points,
        state.time,
        state.angle,
        mode,
        zoom,
        neighbors,
      );
    }
    function tick(now) {
      if (now - last >= 32) {
        state.time += Math.min(64, now - last) / 1000;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (visible && !document.hidden && !paused) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const resize = new ResizeObserver(() => {
      const d = Math.min(devicePixelRatio, 1.5);
      el.width = el.clientWidth * d;
      el.height = el.clientHeight * d;
      ctx.scale(d, d);
      draw();
    });
    resize.observe(el);
    intersection.observe(el);
    document.addEventListener("visibilitychange", sync);
    el.onpointerdown = (e) => {
      drag = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (drag != null) {
        state.angle += (e.clientX - drag) * 0.01;
        drag = e.clientX;
        draw();
      }
    };
    el.onlostpointercapture = () => {
      drag = null;
    };
    el.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
        state.angle += e.key === "ArrowLeft" ? -0.15 : 0.15;
        draw();
      }
    };
    state.reset = () => {
      state.angle = 0;
      state.time = 7;
      draw();
    };
    return () => {
      cancelAnimationFrame(frame);
      intersection.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", sync);
      el.onpointerdown =
        el.onpointermove =
        el.onlostpointercapture =
        el.onkeydown =
          null;
    };
  }, [paused, mode, zoom, neighbors, failed]);
  if (failed)
    return (
      <div className="empty">
        Conceptual vector space · document clusters → query → nearest neighbors
      </div>
    );
  const action = paused ? "Resume animation" : "Pause animation";
  return (
    <figure className="space">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="Conceptual semantic space. Drag or use left and right arrows to rotate."
      />
      <figcaption>
        <span>
          {mode === "index"
            ? "Illustration · passage clusters"
            : "Illustration · Top-" + neighbors + " neighbors"}
        </span>
        {mode === "hero" && (
          <button
            title={action}
            aria-label={action}
            onClick={() => pause(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
        )}
        <button
          title="Reset view"
          aria-label="Reset view"
          onClick={() => view.current.reset()}
        >
          <RotateCcw />
        </button>
      </figcaption>
    </figure>
  );
});
