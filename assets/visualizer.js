// One analyser per audio element, reused when the user changes files.
function createVisualizer(player, canvas, mode, getAudioContext) {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx || !window.AudioContext) return;
  const trigger = mode.querySelector("button");
  const menu = mode.querySelector('[role="menu"]');
  const options = [...menu.querySelectorAll("button")];
  let preset;
  function select(option) {
    preset = option.value;
    trigger.textContent = option.textContent.trim();
    trigger.setAttribute(
      "aria-label",
      "Audio visualization, " + trigger.textContent,
    );
    for (const item of options)
      item.setAttribute("aria-checked", item === option);
  }
  select(
    matchMedia("(prefers-reduced-motion: reduce)").matches
      ? options[2]
      : options[0],
  );

  function toggleMenu(open) {
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", open);
    if (open) options.find((item) => item.value === preset).focus();
  }
  trigger.onclick = () => toggleMenu(menu.hidden);
  for (const option of options) {
    option.onclick = () => {
      select(option);
      toggleMenu(false);
      trigger.focus();
      enable();
    };
  }
  mode.onkeydown = (event) => {
    const key = event.key;
    if (key === "Escape" && !menu.hidden) {
      event.preventDefault();
      event.stopPropagation();
      toggleMenu(false);
      trigger.focus();
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (menu.hidden) return toggleMenu(true);
      const next =
        options.indexOf(event.target) + (key === "ArrowDown" ? 1 : -1);
      options[(next + options.length) % options.length].focus();
    }
  };
  function dismiss(event) {
    if (!menu.hidden && !mode.contains(event.target)) toggleMenu(false);
  }
  document.addEventListener("pointerdown", dismiss);
  document.addEventListener("focusin", dismiss);

  const tau = 2 * Math.PI;
  const samples = new Float32Array(1024);
  const spectrum = new Uint8Array(samples.length / 2);
  let analyser,
    context,
    frame,
    last = 0,
    phase = 0;
  let bass = 0,
    treble = 0,
    power = 0;
  const smooth = (a, b) => a + (b - a) * (b > a ? 0.62 : 0.18);

  function analyse() {
    if (!analyser) return;
    analyser.getFloatTimeDomainData(samples);
    analyser.getByteFrequencyData(spectrum);
    let sum = 0;
    for (const v of samples) sum += v * v;
    const rms = Math.sqrt(sum / samples.length);
    const bin = context.sampleRate / samples.length;
    let low = 0,
      high = 0;
    for (let i = 1; i < spectrum.length; i++) {
      if (i * bin < 220) low = Math.max(low, spectrum[i]);
      if (i * bin > 2400 && i * bin < 11000) high = Math.max(high, spectrum[i]);
    }
    power = smooth(power, Math.min(1, Math.sqrt(rms * 2.6)));
    bass = smooth(bass, (low / 255) ** 2);
    treble = smooth(treble, (high / 255) ** 2);
  }

  // Render in logical pixels. Cap the backing store even on high-DPI screens.
  const echo = document.createElement("canvas");
  const trail = echo.getContext("2d");
  function resize() {
    if (canvas.hidden || !canvas.clientWidth) return;
    const ratio = Math.min(
      1.5,
      960 / canvas.clientWidth,
      640 / canvas.clientHeight,
    );
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    echo.width = Math.max(1, Math.round(canvas.width / 3));
    echo.height = Math.max(1, Math.round(canvas.height / 3));
    render();
  }
  function render() {
    const w = canvas.width,
      h = canvas.height;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "#01020b";
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";

    // Feed a soft, slowly twisting copy of the last frame into both effects.
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 0.88;
    ctx.translate(w / 2, h / 2);
    ctx.rotate(0.024 * Math.sin(phase * 0.71));
    const zoom = 1.03 + bass * 0.028;
    ctx.scale(zoom, zoom);
    ctx.drawImage(echo, -w / 2, -h / 2, w, h);
    ctx.restore();

    if (preset === "bubbles") swirl(w, h);
    else electricity(w, h);
    trail.drawImage(canvas, 0, 0, echo.width, echo.height);
  }
  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - last < 32) return;
    analyse();
    phase +=
      Math.min(0.05, (now - last) / 1000) * (0.16 + power * 1.6 + bass * 0.6);
    last = now;
    render();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (
      canvas.hidden ||
      document.hidden ||
      !canvas.clientWidth ||
      player.paused ||
      player.ended
    )
      return;
    last = performance.now();
    frame = requestAnimationFrame(animate);
  }
  for (const event of ["playing", "pause", "ended", "emptied"])
    player.addEventListener(event, sync);
  document.addEventListener("visibilitychange", sync);
  new ResizeObserver(() => {
    resize();
    sync();
  }).observe(canvas);

  function connect() {
    if (analyser || context.state !== "running") return;
    const node = context.createAnalyser();
    node.fftSize = samples.length;
    node.smoothingTimeConstant = 0.55;
    const source = context.createMediaElementSource(player);
    source.connect(context.destination);
    source.connect(node);
    analyser = node;
  }
  function enable() {
    mode.hidden = false;
    canvas.hidden = preset === "off";
    if (!canvas.hidden || analyser) {
      try {
        context = getAudioContext();
        if (context.state === "running") connect();
        else context.addEventListener("statechange", connect, { once: true });
      } catch {
        canvas.hidden = mode.hidden = true;
      }
    }
    if (!canvas.hidden) resize();
    sync();
  }
  function disable() {
    toggleMenu(false);
    canvas.hidden = mode.hidden = true;
    sync();
    phase = power = bass = treble = 0;
    samples.fill(0);
  }

  function glow(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }

  function electricity(w, h) {
    const mid = h * 0.5;
    const intensity = 0.12 + power * 0.65 + bass * 0.23;
    const hue = 168 + phase * 24;
    const focus = w * (0.5 + 0.23 * Math.sin(phase * 0.84));
    glow(focus, mid, h * 0.62, `hsla(${hue + 82},100%,43%,0.07)`);
    const colors = ctx.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 6; i++) {
      const tone = hue + i * 34 + 42 * Math.sin(phase + i);
      colors.addColorStop(i / 6, `hsl(${tone},95%,59%)`);
    }
    const steps = 240;
    ctx.lineJoin = "round";
    for (let strand = 0; strand < 9; strand++) {
      const side = strand % 2 === 0 ? 1 : -1;
      ctx.strokeStyle = strand % 3 === 1 ? `hsl(${hue + 165},95%,60%)` : colors;
      const k = strand + 1;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const amplitude = 0.3 + 0.7 * Math.sin(Math.PI * t);
        const signal = samples[Math.floor(t * 750) + strand * 21];
        const wave =
          Math.sin(t * (10 + k * 0.43) + phase * side * 2 + k) *
          Math.sin(t * 7 - phase + k);
        const jag =
          Math.sin(i * 0.69 + phase * 9 + k) * Math.sin(i * 0.22 + phase * 3) +
          0.5 * Math.sin(i * 2.93 + phase * 14 + k * 3) +
          0.22 * Math.sin(i * 7.2 - phase * 19);
        const y =
          mid +
          h *
            amplitude *
            (0.12 * Math.sin(t * 8 + phase * 1.4) * intensity +
              0.19 * signal +
              intensity * wave * (strand === 0 ? 0.025 : 0.08 + k * 0.024) +
              jag *
                (0.004 + 0.022 * power + 0.045 * treble) *
                (0.5 + k * 0.08));
        ctx.lineTo(t * w, y);
      }
      const opacity = strand === 0 ? 1 : strand < 3 ? 0.63 : 0.4;
      for (const width of [25, 8, 1.8]) {
        ctx.globalAlpha =
          opacity * (width > 10 ? 0.017 : width > 2 ? 0.06 : 0.39);
        ctx.lineWidth = (width * w) / 690;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Reuse shaded sprites instead of building gradients for each bubble each frame.
  function bubble(hue) {
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 128;
    const g = sprite.getContext("2d");
    const fill = g.createRadialGradient(64, 64, 3, 64, 64, 62);
    for (const [p, shift, a] of [
      [0, 0, 0.02],
      [0.64, 0, 0.06],
      [0.9, 35, 0.24],
      [0.965, 0, 0.8],
      [1, 0, 0],
    ]) {
      fill.addColorStop(p, "hsla(" + (hue + shift) + ",100%,63%," + a + ")");
    }
    g.fillStyle = fill;
    g.fillRect(0, 0, 128, 128);
    g.lineCap = "round";
    for (const [r, start, end, width, color] of [
      [58, 3.56, 4.98, 3, "#d9ffff"],
      [52, 3.92, 4.4, 6, "#ffffffbb"],
      [57, 0.43, 1.75, 4, "hsl(" + (hue + 90) + ",95%,68%)"],
    ]) {
      g.beginPath();
      g.arc(64, 64, r, start, end);
      g.strokeStyle = color;
      g.lineWidth = width;
      g.stroke();
    }
    g.fillStyle = "white";
    g.beginPath();
    g.arc(34, 32, 4, 0, tau);
    g.fill();
    return sprite;
  }
  let sprites;
  function swirl(w, h) {
    sprites ??= Array.from({ length: 36 }, (_, i) => bubble(i * 10));
    const hue = 168 + phase * 24;
    const cx = w * (0.5 + 0.1 * Math.sin(phase * 0.63));
    const cy = h * (0.5 + 0.12 * Math.cos(phase * 0.76));
    glow(cx, cy, h * 0.77, `hsla(${hue + 82},100%,43%,0.07)`);
    glow(cx, cy, h * (0.12 + 0.23 * bass), `hsla(${hue},100%,48%,0.11)`);
    for (let i = 0; i < 170; i++) {
      const arm = i % 5;
      const distance = (i * 0.618034 + phase * 0.046) % 1;
      const angle =
        phase * 0.85 +
        (arm * tau) / 5 -
        distance * 5.1 +
        0.18 * Math.sin(phase + i * 17);
      const radius = (0.025 + distance ** 1.8) * (0.93 + 0.18 * bass);
      const x = cx + w * radius * 0.68 * Math.cos(angle);
      const y = cy + h * radius * 0.64 * Math.sin(angle);
      const size =
        h *
        (0.007 +
          distance ** 2 * (0.026 + 0.133 * (0.5 + 0.5 * Math.sin(i * 43)))) *
        (0.76 + power * 0.46 + treble * 0.38);
      ctx.globalAlpha =
        Math.min(1, (1 - distance) * 7) * (0.53 + 0.46 * distance);
      ctx.drawImage(
        sprites[
          Math.floor((hue + arm * 48 + distance * 135) / 10) % sprites.length
        ],
        x - size / 2,
        y - size / 2,
        size,
        size,
      );
    }
    ctx.globalAlpha = 1;
  }
  return { enable, disable };
}
