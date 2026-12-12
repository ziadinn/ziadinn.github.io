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
  if (panel.hidden) return;
  const width = document.documentElement.clientWidth;
  const bottom = taskbar.getBoundingClientRect().top;
  const isNav = panel === shortcuts;
  const availableWidth = width - (isNav ? shortcuts.offsetLeft : 0) - 6;
  const availableHeight = bottom - (isNav ? shortcuts.offsetTop : 0) - 6;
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
  if (id === "games") return launchGames();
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
      moved = true;
      if (handle === el) el.style.zIndex = ++layer;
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
  title.title = "Drag to move";
  const label = win.dataset.name;
  const app = win.id === "ad" ? "games" : win.id;
  const icon = new Image();
  icon.src = "assets/icons/" + app + ".png";
  icon.alt = "";
  win.task = button($("#tasks"), label, () => {
    if (win.hidden || !win.task.classList.contains("active")) show(win.id);
    else minimize();
  });
  win.task.hidden = win.hidden;
  win.task.prepend(icon);
  const entry = button(menu, label, () => show(app));
  entry.prepend(icon.cloneNode());
  menu.insertBefore(entry, $(".menu-footer"));
  function minimize() {
    win.hidden = true;
    win.task.classList.remove("active");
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
function resetPositions() {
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
}
window.addEventListener("resize", resetPositions);
$("#reset").onclick = () => {
  resetPositions();
  $("#pets").replaceChildren();
  clearTimeout(adTimer);
  setOffer(1);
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

// Only one in-page ad and one pending replacement at a time.
const ad = $("#ad");
const offer = $("#offer");
const antivirus = $("#antivirus");
const campaigns = [offer, ...all("#ad .campaign")];
let campaign = 1;
let adTimer;
let protectedMode = false;
try {
  protectedMode = localStorage.getItem("blockDesktopAds") === "on";
} catch {}
const launcher = $("#launcher");
function launchGames() {
  if (protectedMode) return show("antivirus");
  clearTimeout(adTimer);
  for (const panel of campaigns) panel.hidden = true;
  launcher.hidden = false;
  $("#ad .title span").textContent = "Free Games";
  ad.task.lastChild.textContent = "Free Games";
  ad.style.translate = "";
  ad.offsetX = ad.offsetY = 0;
  show("ad");
  adTimer = setTimeout(() => {
    setOffer(1);
    scheduleAd(0);
  }, 950);
}
function setOffer(index) {
  launcher.hidden = true;
  campaign = index % campaigns.length;
  const current = campaigns[campaign];
  for (const panel of campaigns) panel.hidden = panel !== current;
  $("#ad .title span").textContent = current.dataset.title || "Special Offer!";
  ad.task.lastChild.textContent = current.dataset.label || "Free Frog";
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
  ad.task.lastChild.textContent = frog ? "Free Frog" : "Free Dog";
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

const survey = $(".survey form");
$(".survey-intro button").onclick = () => {
  $(".survey-intro").hidden = true;
  survey.hidden = false;
  survey.querySelector("select").focus();
};
survey.onsubmit = (event) => {
  event.preventDefault();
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
function scheduleAd(delay) {
  clearTimeout(adTimer);
  if (protectedMode) return;
  adTimer = setTimeout(() => {
    if (!antivirus.hidden) {
      scheduleAd(600);
      return;
    }
    show("ad");
    ad.style.translate = "";
    const box = ad.getBoundingClientRect();
    const left = innerWidth > 480 ? 130 : 3;
    ad.offsetX =
      left +
      Math.random() * Math.max(0, innerWidth - left - box.width - 6) -
      box.left;
    ad.offsetY =
      3 + Math.random() * Math.max(0, innerHeight - box.height - 44) - box.top;
    ad.style.translate = ad.offsetX + "px " + ad.offsetY + "px";
  }, delay);
}
$("#ad .close").addEventListener("click", () => {
  setOffer(launcher.hidden ? campaign + 1 : 1);
  scheduleAd(350);
});
function updateProtection() {
  clearTimeout(adTimer);
  ad.hidden = ad.task.hidden = true;
  $("#status").textContent = protectedMode
    ? "Pop-ups blocked"
    : "Pop-up protection is off";
  $("#protection-info").textContent = protectedMode
    ? "Free Games is blocked. All desktop pop-ups are disabled."
    : "Free Games can open repeated pop-ups on this desktop. Turn on protection to block them.";
  $("#protect").textContent = protectedMode
    ? "Allow pop-ups"
    : "Block all pop-ups";
  antivirus.classList.toggle("protected", protectedMode);
}
$("#protect").onclick = () => {
  protectedMode = !protectedMode;
  updateProtection();
  try {
    localStorage.setItem("blockDesktopAds", protectedMode ? "on" : "off");
  } catch {
    $("#protection-info").textContent += " This setting lasts until refresh.";
  }
};
window.addEventListener("storage", (event) => {
  if (event.key === "blockDesktopAds") {
    protectedMode = event.newValue === "on";
    updateProtection();
  }
});
setOffer(1);
updateProtection();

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
const volume = $("input[type=range]");
const bars = Array.from({ length: 24 }, () =>
  $("#meter").appendChild(document.createElement("span")),
);
function draw() {
  const sec = Math.floor(beat / 5);
  $("output").textContent = [Math.floor(sec / 60), sec % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  $("#track").textContent = "0" + (song + 1) + ". " + songs[song][0];
  bars.forEach((bar) => (bar.style.height = 3 + Math.random() * 24 + "px"));
}
function adjust() {
  if (gain) gain.gain.value = muted ? 0 : volume.value / 1200;
}
volume.oninput = adjust;
$("#sound").onclick = () => {
  muted = !muted;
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
function pause() {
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
  stop();
  play();
}
$("#play").onclick = play;
$("#pause").onclick = pause;
$("#stop").onclick = stop;
$("#prev").onclick = () => select(song - 1);
$("#next").onclick = () => select(song + 1);
$("#list").onclick = () => ($("#playlist").hidden = !$("#playlist").hidden);
songs.forEach(([name], i) => button($("#playlist"), name, () => select(i)));
$("#music .close").addEventListener("click", stop);
draw();

// Paint keeps a bounded stack of snapshots, including before clearing the page.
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
  swatch.title = swatch.ariaLabel = color;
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
