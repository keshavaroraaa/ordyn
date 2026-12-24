import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

// The dots follow a rippling annulus. The clear center keeps the text readable.
export default function Particles() {
  const ref = useRef(null);
  const [paused, setPaused] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const phase = useRef(0);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let width,
      height,
      frame,
      last = 0,
      visible = false;
    const pointer = { x: 0, y: 0 };
    function draw(now) {
      if (!visible) return;
      if (now - last >= 40 || !last || paused) {
        const dt = Math.min(60, now - last);
        last = now;
        if (!paused) phase.current += dt * 0.00032;
        const time = phase.current;
        ctx.clearRect(0, 0, width, height);
        const narrow = width < 720;
        const count = narrow ? 240 : 470;
        const bands = narrow ? 44 : 62;
        for (let i = 0; i < count; i++) {
          const angle = (i * Math.PI * 2) / count;
          const x = Math.cos(angle),
            y = Math.sin(angle);
          const wave =
            Math.sin(3 * angle + time) +
            0.52 * Math.cos(5 * angle - time * 0.8);
          const shift = 0.042 * wave;
          for (let j = 0; j < bands; j++) {
            const u = j / bands;
            const ripple = Math.sin(6 * u + 4 * angle - time);
            const radial = 0.63 + u * 0.65 + shift + 0.044 * ripple;
            const px =
              width * (0.5 + x * radial * (narrow ? 0.66 : 0.447)) +
              pointer.x * (u - 0.5) * 32;
            const py =
              height * (0.5 + y * radial * 0.526) + pointer.y * (u - 0.5) * 32;
            if (px < 0 || px > width || py < 0 || py > height) continue;
            const fade = Math.sin(Math.PI * u);
            const light =
              0.5 + 0.5 * Math.cos(13 * u + 3 * angle + wave * 1.6 + time);
            const size = 0.55 + 1.05 * light + 0.45 * Math.cos(i * 35 + j * 7);
            ctx.globalAlpha =
              fade * (0.14 + 0.62 * light) * (0.58 + 0.42 * Math.abs(x));
            ctx.fillStyle = j % 9 === 0 ? "#ffffff" : "#c8ddff";
            ctx.fillRect(px, py, size, size);
          }
        }
      }
      if (!paused) frame = requestAnimationFrame(draw);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      last = 0;
      draw(performance.now());
    }
    const resize = new ResizeObserver(() => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const ratio = Math.min(devicePixelRatio, 1.5);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.scale(ratio, ratio);
      refresh();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    function move(e) {
      if (!paused) {
        pointer.x = e.clientX / window.innerWidth - 0.5;
        pointer.y = e.clientY / window.innerHeight - 0.5;
      }
    }
    resize.observe(canvas);
    observer.observe(canvas);
    window.addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      window.removeEventListener("pointermove", move);
    };
  }, [paused]);
  return (
    <>
      <canvas ref={ref} className="particles" aria-hidden="true" />
      <button
        className="motion"
        aria-label={paused ? "Play animation" : "Pause animation"}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play /> : <Pause />}
      </button>
    </>
  );
}
