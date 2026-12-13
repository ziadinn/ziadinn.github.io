(() => {
  const library = document.querySelector("#library");
  const game = document.querySelector("#game");
  const board = document.querySelector("#board");
  const status = document.querySelector("#game-status");
  const restart = document.querySelector("#restart");
  const names = {
    noughts: "Tic-Tac-Toe",
    pairs: "Memory Match",
    lights: "Lights Out",
  };
  const games = { noughts: ticTacToe, pairs: memory, lights: lightsOut };
  let pending;

  function playGame(id) {
    clearTimeout(pending);
    library.hidden = true;
    game.hidden = false;
    game.querySelector("strong").textContent = names[id];
    board.replaceChildren();
    board.className = id;
    restart.onclick = () => playGame(id);
    games[id]();
  }
  function back() {
    clearTimeout(pending);
    game.hidden = true;
    library.hidden = false;
  }
  for (const item of library.querySelectorAll("button")) {
    item.onclick = () => playGame(item.dataset.game);
  }
  document.querySelector("#library-back").onclick = back;
  document.querySelector("#games .close").addEventListener("click", back);
  document.querySelector("#reset").addEventListener("click", back);

  function cells(count, move) {
    return Array.from({ length: count }, (_, i) => {
      const tile = document.createElement("button");
      tile.ariaLabel = "Square " + (i + 1);
      tile.onclick = () => move(i);
      board.append(tile);
      return tile;
    });
  }
  function finish(message) {
    status.textContent = message;
    for (const tile of board.children) tile.disabled = true;
  }
  function ticTacToe() {
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    const tiles = cells(9, move);
    status.textContent = "You’re X. Pick a square.";
    function mark(index, letter) {
      const tile = tiles[index];
      tile.disabled = true;
      tile.textContent = letter;
      tile.ariaLabel = "Square " + (index + 1) + ": " + letter;
      tile.className = letter;
      const win = lines.find((line) =>
        line.every((i) => tiles[i].textContent === letter),
      );
      if (win) {
        win.forEach((i) => tiles[i].classList.add("win"));
        finish(letter === "X" ? "You win!" : "Computer wins.");
        return true;
      }
      if (tiles.every((t) => t.disabled)) {
        finish("It’s a draw.");
        return true;
      }
      return false;
    }
    function winningSquare(letter) {
      for (const line of lines) {
        const empty = line.find((i) => !tiles[i].disabled);
        if (
          empty !== undefined &&
          line.filter((i) => tiles[i].textContent === letter).length === 2
        )
          return empty;
      }
    }
    function move(i) {
      if (mark(i, "X")) return;
      const cpu =
        winningSquare("O") ??
        winningSquare("X") ??
        [4, 0, 8, 2, 6, 1, 3, 5, 7].find((j) => !tiles[j].disabled);
      if (!mark(cpu, "O")) status.textContent = "Your turn.";
    }
  }
  function memory() {
    const icons = [
      "star",
      "games",
      "paint",
      "home",
      "music",
      "files",
      "globe",
      "antivirus",
    ];
    const deck = icons.concat(icons);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const tiles = cells(16, move);
    let first = null,
      moves = 0,
      pairs = 0,
      locked = false;
    function hide(i) {
      tiles[i].textContent = "?";
      tiles[i].ariaLabel = "Card " + (i + 1);
      tiles[i].className = "";
    }
    tiles.forEach((_, i) => hide(i));
    status.textContent = "Flip two cards to find a pair.";
    function move(i) {
      if (locked || i === first) return;
      const image = new Image();
      image.src = "assets/icons/" + deck[i] + ".webp";
      image.alt = deck[i];
      tiles[i].replaceChildren(image);
      tiles[i].ariaLabel = deck[i];
      tiles[i].className = "up";
      if (first === null) {
        first = i;
        return;
      }
      const other = first;
      first = null;
      moves++;
      if (deck[other] === deck[i]) {
        tiles[i].disabled = tiles[other].disabled = true;
        pairs++;
      } else {
        locked = true;
        pending = setTimeout(() => {
          hide(i);
          hide(other);
          locked = false;
        }, 800);
      }
      if (pairs === 8) finish("All pairs found in " + moves + " moves!");
      else status.textContent = pairs + " / 8 pairs • Moves: " + moves;
    }
  }
  function lightsOut() {
    const tiles = cells(16, move);
    let moves = 0;
    // Start from all off and apply legal moves so every puzzle is solvable.
    function toggle(i) {
      for (const [j, tile] of tiles.entries()) {
        const distance =
          Math.abs((i % 4) - (j % 4)) +
          Math.abs(Math.floor(i / 4) - Math.floor(j / 4));
        if (distance <= 1)
          tile.ariaPressed = String(tile.classList.toggle("lit"));
      }
    }
    tiles.forEach((tile) => (tile.ariaPressed = "false"));
    for (let i = 0; i < 16; i++) if (Math.random() < 0.32) toggle(i);
    if (!board.querySelector(".lit")) toggle(5);
    status.textContent =
      "Click a light to flip it and its neighbors. Turn them all off!";
    function move(i) {
      moves++;
      toggle(i);
      if (!board.querySelector(".lit"))
        finish("Lights out in " + moves + " moves!");
      else status.textContent = "Turn all the lights off • Moves: " + moves;
    }
  }
})();
