const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];

// Keep the note readable if the remote forum smiley is unavailable.
const smiley = $(".homepage-note img");
function fallbackSmiley() {
  smiley.replaceWith(document.createTextNode("👍"));
}
smiley.addEventListener("error", fallbackSmiley, { once: true });
if (smiley.complete && !smiley.naturalWidth) fallbackSmiley();

const marquee = $(".marquee");
const duplicate = marquee.firstElementChild.cloneNode(true);
duplicate.setAttribute("aria-hidden", "true");
marquee.append(duplicate);
const ads = all("#campaigns > *").map((panel, index) => {
  const win = document.createElement("section");
  win.id = "game-offer-" + index;
  win.className = "game-offer";
  win.hidden = true;
  win.dataset.name = panel.dataset.label || "Free Frog";
  const title = document.createElement("div");
  title.className = "title";
  title.innerHTML = '<img src="assets/icons/star.webp" alt="">';
  title.append(panel.dataset.title || "Special Offer!");
  panel.hidden = false;
  win.append(title, panel);
  document.body.insertBefore(win, $("#pets"));
  return win;
});
const windows = all("section");
const menu = $("#menu");
const startButton = $("#start");
function toggleMenu(open) {
  menu.hidden = !open;
  startButton.setAttribute("aria-expanded", String(open));
}

let layer = 2;
function focusWindow(win) {
  win.style.zIndex = ++layer;
  for (const w of windows) w.task.classList.toggle("active", w === win);
}
// Fit the unscaled window, then keep its visual bounds above the taskbar.
const taskbar = $("#bar");
const shortcuts = $("nav");
function fitPanel(panel) {
  if (panel.hidden || panel.classList.contains("maximized")) return;
  const width = document.documentElement.clientWidth;
  const bottom = taskbar.getBoundingClientRect().top;
  const isNav = panel === shortcuts;
  const availableWidth = width - (isNav ? shortcuts.offsetLeft : 0) - 6;
  const reserved = panel.classList.contains("game-offer")
    ? Math.min(68, bottom / 3)
    : 0;
  const availableHeight = bottom - (isNav ? shortcuts.offsetTop : reserved) - 6;
  const scale = Math.min(
    1,
    availableWidth / panel.offsetWidth,
    availableHeight / (isNav ? panel.scrollHeight : panel.offsetHeight),
  );
  if (scale >= 1) panel.style.removeProperty("--fit");
  else panel.style.setProperty("--fit", Math.max(0.01, scale));
  if (isNav || panel === menu) return;
  const rect = panel.getBoundingClientRect();
  const dx = Math.max(3 - rect.left, Math.min(0, width - 3 - rect.right));
  const dy = Math.max(3 - rect.top, Math.min(0, bottom - 3 - rect.bottom));
  panel.offsetX += dx;
  panel.offsetY += dy;
  panel.style.translate = panel.offsetX + "px " + panel.offsetY + "px";
}
const panels = [...windows, menu, shortcuts];
const panelObserver = new ResizeObserver((entries) => {
  for (const entry of entries) fitPanel(entry.target);
});
panels.forEach((panel) => panelObserver.observe(panel));
function show(id) {
  if (id === "games" && !protectedMode && !adsRunning) {
    adsRunning = true;
    fillAds(1100);
  }
  if (id === "antivirus") hint.hidden = true;
  const win = document.getElementById(id);
  win.hidden = win.task.hidden = false;
  toggleMenu(false);
  focusWindow(win);
  fitPanel(win);
}
function draggable(el, handle = el) {
  handle.addEventListener("pointerdown", (e) => {
    if (
      e.button ||
      !e.isPrimary ||
      (handle.classList.contains("title") && e.target.closest("button"))
    )
      return;
    const x = e.clientX,
      y = e.clientY,
      box = el.getBoundingClientRect();
    const startX = el.offsetX,
      startY = el.offsetY;
    const scale =
      el.parentElement === shortcuts
        ? Number(shortcuts.style.getPropertyValue("--fit")) || 1
        : 1;
    const bottom = taskbar.getBoundingClientRect().top;
    let moved = false;
    handle.setPointerCapture(e.pointerId);
    handle.onpointermove = (event) => {
      const dx = event.clientX - x,
        dy = event.clientY - y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved && handle === el) el.style.zIndex = ++layer;
      moved = true;
      const left = Math.max(0, Math.min(innerWidth - box.width, box.left + dx));
      const top = Math.max(0, Math.min(bottom - box.height - 3, box.top + dy));
      el.offsetX = startX + (left - box.left) / scale;
      el.offsetY = startY + (top - box.top) / scale;
      el.style.translate = el.offsetX + "px " + el.offsetY + "px";
    };
    handle.onlostpointercapture = () => {
      handle.onpointermove = null;
      if (moved) {
        const suppress = (e) => {
          e.stopImmediatePropagation();
          e.preventDefault();
        };
        handle.addEventListener("click", suppress, true);
        setTimeout(
          () => handle.removeEventListener("click", suppress, true),
          0,
        );
      }
    };
  });
  el.offsetX = el.offsetY = 0;
  el.ondragstart = () => false;
}
function button(parent, label, action) {
  const btn = document.createElement("button");
  btn.textContent = label;
  btn.onclick = action;
  parent.append(btn);
  return btn;
}
windows.forEach((win) => {
  const title = win.querySelector(".title");
  win.setAttribute("aria-label", win.dataset.name);
  title.dataset.tip = "Drag to move";
  const label = win.dataset.name;
  const isAd = ads.includes(win);
  const app = isAd ? "star" : win.id;
  const icon = new Image();
  icon.src =
    "assets/icons/" + app + (["media", "msn"].includes(app) ? ".svg" : ".webp");
  icon.alt = "";
  win.task = button($("#tasks"), label, () => {
    if (win.hidden || !win.task.classList.contains("active")) show(win.id);
    else minimize();
  });
  win.task.hidden = win.hidden;
  win.task.prepend(icon);
  if (!isAd) {
    const entry = button(menu, label, () => show(app));
    entry.prepend(icon.cloneNode());
    menu.insertBefore(entry, $(".menu-footer"));
  }
  function minimize() {
    win.hidden = true;
    win.task.classList.remove("active");
    if (win.id === "antivirus") fillAds(350);
  }
  button(title, "–", minimize).ariaLabel = "Minimize";
  const close = button(title, "×", () => {
    minimize();
    win.task.hidden = true;
  });
  close.className = "close";
  close.ariaLabel = "Close";
  win.onpointerdown = () => focusWindow(win);
  draggable(win, title);
});

all("[data-open]").forEach((btn) =>
  btn.addEventListener("click", () => {
    show(btn.dataset.open);
  }),
);
all("nav button").forEach((btn) => draggable(btn));
startButton.onclick = (event) => {
  toggleMenu(menu.hidden);
  if (!menu.hidden && event.detail === 0) menu.querySelector("button").focus();
};
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !menu.hidden) {
    toggleMenu(false);
    startButton.focus();
  }
});
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#start,#menu")) toggleMenu(false);
});
// Selection is visual only. A click on the desktop clears it.
const selection = $("#selection");
const icons = all("nav button");
function clearSelection() {
  selection.hidden = true;
  icons.forEach((icon) => icon.classList.remove("selected"));
}
document.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || !event.isPrimary) return;
  if (!event.target.matches("body,html,main,aside,nav")) {
    clearSelection();
    return;
  }
  clearSelection();
  const startX = event.clientX,
    startY = event.clientY;
  // Shortcut bounds stay fixed during a selection. Read them before writing styles.
  const bounds = icons.map((icon) => icon.getBoundingClientRect());
  const limit = taskbar.getBoundingClientRect().top;
  const surface = document.body;
  surface.setPointerCapture(event.pointerId);
  surface.onpointermove = (e) => {
    if (e.pointerId !== event.pointerId) return;
    const x = Math.max(0, Math.min(innerWidth, e.clientX));
    const y = Math.max(0, Math.min(limit, e.clientY));
    const left = Math.min(x, startX),
      top = Math.min(y, startY);
    const right = Math.max(x, startX),
      bottom = Math.max(y, startY);
    if (selection.hidden && right - left < 4 && bottom - top < 4) return;
    selection.hidden = false;
    Object.assign(selection.style, {
      left: left + "px",
      top: top + "px",
      width: right - left + "px",
      height: bottom - top + "px",
    });
    for (let i = 0; i < icons.length; i++) {
      const r = bounds[i];
      icons[i].classList.toggle(
        "selected",
        left < r.right && top < r.bottom && right > r.left && bottom > r.top,
      );
    }
  };
  surface.onlostpointercapture = (e) => {
    if (e.pointerId !== event.pointerId) return;
    selection.hidden = true;
    surface.onpointermove = surface.onlostpointercapture = null;
  };
});

function resetPositions() {
  clearSelection();
  for (const el of all("section,nav button,.pet")) {
    el.style.translate = "";
    el.offsetX = el.offsetY = 0;
  }
  for (const pet of all(".pet")) {
    pet.style.left =
      Math.max(
        0,
        Math.min(
          pet.offsetLeft,
          document.documentElement.clientWidth - pet.offsetWidth,
        ),
      ) + "px";
    pet.style.top =
      Math.max(
        0,
        Math.min(
          pet.offsetTop,
          taskbar.getBoundingClientRect().top - pet.offsetHeight,
        ),
      ) + "px";
  }
  panels.forEach(fitPanel);
  layoutAds();
}
window.addEventListener("resize", resetPositions);
$("#reset").onclick = () => {
  resetPositions();
  $("#pets").replaceChildren();
  stopAds();
  windows.forEach((w) => (w.hidden = w.task.hidden = true));
  toggleMenu(false);
  stop();
};
$("#go").onclick = () => {
  resetPositions();
  show("home");
};
$("#random").onclick = () =>
  show(
    ["cat", "quote", "music", "paint", "files"][Math.floor(Math.random() * 5)],
  );
function spawnPet(kind) {
  const pet = document.createElement("div");
  pet.className = "pet";
  const sprite = button(pet, "", () => {
    sprite.style.rotate = Math.random() * 70 - 35 + "deg";
  });
  sprite.ariaLabel = "Pet " + kind;
  if (kind === "frog" || kind === "dog") {
    const image = new Image();
    image.alt = "";
    image.src = kind === "frog" ? "assets/frog.svg" : "assets/roll.gif";
    sprite.append(image);
  } else {
    sprite.textContent = kind;
    sprite.className = "smiley";
  }
  const close = button(pet, "×", () => pet.remove());
  close.className = "dismiss";
  close.ariaLabel = "Remove " + kind;
  pet.style.left = 8 + Math.random() * Math.max(0, innerWidth - 112) + "px";
  pet.style.top = 8 + Math.random() * Math.max(0, innerHeight - 156) + "px";
  pet.onpointerdown = () => (pet.style.zIndex = ++layer);
  pet.style.zIndex = ++layer;
  $("#pets").append(pet);
  draggable(pet, sprite);
}

// Each offer owns one window. Minimized ads still occupy one of the three slots.
const offer = $("#offer");
const antivirus = $("#antivirus");
const hint = $("#hint");
const slots = Array(3).fill(null);
const photoPoll = $(".memory-poll").closest("section");
const regularAds = ads.filter((win) => win !== photoPoll);
let pollShown = false;
for (const answer of all(".memory-poll button")) {
  answer.onclick = () => {
    $(".memory-poll p").textContent =
      answer.value === "yes"
        ? "We still have your shoes."
        : "That’s what you said last time.";
    answer.parentElement.hidden = true;
  };
}
let nextAd = 1;
let adTimer;
let adsRunning = false;
let closedAds = 0;
let protectedMode = false;

function layoutAds(newAd) {
  const bottom = taskbar.getBoundingClientRect().top;
  const visible = slots.filter((win) => win && !win.hidden);
  const compact = bottom < 470 || (innerWidth < 730 && bottom < 700);
  // Cascade in stacking order on small screens so later windows leave earlier title bars visible.
  if (compact)
    visible.sort((a, b) => Number(a.style.zIndex) - Number(b.style.zIndex));
  visible.forEach((win, i) => {
    if (!compact && newAd && win !== newAd) return;
    win.style.translate = "";
    const box = win.getBoundingClientRect();
    const right = Math.max(3, innerWidth - box.width - 6);
    const low = Math.max(3, bottom - box.height - 6);
    const left = Math.min(right, innerWidth > 480 ? 108 : 6);
    const positions = compact
      ? [
          [left, 3],
          [(left + right) / 2, low / 2],
          [right, low],
        ]
      : [
          [right, 6],
          [left, low],
          [right, right - left < box.width ? low / 2 : low],
        ];
    const [x, y] = positions[compact ? i : slots.indexOf(win)];
    win.offsetX = x - box.left;
    let top = y;
    if (win === photoPoll && !hint.hidden) {
      const tip = hint.getBoundingClientRect();
      if (x + box.width > tip.left)
        top = Math.max(3, Math.min(y, tip.top - box.height - 6));
    }
    win.offsetY = top - box.top;
    fitPanel(win);
  });
}
function fillAds(delay) {
  clearTimeout(adTimer);
  if (!adsRunning || protectedMode || !slots.includes(null)) return;
  adTimer = setTimeout(() => {
    if (!antivirus.hidden) return;
    const slot = slots.indexOf(null);
    if (slot < 0 || !adsRunning || protectedMode) return;
    if (!pollShown && closedAds >= 3 && Math.random() < 1 / 12) {
      slots[slot] = photoPoll;
      pollShown = true;
    } else {
      while (slots.includes(regularAds[nextAd]))
        nextAd = (nextAd + 1) % regularAds.length;
      slots[slot] = regularAds[nextAd];
      nextAd = (nextAd + 1) % regularAds.length;
    }
    const win = slots[slot];
    resetOffer(win.lastElementChild);
    win.hidden = win.task.hidden = false;
    focusWindow(win);
    layoutAds(win);
    fillAds(850);
  }, delay);
}
function stopAds() {
  clearTimeout(adTimer);
  adsRunning = false;
  closedAds = 0;
  nextAd = 1;
  hint.hidden = true;
  slots.fill(null);
  for (const win of ads) win.hidden = win.task.hidden = true;
}
for (const win of ads) {
  win.querySelector(".close").addEventListener("click", () => {
    const slot = slots.indexOf(win);
    if (slot < 0) return;
    slots[slot] = null;
    if (++closedAds === 3) hint.hidden = false;
    fillAds(350);
  });
}
$("#open-protection").onclick = () => show("antivirus");
$("#dismiss-tip").onclick = () => (hint.hidden = true);
function resetOffer(current) {
  if (current === offer) setPet("frog");
  if (current.matches(".survey")) {
    survey.reset();
    survey.hidden = true;
    $(".survey-intro").hidden = false;
    $(".survey-done").hidden = true;
  }
  if (current.matches(".arcade")) {
    catches = 0;
    $(".arcade small").textContent = "3 clicks to WIN!!!";
  }
  if (current.matches(".boost")) {
    $(".boost button").textContent = "FREE TRIAL »";
    $(".boost button").classList.remove("loading");
  }
  if (current.matches(".jackpot"))
    $(".jackpot small").textContent = "Pick a box to claim your prize!";
  if (current.matches(".crush")) $(".crush div").textContent = "💌　💌　💌";
}
function setPet(kind) {
  const frog = kind === "frog";
  offer.dataset.pet = kind;
  $("#offer span").innerHTML = frog ? "FREE<br>FROG!" : "FREE<br>DOG!";
  $("#offer img").src = frog ? "assets/frog.svg" : "assets/roll.gif";
  $("#offer b").textContent = frog ? "CLAIM NOW »" : "ADOPT NOW »";
  offer.style.filter = frog ? "" : "hue-rotate(115deg)";
  offer.parentElement.task.lastChild.textContent = frog
    ? "Free Frog"
    : "Free Dog";
}
offer.onclick = () => {
  spawnPet(offer.dataset.pet);
  setPet(offer.dataset.pet === "frog" ? "dog" : "frog");
};
function giveSmileys() {
  for (const face of ["😜", "🤪", "😍", "😂"]) spawnPet(face);
}
const prizes = [
  ["You won a desktop puppy!", () => spawnPet("dog")],
  ["You won a free smiley pack!", giveSmileys],
  ["You won the PixelAmp music player!", () => show("music")],
];
all(".jackpot button").forEach((box, index) => {
  box.onclick = () => {
    const [message, claim] = prizes[index];
    $(".jackpot small").textContent = message;
    claim();
  };
});

function setupChoiceMenu(field, onSelect) {
  const trigger = field.querySelector("button");
  const choices = field.querySelector('[role="menu"]');
  const items = [...choices.children];

  function toggle(open) {
    choices.hidden = !open;
    trigger.setAttribute("aria-expanded", open);
    if (open)
      (choices.querySelector('[aria-checked="true"]') || items[0]).focus();
  }
  trigger.onclick = () => toggle(choices.hidden);
  for (const item of items) {
    if (!item.hasAttribute("aria-checked"))
      item.setAttribute("aria-checked", false);
    item.onclick = () => {
      for (const other of items)
        other.setAttribute("aria-checked", other === item);
      trigger.textContent = item.textContent.trim();
      toggle(false);
      trigger.focus();
      onSelect(item);
    };
  }
  field.onkeydown = (event) => {
    const key = event.key;
    if (key === "Escape" && !choices.hidden) {
      event.preventDefault();
      event.stopPropagation();
      toggle(false);
      trigger.focus();
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      if (choices.hidden) return toggle(true);
      const next = items.indexOf(event.target) + (key === "ArrowDown" ? 1 : -1);
      items[(next + items.length) % items.length].focus();
    }
  };
  function dismiss(event) {
    if (!choices.hidden && !field.contains(event.target)) toggle(false);
  }
  document.addEventListener("pointerdown", dismiss);
  document.addEventListener("focusin", dismiss);
  return () => toggle(false);
}

const survey = $(".survey form");
const unlock = survey.querySelector('[type="submit"]');
const fields = all(".survey .xp-field");
for (const field of fields) {
  const trigger = field.querySelector("button");
  const placeholder = trigger.textContent;
  const closeMenu = setupChoiceMenu(field, () => {
    unlock.disabled = fields.some(
      (f) => !f.querySelector('[aria-checked="true"]'),
    );
  });
  survey.addEventListener("reset", () => {
    closeMenu();
    trigger.textContent = placeholder;
    for (const item of field.querySelectorAll("[aria-checked]"))
      item.setAttribute("aria-checked", false);
    unlock.disabled = true;
  });
}
$(".survey-intro button").onclick = () => {
  $(".survey-intro").hidden = true;
  survey.hidden = false;
  survey.querySelector("button").focus();
};
survey.onsubmit = (event) => {
  event.preventDefault();
  if (unlock.disabled) return;
  survey.hidden = true;
  survey.reset();
  $(".survey-done").hidden = false;
  $(".survey-done a").focus();
};
const download = $(".boost button");
download.onclick = () => {
  download.textContent = "Connecting…";
  download.classList.add("loading");
};
download.onanimationend = () => {
  download.classList.remove("loading");
  download.textContent = "Server busy. Retry »";
};
let catches = 0;
$(".arcade button").onclick = () => {
  if (++catches === 3) {
    $(".arcade small").textContent = "You won! Opening your MP3 player…";
    show("music");
    catches = 0;
  } else
    $(".arcade small").textContent = catches === 1 ? "Two more!" : "One more!";
};
$(".crush button").onclick = () => {
  $(".crush div").textContent = 55 + Math.floor(Math.random() * 46) + "% Match";
};
$(".faces button").onclick = giveSmileys;
$(".tones button").onclick = () => {
  startAudio();
  const notes = [76, 79, 83, 88, 83, 79, 76, 79, 81, 86, 81, 78];
  notes.forEach((pitch, i) => {
    const tone = audio.createOscillator();
    tone.type = "square";
    tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    tone.connect(gain);
    const start = audio.currentTime + i * 0.105;
    tone.start(start);
    tone.stop(start + 0.08);
  });
  $(".tones button").textContent = muted ? "Muted in taskbar" : "▶ Play again";
};
function updateProtection() {
  stopAds();
  $("#status").textContent = protectedMode
    ? "Protection is on"
    : "Protection is off";
  $("#protection-info").textContent = protectedMode
    ? "Antivirus is blocking unwanted ads and pop-ups on this desktop."
    : "Turn on protection to block unwanted ads and pop-ups on this desktop.";
  $("#protect").textContent = protectedMode
    ? "Turn off protection"
    : "Turn on protection";
  antivirus.classList.toggle("protected", protectedMode);
}
$("#protect").onclick = () => {
  protectedMode = !protectedMode;
  updateProtection();
};
updateProtection();
show("home");

function tick() {
  $("time").textContent = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}
tick();
setInterval(tick, 10000);

// Original looping chiptunes. Audio starts on a user gesture.
const songs = [
  [
    "Sunset.exe",
    [60, 67, 72, 76, 74, 67, 64, 67, 57, 64, 69, 72, 76, 72, 69, 64],
  ],
  [
    "Dial-up Dreams",
    [62, 65, 69, 72, 74, 72, 69, 65, 58, 62, 65, 69, 67, 65, 62, 65],
  ],
  [
    "Cat on Keys",
    [64, 76, 71, 68, 64, 71, 68, 76, 61, 73, 68, 64, 59, 71, 66, 63],
  ],
];
let audio,
  gain,
  timer,
  song = 0,
  beat = 0,
  muted = false;
const volume = $("#music input[type=range]");
const playlist = $("#playlist");
const listButton = $("#list");
const tracks = songs.map(([name], i) =>
  button(playlist, "0" + (i + 1) + ". " + name, () => select(i)),
);
function highlightTrack() {
  tracks.forEach((track, i) =>
    track.setAttribute("aria-current", String(i === song)),
  );
}
highlightTrack();
listButton.onclick = () => {
  playlist.hidden = !playlist.hidden;
  listButton.setAttribute("aria-expanded", String(!playlist.hidden));
  listButton.dataset.tip = playlist.hidden ? "Show playlist" : "Hide playlist";
};
const bars = Array.from({ length: 24 }, () =>
  $("#meter").appendChild(document.createElement("span")),
);
function draw() {
  const sec = Math.floor(beat / 5);
  if (timer && ($("#music").hidden || document.hidden)) return;
  const elapsed = [Math.floor(sec / 60), sec % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  if ($("output").textContent !== elapsed) $("output").textContent = elapsed;
  const title = "0" + (song + 1) + ". " + songs[song][0];
  if ($("#track").textContent !== title) $("#track").textContent = title;
  // Mirror the two synth voices and their harmonics in the segmented meter.
  const notes = songs[song][1];
  const step = (beat + 15) % 16;
  const lead = notes[step] - 55;
  const bass = notes[step < 8 ? 0 : 8] - 55;
  bars.forEach((bar, i) => {
    const peak = Math.max(
      0,
      8 - Math.abs(i - lead) * 1.6,
      6 - Math.abs(i - bass) * 1.5,
      4 - Math.abs(i - lead - 7),
    );
    const segments = Math.round(peak * (0.8 + 0.2 * Math.sin(i * 9 + beat)));
    bar.style.clipPath =
      "inset(" + (24 - (timer ? segments * 3 : 0)) + "px 0 0)";
  });
}
function adjust() {
  paintRange(volume);
  volume.dataset.tip = "Volume: " + volume.value + "%";
  if (gain) gain.gain.value = muted ? 0 : volume.value / 1200;
}
volume.oninput = adjust;
adjust();
$("#sound").onclick = () => {
  muted = !muted;
  if (localPlayer) localPlayer.muted = muted;
  $("#sound").classList.toggle("muted", muted);
  $("#sound").ariaLabel = muted ? "Unmute" : "Mute";
  adjust();
};
function startAudio() {
  if (!audio) {
    audio = new AudioContext();
    gain = audio.createGain();
    gain.connect(audio.destination);
    adjust();
  }
  audio.resume();
}
function play() {
  startAudio();
  if (timer) return;
  localPlayer?.pause();
  setPlayback(true);
  timer = setInterval(() => {
    const notes = songs[song][1];
    const now = audio.currentTime;
    for (const pitch of [notes[beat % 16], notes[beat % 16 < 8 ? 0 : 8] - 12]) {
      const tone = audio.createOscillator(),
        env = audio.createGain();
      tone.type = "triangle";
      tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      env.gain.setValueAtTime(1, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      tone.connect(env).connect(gain);
      tone.start();
      tone.stop(now + 0.33);
    }
    beat++;
    draw();
  }, 200);
}
function setPlayback(playing) {
  const control = $("#play");
  control.classList.toggle("playing", playing);
  control.ariaLabel = control.dataset.tip = playing ? "Pause" : "Play";
}
function pause() {
  setPlayback(false);
  clearInterval(timer);
  timer = null;
}
function stop() {
  pause();
  beat = 0;
  draw();
}
function select(index) {
  song = (index + songs.length) % songs.length;
  highlightTrack();
  stop();
  play();
}
$("#play").onclick = () => (timer ? pause() : play());
$("#prev").onclick = () => select(song - 1);
$("#next").onclick = () => select(song + 1);
$("#music .close").addEventListener("click", stop);
draw();

// Paint keeps a bounded stack of snapshots, including before clearing the page.
setupChoiceMenu($("#brush-size"), (option) => {
  $("#size").value = option.value;
});
const sheet = $("#paint canvas");
const brush = sheet.getContext("2d");
const undoStack = [];
const undo = $("#undo");
const eraser = $("#eraser");
let ink = "black";
function blank() {
  brush.fillStyle = "white";
  brush.fillRect(0, 0, sheet.width, sheet.height);
}
blank();
function remember() {
  if (undoStack.length === 15) undoStack.shift();
  undoStack.push(brush.getImageData(0, 0, sheet.width, sheet.height));
  undo.disabled = false;
}
undo.onclick = () => {
  brush.putImageData(undoStack.pop(), 0, 0);
  undo.disabled = !undoStack.length;
};
$("#clear").onclick = () => {
  remember();
  blank();
};
$("#save").onclick = () => {
  const link = document.createElement("a");
  link.download = "doodle.png";
  link.href = sheet.toDataURL();
  link.click();
};
eraser.onclick = () =>
  (eraser.ariaPressed = String(eraser.ariaPressed !== "true"));
for (const color of [
  "black",
  "gray",
  "white",
  "crimson",
  "orange",
  "yellow",
  "lime",
  "green",
  "cyan",
  "dodgerblue",
  "blue",
  "purple",
  "hotpink",
  "brown",
]) {
  const swatch = button($("#palette"), "", () => {
    $("#palette [aria-pressed=true]").ariaPressed = "false";
    swatch.ariaPressed = "true";
    ink = color;
    eraser.ariaPressed = "false";
  });
  swatch.style.background = color;
  swatch.dataset.tip = swatch.ariaLabel = color;
  swatch.ariaPressed = String(color === ink);
}
function point(event) {
  const rect = sheet.getBoundingClientRect();
  return [
    ((event.clientX - rect.left) * sheet.width) / rect.width,
    ((event.clientY - rect.top) * sheet.height) / rect.height,
  ];
}
let lastPoint;
sheet.onpointerdown = (e) => {
  if (e.button !== 0 || !e.isPrimary) return;
  sheet.setPointerCapture(e.pointerId);
  remember();
  brush.lineWidth = Number($("#size").value);
  brush.lineCap = "round";
  brush.strokeStyle = eraser.ariaPressed === "true" ? "white" : ink;
  lastPoint = point(e);
  drawSegment(e);
};
function drawSegment(e) {
  if (!sheet.hasPointerCapture(e.pointerId)) return;
  brush.beginPath();
  brush.moveTo(...lastPoint);
  lastPoint = point(e);
  brush.lineTo(...lastPoint);
  brush.stroke();
}
sheet.onpointermove = drawSegment;

// Media Player uses browser-local object URLs. Release the file on close or replacement.
const mediaWindow = $("#media");
const picker = $("#media-file");
const promptTitle = $(".media-prompt strong");
const promptNote = $(".media-prompt small");
const mediaStatus = $("#media-status");
let localPlayer = null;
let localURL = null;

const transport = $("#transport");
const mediaPlay = $("#media-play");
const seek = $("#seek");
const mediaVolume = $("#media-volume");
const mediaMute = $("#media-mute");
const expand = $("#expand");
const playerBody = $(".player-body");
const visuals = window.createVisualizer?.(
  $("#media audio"),
  $("#visualizer"),
  $("#visual-mode"),
  () => {
    startAudio();
    return audio;
  },
);

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  return minutes + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}
function paintRange(input) {
  input.style.setProperty(
    "--progress",
    (input.valueAsNumber / Number(input.max)) * 100 + "%",
  );
}
function updateTime() {
  if (!localPlayer) return;
  const duration = Number.isFinite(localPlayer.duration)
    ? localPlayer.duration
    : 0;
  seek.disabled = !duration;
  seek.max = duration || 1;
  seek.value = localPlayer.currentTime;
  paintRange(seek);
  const current = formatTime(localPlayer.currentTime);
  const total = formatTime(duration);
  seek.setAttribute("aria-valuetext", current + " of " + total);
  const label = current + " / " + total;
  if ($("#timecode").textContent !== label) $("#timecode").textContent = label;
}
function updateTransport() {
  if (!localPlayer) return;
  const playing = !localPlayer.paused && !localPlayer.ended;
  mediaPlay.classList.toggle("playing", playing);
  mediaPlay.ariaLabel = mediaPlay.dataset.tip = playing ? "Pause" : "Play";
  const silent = localPlayer.muted || !localPlayer.volume;
  mediaMute.classList.toggle("muted", silent);
  mediaMute.ariaLabel = mediaMute.dataset.tip = silent ? "Unmute" : "Mute";
  paintRange(mediaVolume);
}
for (const player of all("#media video, #media audio")) {
  for (const event of [
    "timeupdate",
    "durationchange",
    "loadedmetadata",
    "seeked",
  ])
    player.addEventListener(event, updateTime);
  for (const event of ["play", "pause", "ended", "volumechange"])
    player.addEventListener(event, updateTransport);
}
function playLocal() {
  if (localPlayer.tagName === "AUDIO") visuals?.enable();
  const url = localURL;
  localPlayer.play().catch((error) => {
    if (localURL !== url || error.name === "AbortError") return;
    if (error.name === "NotAllowedError")
      mediaStatus.textContent = "Press Play to start";
    else resetMedia("Can't play this file. Try MP4 or MP3.");
  });
}
mediaPlay.onclick = $("#media video").onclick = () => {
  if (localPlayer.paused) playLocal();
  else localPlayer.pause();
};
$("#media-stop").onclick = () => {
  localPlayer.pause();
  localPlayer.currentTime = 0;
  updateTime();
};
seek.oninput = () => {
  localPlayer.currentTime = seek.valueAsNumber;
  updateTime();
};
mediaMute.onclick = () => {
  if (!localPlayer.volume) {
    mediaVolume.value = 100;
    localPlayer.volume = 1;
    localPlayer.muted = false;
  } else localPlayer.muted = !localPlayer.muted;
  updateTransport();
};
mediaVolume.oninput = () => {
  localPlayer.volume = mediaVolume.valueAsNumber / 100;
  localPlayer.muted = false;
  updateTransport();
};
function syncFullscreen() {
  const full =
    document.fullscreenElement === playerBody ||
    mediaWindow.classList.contains("maximized");
  expand.classList.toggle("expanded", full);
  expand.ariaLabel = expand.dataset.tip = full
    ? "Exit full screen"
    : "Full screen";
}
function exitPlayerFullscreen() {
  if (document.fullscreenElement === playerBody) document.exitFullscreen();
  mediaWindow.classList.remove("maximized");
  syncFullscreen();
}
expand.onclick = async () => {
  if (expand.classList.contains("expanded")) return exitPlayerFullscreen();
  if (document.fullscreenEnabled && playerBody.requestFullscreen) {
    try {
      await playerBody.requestFullscreen();
      return;
    } catch {
      // A browser may allow native video fullscreen only. Keep our controls in the page.
    }
  }
  mediaWindow.classList.add("maximized");
  syncFullscreen();
};
document.addEventListener("fullscreenchange", syncFullscreen);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mediaWindow.classList.contains("maximized"))
    exitPlayerFullscreen();
});

function releaseMedia() {
  if (!localPlayer) return;
  localPlayer.onplay = localPlayer.onerror = null;
  localPlayer.pause();
  localPlayer.removeAttribute("src");
  localPlayer.load();
  localPlayer.hidden = true;
  localPlayer = null;
  URL.revokeObjectURL(localURL);
  localURL = null;
}
function resetMedia(message = "Ready") {
  exitPlayerFullscreen();
  transport.hidden = true;
  visuals?.disable();
  releaseMedia();
  $(".media-prompt").hidden = false;
  promptTitle.textContent = "Drop a video or audio file here";
  promptNote.textContent = "Plays on your device. Nothing is uploaded.";
  mediaStatus.textContent = message;
  mediaStatus.dataset.tip = message;
}
function openMedia(file) {
  if (!file) return;
  show("media");
  resetMedia();
  const failure = "Can't play this file. Try MP4 or MP3.";
  if (
    !file.size ||
    /mpegurl|scpls/i.test(file.type) ||
    /\.(m3u8?|pls|mpd)$/i.test(file.name)
  ) {
    resetMedia(failure);
    return;
  }
  const audioOnly =
    file.type.startsWith("audio/") ||
    /\.(mp3|m4a|ogg|oga|flac|wav|aac|opus)$/i.test(file.name);
  const player = audioOnly ? $("#media audio") : $("#media video");
  localPlayer = player;
  localURL = URL.createObjectURL(file);
  $(".media-prompt").hidden = !audioOnly;
  promptTitle.textContent = file.name;
  promptNote.textContent = "Local audio";
  mediaStatus.textContent = mediaStatus.dataset.tip = file.name;
  player.hidden = false;
  player.muted = muted;
  player.onplay = pause;
  player.onerror = () => {
    if (player === localPlayer && player.error) resetMedia(failure);
  };
  player.src = localURL;
  transport.hidden = false;
  expand.hidden = false;
  // Devices that enforce hardware volume still support the mute button.
  player.volume = 0.5;
  mediaVolume.hidden = player.volume !== 0.5;
  if (!mediaVolume.hidden) player.volume = mediaVolume.valueAsNumber / 100;
  updateTime();
  updateTransport();
  playLocal();
}
$("#open-file").onclick = () => picker.click();
picker.onchange = () => {
  const file = picker.files[0];
  picker.value = "";
  openMedia(file);
};
$("#media .close").addEventListener("click", () => resetMedia());
$("#reset").addEventListener("click", () => resetMedia());
document.addEventListener("dragover", (event) => {
  if (!event.dataTransfer.types.includes("Files")) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
  mediaWindow.classList.add("dragging");
});
document.addEventListener("dragleave", (event) => {
  if (!event.relatedTarget) mediaWindow.classList.remove("dragging");
});
document.addEventListener("drop", (event) => {
  mediaWindow.classList.remove("dragging");
  if (!event.dataTransfer.files.length) return;
  event.preventDefault();
  openMedia(event.dataTransfer.files[0]);
});

// Keep hover hints inside the desktop, including the fullscreen media player.
const tip = document.createElement("div");
tip.id = "desktop-tip";
tip.hidden = true;
tip.setAttribute("aria-hidden", "true");
let tipTimer, tipTarget;
function hideTip() {
  clearTimeout(tipTimer);
  tip.hidden = true;
  tipTarget = null;
}
document.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || event.buttons) return;
  const target = event.target.closest("button, [data-tip]");
  if (target === tipTarget) return;
  hideTip();
  if (!target?.dataset.tip) return;
  tipTarget = target;
  tipTimer = setTimeout(() => {
    if (!target.matches(":hover")) return hideTip();
    (document.fullscreenElement || document.body).append(tip);
    tip.textContent = target.dataset.tip;
    tip.hidden = false;
    tip.style.left =
      Math.min(event.clientX + 10, innerWidth - tip.offsetWidth - 3) + "px";
    tip.style.top =
      (event.clientY + 22 + tip.offsetHeight < innerHeight
        ? event.clientY + 20
        : event.clientY - tip.offsetHeight - 5) + "px";
  }, 500);
});
for (const event of ["pointerdown", "keydown", "blur", "resize"])
  window.addEventListener(event, hideTip);
document.documentElement.addEventListener("pointerleave", hideTip);
