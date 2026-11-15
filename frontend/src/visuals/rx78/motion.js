// Adaptasi motion.js asli 362:3086. Pegas, batas sudut, dan gerak idle dipertahankan.
// Lifecycle dibuat eksplisit supaya aman pada unmount dan React StrictMode.
export function createMotionController(canvas, renderer, { enabled: initialEnabled, onPreferenceChange }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = initialEnabled, disposed = false, frame = 0, last = 0, lastDraw = -Infinity, lastInput = 0, visible = true;
  let yaw = 0, pitch = 0, vy = 0, vp = 0, targetY = 0, targetP = 0, roll = 0, drag = null;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  const listeners = [];
  const on = (target, event, callback, options) => {
    target.addEventListener(event, callback, options);
    listeners.push(() => target.removeEventListener(event, callback, options));
  };
  function draw(time = 0) {
    if (disposed) return;
    const idle = enabled && !drag && time - lastInput > 1500;
    const lift = idle ? .018 * Math.sin(time * .0013) : 0;
    renderer.draw(yaw, pitch, { roll, lift });
  }
  function tick(time) {
    frame = 0;
    if (disposed || !visible || document.hidden || !enabled) return;
    const dt = Math.min(.05, last ? (time - last) / 1000 : 1 / 60);
    last = time;
    const idle = !drag && time - lastInput > 1500;
    const iy = idle ? .008 * Math.sin(time * .0008) : 0;
    const ip = idle ? .006 * Math.sin(time * .0011) : 0;
    const steps = Math.ceil(dt / .008), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      vy += ((targetY + iy - yaw) * 90 - vy * 19) * h;
      vp += ((targetP + ip - pitch) * 80 - vp * 18) * h;
      yaw += vy * h;
      pitch += vp * h;
    }
    const desired = clamp(-vy * .025, -.026, .026);
    roll += (desired - roll) * (1 - Math.exp(-dt * 5));
    if (renderer.gpu || time - lastDraw > 66) { draw(time); lastDraw = time; }
    frame = requestAnimationFrame(tick);
  }
  function schedule() {
    if (!disposed && enabled && visible && !document.hidden && !frame) frame = requestAnimationFrame(tick);
  }
  function home() {
    targetY = yaw + wrap(-yaw); targetP = 0; lastInput = performance.now();
    if (!enabled) { yaw = pitch = roll = vy = vp = 0; draw(); } else schedule();
  }
  function release(event) {
    if (!drag || (event && drag.id !== event.pointerId)) return;
    const id = drag.id;
    drag = null; canvas.style.cursor = 'grab';
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    lastInput = performance.now();
  }
  function setEnabled(value) {
    enabled = value;
    if (!enabled) {
      cancelAnimationFrame(frame); frame = 0; last = 0; release(); vy = vp = 0; draw();
    } else { last = 0; schedule(); }
  }
  function resize() {
    if (disposed) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, renderer.gpu ? 2 : 1, renderer.gpu ? 2 : 520 / Math.max(1, rect.width));
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    draw();
  }
  on(document, 'pointermove', (event) => {
    if (!enabled || !visible || drag || event.pointerType === 'touch') return;
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left - bounds.width / 2) / Math.max(240, innerWidth * .42);
    const y = (event.clientY - bounds.top - bounds.height / 2) / Math.max(240, innerHeight * .42);
    targetY = yaw + wrap(clamp(x, -1, 1) * .40 - yaw);
    targetP = clamp(y, -1, 1) * .16; lastInput = performance.now(); schedule();
  }, { passive: true });
  on(canvas, 'pointerdown', (event) => {
    if (!enabled || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startY: yaw, startP: pitch };
    canvas.setPointerCapture(event.pointerId); canvas.style.cursor = 'grabbing'; lastInput = performance.now();
  });
  on(canvas, 'pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    targetY = drag.startY + (event.clientX - drag.x) * .008;
    targetP = clamp(drag.startP + (event.clientY - drag.y) * .004, -1.05, .85);
    lastInput = performance.now(); schedule();
  });
  on(canvas, 'pointerup', release);
  on(canvas, 'pointercancel', release);
  on(canvas, 'keydown', (event) => {
    const moves = { ArrowLeft: [-.16, 0], ArrowRight: [.16, 0], ArrowUp: [0, -.08], ArrowDown: [0, .08] };
    if (event.key === 'Home') { event.preventDefault(); home(); return; }
    if (moves[event.key] && enabled) {
      event.preventDefault(); targetY += moves[event.key][0];
      targetP = clamp(targetP + moves[event.key][1], -1.05, .85);
      lastInput = performance.now(); schedule();
    }
  });
  on(reduced, 'change', (event) => onPreferenceChange(!event.matches));
  on(document.documentElement, 'pointerleave', () => { if (!drag) home(); });
  on(window, 'blur', () => { release(); home(); });
  on(document, 'visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(frame); frame = 0; last = 0; targetY = yaw; targetP = pitch; } else schedule();
  });
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const intersection = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) { last = 0; schedule(); } else { cancelAnimationFrame(frame); frame = 0; last = 0; }
  }, { threshold: .05 }) : null;
  intersection?.observe(canvas);
  resize(); setEnabled(enabled);
  return {
    setEnabled,
    dispose() {
      if (disposed) return;
      disposed = true; cancelAnimationFrame(frame); frame = 0;
      resizeObserver.disconnect(); intersection?.disconnect();
      for (const remove of listeners) remove();
      release(); renderer.dispose();
    },
  };
}
