// A single animated pointer. Keep native precision and text cursors.
(() => {
  const pointer = new Image(36, 36);
  pointer.id = "pointer";
  pointer.alt = "";
  pointer.hidden = true;
  pointer.src = "assets/pointer.svg?v=2";
  document.body.append(pointer);

  // A 360ms trail at most once every 42ms needs at most nine live sparks.
  const sparks = [];
  let lastSpark = 0,
    nextSpark = 0;
  function sparkle(x, y) {
    let dot = sparks[nextSpark];
    if (!dot) {
      dot = document.createElement("i");
      dot.className = "wand-spark";
      document.body.append(dot);
      sparks.push(dot);
    }
    nextSpark = (nextSpark + 1) % 9;
    const drift = Math.random() * 18 - 9;
    dot.animate(
      [
        { transform: `translate(${x}px,${y}px)`, opacity: 1 },
        {
          transform: `translate(${x + drift}px,${y - 23}px) scale(.25)`,
          opacity: 0,
        },
      ],
      360,
    );
  }
  function hide() {
    if (pointer.hidden) return;
    pointer.hidden = true;
    document.body.classList.remove("fancy-pointer");
  }
  document.addEventListener("pointermove", (event) => {
    if (
      event.pointerType !== "mouse" ||
      !pointer.naturalWidth ||
      document.fullscreenElement ||
      event.target.closest(
        "input, textarea, [contenteditable], #paint canvas, #media.maximized",
      )
    )
      return hide();
    if (pointer.hidden) {
      pointer.hidden = false;
      document.body.classList.add("fancy-pointer");
    }
    // Align the SVG tip with the actual mouse position.
    pointer.style.transform = `translate3d(${event.clientX - 1}px,${event.clientY - 1}px,0)`;
    if (event.timeStamp - lastSpark > 42) {
      sparkle(event.clientX + 10, event.clientY + 10);
      lastSpark = event.timeStamp;
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse") hide();
  });
  document.documentElement.addEventListener("pointerleave", hide);
  window.addEventListener("blur", hide);
  document.addEventListener("fullscreenchange", hide);
})();

// A tray popup with a short synthesized chime. No OS notification permissions.
(() => {
  const popup = $("#sign-in");
  const contacts = [
    "xX_DarkAngel_Xx",
    "~*~ LiNkIn PaRk ~*~",
    "sk8r_boi_92",
    "BRB // dont msg me",
    "iM nOt OkAy (8)",
    "xXx_Sephiroth_xXx",
    "AFK eating",
    "--==[1337Sniper]==--",
  ];
  let previous, dismissal, alarm;
  // Keep the deadline across tab switches, without queuing missed sign-ins.
  let due = performance.now() + 45000;
  function placePopup() {
    const host = document.fullscreenElement || document.body;
    if (popup.parentElement !== host) host.append(popup);
  }
  function dismiss() {
    clearTimeout(dismissal);
    popup.hidden = true;
  }
  function startDismissal() {
    clearTimeout(dismissal);
    if (!popup.hidden) dismissal = setTimeout(dismiss, 5000);
  }
  function schedule() {
    clearTimeout(alarm);
    if (document.hidden) return;
    alarm = setTimeout(announce, Math.max(0, due - performance.now()));
  }
  function announce() {
    if (document.hidden) return;
    due = performance.now() + 90000 + Math.random() * 90000;
    schedule();
    if (!popup.hidden) return;
    const available = contacts.filter((name) => name !== previous);
    previous = available[Math.floor(Math.random() * available.length)];
    placePopup();
    renderEmoticons(popup.querySelector("b"), previous);
    popup.hidden = false;
    startDismissal();
    if (muted || audio?.state !== "running") return;
    for (const [frequency, offset] of [
      [784, 0],
      [1175, 0.11],
      [988, 0.23],
    ]) {
      const oscillator = audio.createOscillator();
      const envelope = audio.createGain();
      const t = audio.currentTime + offset;
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(0.55, t + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.001, t + 0.33);
      oscillator.connect(envelope).connect(gain);
      oscillator.start(t);
      oscillator.stop(t + 0.34);
    }
  }
  // Web Audio needs a user gesture before the first notification.
  document.addEventListener(
    "click",
    () => {
      if (!audio && window.AudioContext && !muted) startAudio();
    },
    { once: true },
  );
  document.addEventListener("fullscreenchange", placePopup);
  popup.addEventListener("mouseenter", () => clearTimeout(dismissal));
  popup.addEventListener("mouseleave", startDismissal);
  popup.querySelector("[data-open]").addEventListener("click", exitPlayerFullscreen);
  popup.addEventListener("click", dismiss);
  $("#reset").addEventListener("click", dismiss);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) dismiss();
    schedule();
  });
  schedule();
})();

// Only this fixed artwork is parsed as markup. Chat content stays as text.
const emoticons = (() => {
  const eyes =
    '<ellipse cx="8" cy="9" rx="1.45" ry="2.3"/><ellipse cx="16" cy="9" rx="1.45" ry="2.3"/>';
  const smile =
    '<path d="M5.6 13Q12 23 18.4 13" fill="none" stroke="#412400" stroke-width="1.7" stroke-linecap="round"/>';
  const face = (mouth, expression = eyes, skin = "gold") =>
    `<circle cx="12" cy="12" r="11" stroke="#8e540e" fill="url(#im-${skin})"/><ellipse cx="10" cy="5" rx="5" ry="2" fill="#fff" opacity=".52"/><g fill="#3a1c0a">${expression}${mouth}</g>`;
  const heart =
    '<path d="M12 22C-11 7 7 -3 12 6C18 -3 34 7 12 22Z" fill="url(#im-red)" stroke="#96022b"/><path d="M5 9Q6 5 9 6" fill="none" stroke="white" stroke-width="2"/>';
  const icons = [
    [":)", "Smile", face(smile)],
    [
      ":D",
      "Big grin",
      face(
        '<path d="M4 12H20C19 24 5 24 4 12"/><path fill="white" d="M6 13H18L17 16H7Z"/>',
      ),
    ],
    [
      ":P",
      "Tongue",
      face(
        '<path d="M5 13Q12 16 19 12Q13 22 5 13"/><path d="M11 15L17 14Q21 21 16 21Q12 22 11 15" fill="#fa4874" stroke="#92223b"/>',
      ),
    ],
    [
      ";)",
      "Wink",
      face(
        smile,
        '<ellipse cx="16" cy="9" rx="1.5" ry="2.3"/><path d="M5 8L11 10L5 11" stroke="#462100"/>',
      ),
    ],
    [
      ":(",
      "Sad",
      face(
        '<path d="M6 18Q12 10 18 18" stroke="#512300" stroke-width="2" fill="none"/>',
      ),
    ],
    [
      ":S",
      "Confused",
      face(
        '<path d="M6 16L10 14L14 17L18 15M5 5L10 6M14 5L19 3" stroke="#472400" stroke-width="1.7" fill="none"/>',
      ),
    ],
    [":O", "Surprised", face('<ellipse cx="12" cy="16.5" rx="3" ry="4"/>')],
    [
      "(H)",
      "Cool",
      face(
        smile,
        '<path fill="#101225" d="M2 7H22V9H21Q18 17 13 10H11Q6 17 3 9H2Z"/><path stroke="#c9edff" d="M5 10L7 8M15 10L17 8"/>',
      ),
    ],
    ["(L)", "Heart", heart],
    [
      "</3",
      "Broken heart",
      heart +
        '<path d="M12 4L10 11L15 12L11 22" stroke="white" stroke-width="2.5" fill="none"/>',
    ],
    [
      "(8)",
      "Music",
      '<path fill="#3344bf" stroke="#15216c" d="M8 4L21 1V17C21 22 12 22 13 18Q14 15 19 15V7L10 9V19C10 24 1 24 2 20Q3 17 8 17Z"/>',
    ],
    [
      "(F)",
      "Rose",
      '<path d="M12 9Q9 15 15 23M12 17Q4 17 3 12Q10 12 12 17M12 19Q15 13 22 13Q19 20 12 19" fill="#4cc637" stroke="#13711d" stroke-width="1.6"/><path d="M5 4Q6 -1 12 3Q18 0 19 4Q18 13 12 13Q5 13 5 4" fill="url(#im-red)" stroke="#8c0924"/><path d="M6 4L14 8L18 4" stroke="#900" fill="none"/>',
    ],
    [
      "(B)",
      "Beer",
      '<path d="M15 8H22V17H16" fill="none" stroke="#ae7331" stroke-width="3"/><rect x="3" y="5" width="14" height="17" rx="2" fill="url(#im-gold)" stroke="#964511"/><path fill="white" stroke="#ac995e" d="M3 9Q-1 3 5 3Q7 -1 11 3Q18 0 17 7Q13 11 11 8Q7 11 3 9"/><path stroke="white" stroke-width="2" d="M7 11V19M12 11V19"/>',
    ],
    [
      "(C)",
      "Coffee",
      '<ellipse cx="11" cy="20" rx="11" ry="2" fill="#8391b5"/><path d="M15 10Q26 7 19 16H15" fill="none" stroke="#77809d" stroke-width="2"/><path fill="#ebf5ff" stroke="#617093" d="M2 9Q3 23 14 19Q18 17 18 9Z"/><ellipse cx="10" cy="9" rx="8" ry="3" fill="#5b3418" stroke="#9ba9ca"/><path d="M8 6Q5 3 9 1M13 6Q10 4 13 1" stroke="#979090" fill="none"/>',
    ],
    [
      "(6)",
      "Devil",
      face(
        smile,
        eyes +
          '<path d="M3 6L1 0L9 4M21 6L23 0L15 4M5 6L11 10M13 10L19 6" stroke="#400a5d" stroke-width="2" fill="#68268f"/>',
        "purple",
      ),
    ],
    [
      "(A)",
      "Angel",
      face(smile) +
        '<ellipse cx="12" cy="3.5" rx="10" ry="2.5" fill="none" stroke="#95730a" stroke-width="2.7"/><ellipse cx="12" cy="3.5" rx="10" ry="2.5" fill="none" stroke="#ffff94" stroke-width="1.6"/>',
    ],
  ];
  const symbols = icons
    .map(
      ([, , art], i) =>
        `<symbol id="im${i}" viewBox="0 0 24 24">${art}</symbol>`,
    )
    .join("");
  document.body.insertAdjacentHTML(
    "beforeend",
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <radialGradient id="im-gold" cx=".38" cy=".28" r=".73"><stop stop-color="#fffca2"/><stop offset=".55" stop-color="#ffde23"/><stop offset="1" stop-color="#ed8c00"/></radialGradient>
    <radialGradient id="im-red" cx=".4" cy=".25" r=".75"><stop stop-color="#ff9683"/><stop offset=".5" stop-color="#ff1437"/><stop offset="1" stop-color="#9e0035"/></radialGradient>
    <radialGradient id="im-purple"><stop stop-color="#ef98e8"/><stop offset="1" stop-color="#ac55d7"/></radialGradient>
    ${symbols}</defs></svg>`,
  );
  return new Map(
    icons.map(([code, name], i) => [code, { name, id: "im" + i }]),
  );
})();
function renderEmoticons(element, text) {
  const fragment = document.createDocumentFragment();
  const parts = text.split(/(:[()DPSO]|;\)|<\/3|\([HL8FBC6A]\))/gi);
  for (const part of parts) {
    const icon = emoticons.get(part.toUpperCase());
    if (!icon) {
      fragment.append(part);
      continue;
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "msn-face");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", icon.name);
    const use = document.createElementNS(svg.namespaceURI, "use");
    use.setAttribute("href", "#" + icon.id);
    svg.append(use);
    fragment.append(svg);
  }
  element.replaceChildren(fragment);
}
function setupEmoticons(input) {
  const grid = $("#faces"),
    trigger = $("#grin");
  function toggle(open) {
    trigger.setAttribute("aria-expanded", open);
    grid.hidden = !open;
  }
  for (const [code, { name }] of emoticons) {
    const face = button(grid, "", () => {
      const { selectionStart: start, selectionEnd: end } = input;
      if (input.value.length - (end - start) + code.length <= input.maxLength) {
        input.setRangeText(code, start, end, "end");
        input.oninput();
      }
      toggle(false);
      input.focus();
    });
    face.type = "button";
    face.dataset.tip = face.ariaLabel = name + " " + code;
    renderEmoticons(face, code);
  }
  trigger.onclick = () => toggle(grid.hidden);
  function dismiss(event) {
    if (
      !grid.hidden &&
      !grid.contains(event.target) &&
      !trigger.contains(event.target)
    )
      toggle(false);
  }
  document.addEventListener("pointerdown", dismiss);
  document.addEventListener("focusin", dismiss);
  $("#compose").addEventListener("keydown", (event) => {
    if (grid.hidden) return;
    if (event.key === "Escape") {
      toggle(false);
      trigger.focus();
      return;
    }
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[
      event.key
    ];
    if (step && event.target !== input) {
      event.preventDefault();
      const index = Array.from(grid.children).indexOf(event.target);
      grid.children[
        index < 0
          ? 0
          : (index + step + grid.children.length) % grid.children.length
      ].focus();
    }
  });
}
