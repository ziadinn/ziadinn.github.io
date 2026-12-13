// Deliberately fictional. No analytics, network requests, or saved messages.
(() => {
  const counter = $("#visitors");
  const face = $(".odometer");
  const wheels = Array.from({ length: 7 }, () =>
    face.appendChild(document.createElement("i")),
  );
  let tick;
  function roll(number) {
    const digits = String(number).padStart(7, "0");
    wheels.forEach((wheel, i) => {
      if (wheel.textContent === digits[i]) return;
      wheel.textContent = digits[i];
      wheel.animate(
        [{ transform: "rotateX(-90deg)" }, { transform: "rotateX(0deg)" }],
        180,
      );
    });
  }
  function breakGlass() {
    face.classList.add("broken");
    counter.dataset.tip = "Click to fix the counter";
    face.animate(
      [0, -5, 4, -3, 2, 0].map((x) => ({
        transform: "translateX(" + x + "px)",
      })),
      270,
    );
    for (let i = 0; i < 18; i++) {
      const piece = face.appendChild(document.createElement("span"));
      const x = Math.random() * 174 - 87;
      const y = Math.random() * 53 + 9;
      const flight = piece.animate(
        [
          { transform: "translate(0,0)" },
          {
            transform: `translate(${x * 0.48}px,-${y}px) rotate(${x * 3}deg)`,
            offset: 0.36,
          },
          {
            transform: `translate(${x}px,95px) rotate(${x * 8}deg)`,
            opacity: 0,
          },
        ],
        550 + Math.random() * 420,
      );
      flight.onfinish = () => piece.remove();
    }
  }
  function runCounter(delay) {
    clearTimeout(tick);
    face.classList.remove("broken");
    counter.dataset.tip = "Give the counter a tap";
    let count = 9999994;
    roll(count);
    function advance() {
      count++;
      roll(count % 10000000);
      if (count === 10000000) breakGlass();
      else tick = setTimeout(advance, delay);
    }
    tick = setTimeout(advance, delay);
  }
  counter.onclick = () => runCounter(240);
  runCounter(1300);

  const chat = $("#msn");
  const log = $("#messages");
  const compose = $("#compose");
  const input = compose.querySelector("input");
  const send = $("#send");
  const typing = $("#typing");
  const names = {
    slayer: "n00bSlay3r",
    void: "xX_V0iD_Xx",
    lag: "LagZilla",
    me: "You",
    pc4: "PC 4",
    static: "st4tic",
    luna: "luna.exe",
    dial: "dialtone",
  };
  // Seconds between messages, including the typing indicator. The first two
  // lines are already on screen when the visitor joins.
  const gamerz = [
    [0, "slayer", "anyone up for some 1.6"],
    [0, "lag", "yea gimme a sec. found a bunch of old demos on this drive"],
    [4, "void", "pls tell me u still have the one where i aced on dust2"],
    [4, "lag", "ive got 6 mins of u trying to spray ur logo on a chicken"],
    [3, "void", "send it lol"],
    [5, "lag", "k check ur hotmail"],
    [4, "void", "dude what is this"],
    [
      10,
      "void",
      "Fw: Fw: FWD: DO NOT DELETE!! a girl in ohio broke this chain. now every night at 3:17 her phone rings and she can hear herself sleeping. send this to 10 ppl before midnight. sorry i dont make the rules",
    ],
    [4, "lag", "rofl wrong attachment"],
    [5, "slayer", "void why did u just forward it to me 10 times"],
    [3, "void", "im not taking any chances"],
    [5, "lag", "oh man"],
    [3, "lag", "remember that map we made of the lan cafe"],
    [4, "slayer", "cs_afterhours!!"],
    [4, "void", "haha the coke machine was taller than the door"],
    [4, "slayer", "i spent a whole sunday getting that texture right :("],
    [
      6,
      "lag",
      "watching a demo on it now. even the bit of paper on pc 4 is there",
    ],
    [4, "void", "OUT OF ORDER"],
    [2, "lag", "yep"],
    [
      5,
      "slayer",
      "used to put that there so nobody took my seat while i got food",
    ],
    [3, "void", "that was YOU??"],
    [6, "lag", "hang on. did u ever finish the bit upstairs"],
    [3, "slayer", "no. the stairs just go up to a wall"],
    [5, "lag", "theres a door here"],
    [3, "void", "go thru it"],
    [5, "lag", "its a demo mate. i go wherever i went in 2005"],
    [2, "void", "well where did u go in 2005"],
    [7, "lag", "upstairs apparently"],
    [5, "lag", "its the same cafe again"],
    [3, "lag", "all the pcs are on up here tho"],
    [5, "slayer", "i only made one room. send me the map"],
    [4, "lag", "sec. im gonna slow this down"],
    [6, "lag", "pc 4 has msn open"],
    [3, "void", "nice texture :P"],
    [5, "lag", "no the little pencil is moving. someones typing"],
    [5, "slayer", "can u read it"],
    [7, "lag", "it says well where did u go in 2005"],
    [3, "void", "lol"],
    [4, "void", "wait"],
    [5, "lag", "its catching up"],
    [3, "slayer", "pause it"],
    [5, "lag", "i did. the chat keeps going"],
    [6, "lag", "theres a line here none of us have said yet"],
    [4, "void", "what does it say"],
    [6, "lag", "it says move over ur in my seat"],
    [5, null, "You have received a nudge.", "nudge"],
    [4, "slayer", "who sent that"],
    [6, "lag", "guys"],
    [4, "lag", "somebody just took the paper off pc 4"],
    [4, "void", "can u see who"],
    [5, "lag", "no. i can see the chair in the reflection on the coke machine"],
    [4, "lag", "it just rolled back a bit"],
    [5, "slayer", "lag i used a photo for the side of that machine"],
    [3, "slayer", "the chair is in the photo"],
    [6, "lag", "its empty in the photo right"],
    [5, "slayer", "yeah"],
    [7, "void", "lag?"],
    [4, "lag", "someone just opened the invite window on pc 4"],
    [4, "void", "whos on the list"],
    [4, "lag", "just one name"],
    [5, "lag", "wait. its asking to join OUR conversation"],
    [3, "slayer", "dont click anything"],
    [2, null, "PC 4 has joined the conversation."],
    [3, "pc4", "move over ur in my seat"],
  ];
  const nightShift = [
    [0, "static", "anybody else still up"],
    [0, "dial", "yea. why is ur display pic the hallway outside ur flat"],
    [5, "static", "lol i taped my old logitech to the peephole"],
    [5, "static", "somebody keeps leaving stuff on my mat"],
    [4, "luna", "what kinda stuff"],
    [4, "static", "a key. then a little plastic 3"],
    [4, "static", "tonight it was a B"],
    [5, "dial", "congrats u have a flat number"],
    [4, "static", "im in 3b. the letters are still on my door tho"],
    [6, "luna", "does the cam actually work in that light"],
    [
      5,
      "static",
      "ya i found a plugin on mess.be that updates ur pic when it sees movement",
    ],
    [4, "dial", "all i see is a really depressing carpet"],
    [4, "static", "welcome to my building"],
    [7, "luna", "oh hey", "far"],
    [3, "luna", "whos that by the stairs"],
    [5, "static", "where"],
    [4, "dial", "yellow coat. end of the hall"],
    [5, "static", "thats weird. i just looked and theres nobody there"],
    [4, "luna", "maybe msn cached it"],
    [6, "static", "hang on i know that coat"],
    [4, "static", "its hanging up right here next to me"],
    [4, "dial", "lots of ppl have yellow raincoats dude"],
    [
      6,
      "static",
      "i caught the hood in a bike chain. look at the black tape on it",
    ],
    [5, "luna", "can u send the full size one"],
    [6, "static", "trying. it keeps saving over the same jpg"],
    [5, "dial", "it changed again", "near"],
    [4, "dial", "why is he walking backwards"],
    [6, "static", "ok im taking the cam off"],
    [5, "luna", "wait"],
    [3, "luna", "is that ur door at the end"],
    [5, "static", "no thats the stairs. theres a red exit sign above it"],
    [5, "luna", "i can read 3B on it now", "door"],
    [6, "dial", "i see it too"],
    [4, "static", "i unplugged the usb like 20 secs ago"],
    [7, "static", "someone just put a key in the lock"],
    [3, "dial", "put the chain on"],
    [4, "static", "its on"],
    [6, "static", "theyre having trouble with it"],
    [4, "luna", "dont open it"],
    [6, "static", "no i mean the key"],
    [4, "static", "u have to pull the door towards u a little or it wont turn"],
    [7, "static", "they just did it"],
    [6, "dial", "get away from the door"],
    [5, "static", "the chain caught. i can see a bit of yellow"],
    [7, "static", "he slid something thru the gap"],
    [4, "luna", "what"],
    [6, "static", "its a photo of the hallway"],
    [4, "static", "taken from the stairs looking back at my door"],
    [5, "dial", "whos in it"],
    [6, "static", "me. im kneeling down picking up the photo"],
    [8, null, "st4tic has left the conversation.", "empty"],
    [6, "luna", "static??"],
    [7, null, "st4tic has joined the conversation."],
    [5, "static", "sorry was trying to get in"],
    [5, "dial", "get in where"],
    [7, "static", "my flat"],
    [5, "static", "someones put the chain on from the inside", "inside"],
  ];

  function conversation(story, progressKey, roster, ending) {
    return {
      story,
      progressKey,
      roster,
      ending,
      cursor: 0,
      remaining: undefined,
      draft: "",
      transcript: document.createDocumentFragment(),
      scroll: 0,
    };
  }
  const rooms = {
    gamerz: conversation(
      gamerz,
      "msn.cs_afterhours.v1",
      "n00bSlay3r, xX_V0iD_Xx, LagZilla and you",
      "PC 4",
    ),
    night: conversation(
      nightShift,
      "msn.night_shift.v1",
      "st4tic, luna.exe, dialtone and you",
      "st4tic",
    ),
  };
  const hallway = $("#hallway");
  function zoom(open) {
    hallway.setAttribute("aria-expanded", open);
    hallway.ariaLabel = open
      ? "Shrink hallway picture"
      : "Enlarge hallway picture";
  }
  hallway.onclick = () =>
    zoom(hallway.getAttribute("aria-expanded") !== "true");
  chat.addEventListener("click", (event) => {
    if (!hallway.contains(event.target)) zoom(false);
  });
  chat.addEventListener("keydown", (event) => {
    if (event.key === "Escape") zoom(false);
  });
  let room = rooms.gamerz;
  let pending;
  let due;
  function addLine(who, text) {
    const row = document.createElement(who ? "p" : "em");
    if (who) {
      row.className = who;
      row.textContent = names[who] + (who === "me" ? " say:" : " says:");
      const message = document.createElement("span");
      message.textContent = text;
      row.append(message);
    } else row.textContent = text;
    const atBottom = log.scrollHeight - log.clientHeight - log.scrollTop < 24;
    log.append(row);
    if (log.children.length > 100) log.firstElementChild.remove();
    if (atBottom || who === "me") log.scrollTop = log.scrollHeight;
  }
  function nudge() {
    chat.animate(
      [0, -7, 6, -6, 5, -3, 3, 0].map((x) => ({ left: `calc(50% + ${x}px)` })),
      320,
    );
  }
  // Only the script position and remaining delay persist across page loads.
  function saveProgress() {
    const { cursor, remaining, progressKey } = room;
    if (!cursor) return;
    try {
      localStorage.setItem(
        progressKey,
        JSON.stringify({ cursor, remaining, revision: 2 }),
      );
    } catch {
      // In-memory progress still works if storage is blocked.
    }
  }
  function restoreProgress() {
    const { story, progressKey } = room;
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey));
      // Skip the new six-message aside for readers already past it.
      if (story === gamerz && saved?.revision == null && saved?.cursor > 5)
        saved.cursor += 6;
      if (
        Number.isInteger(saved?.cursor) &&
        saved.cursor >= 2 &&
        saved.cursor <= story.length
      ) {
        room.cursor = saved.cursor;
        if (
          Number.isFinite(saved.remaining) &&
          saved.remaining >= 0 &&
          room.cursor < story.length &&
          saved.remaining <= story[room.cursor][0] * 1000
        )
          room.remaining = saved.remaining;
      }
    } catch {}
    addLine(null, "You have joined the conversation.");
    while (story[room.cursor]?.[0] === 0) room.cursor++;
    for (const [, who, text] of story.slice(0, room.cursor)) addLine(who, text);
    saveProgress();
  }
  function updateRoom() {
    const { story, cursor } = room;
    const night = room === rooms.night;
    hallway.hidden = !night;
    $("#buddy-picture").hidden = night;
    let roster = room.roster;
    if (night) {
      const frame = story
        .slice(0, cursor)
        .reverse()
        .find((line) => line[3])?.[3];
      const src = "assets/hallway.svg" + (frame ? "#" + frame : "");
      const picture = hallway.querySelector("img");
      if (picture.getAttribute("src") !== src) picture.src = src;
      if (story[cursor - 1]?.[3] === "empty")
        roster = "luna.exe, dialtone and you";
    } else if (story[cursor]?.[1] === "pc4" || cursor === story.length) {
      roster = "n00bSlay3r, xX_V0iD_Xx, LagZilla, PC 4 and you";
    }
    $(".msn-banner small").textContent = roster;
  }
  function nextLine() {
    const { story, cursor } = room;
    updateRoom();
    if (cursor === story.length) {
      typing.textContent = room.ending + " is typing a message…";
      return;
    }
    const [seconds, who, text, effect] = story[cursor];
    const delay = room.remaining ?? seconds * 1000;
    room.remaining = undefined;
    due = performance.now() + delay;
    function deliver() {
      pending = undefined;
      typing.textContent = "";
      addLine(who, text);
      if (effect === "nudge") nudge();
      room.cursor++;
      saveProgress();
      nextLine();
    }
    if (!who) {
      pending = setTimeout(deliver, delay);
      return;
    }
    const duration = Math.min(delay, seconds * 700, 850 + text.length * 55);
    pending = setTimeout(() => {
      typing.textContent = names[who] + " is typing a message…";
      pending = setTimeout(deliver, duration);
    }, delay - duration);
  }
  function pauseRoom() {
    if (pending !== undefined)
      room.remaining = Math.max(0, due - performance.now());
    clearTimeout(pending);
    pending = undefined;
    typing.textContent = "";
    zoom(false);
    saveProgress();
  }
  function syncChat() {
    if (chat.hidden || document.hidden) return pauseRoom();
    if (pending !== undefined) return;
    if (!room.cursor) restoreProgress();
    nextLine();
  }
  const tabs = all(".msn-rooms button");
  function switchRoom(key) {
    const target = rooms[key];
    if (!target || target === room) return;
    pauseRoom();
    room.scroll = log.scrollTop;
    room.transcript.append(...log.childNodes);
    room.draft = input.value;
    room = target;
    log.append(room.transcript);
    log.scrollTop = room.scroll;
    input.value = room.draft;
    send.disabled = !input.value.trim();
    for (const tab of tabs)
      tab.setAttribute("aria-pressed", tab.dataset.room === key);
    try {
      localStorage.setItem("msn.room", key);
    } catch {}
    syncChat();
  }
  for (const tab of tabs) tab.onclick = () => switchRoom(tab.dataset.room);
  try {
    const lastRoom = localStorage.getItem("msn.room");
    if (lastRoom === "night") switchRoom(lastRoom);
  } catch {}
  new MutationObserver(syncChat).observe(chat, {
    attributes: true,
    attributeFilter: ["hidden"],
  });
  document.addEventListener("visibilitychange", syncChat);
  input.oninput = () => (send.disabled = !input.value.trim());
  compose.onsubmit = (event) => {
    event.preventDefault();
    if (!input.value.trim()) return;
    addLine("me", input.value.trim());
    input.value = "";
    send.disabled = true;
    input.focus();
  };
  $("#grin").onclick = () => {
    if (input.value.length < input.maxLength)
      input.setRangeText("☺", input.selectionStart, input.selectionEnd, "end");
    input.oninput();
    input.focus();
  };
  $("#nudge").onclick = () => {
    addLine(null, "You have just sent a nudge.");
    nudge();
  };
})();
