(function () {
  'use strict';
  const E = window.Engine, P = window.PUZZLE, B = E.board(P);
  const SIZE = 48;
  const KEY = 'squeeze-inn:' + P.day;
  const $ = id => document.getElementById(id);
  const xy = c => [(c % B.width) * SIZE, Math.floor(c / B.width) * SIZE];

  let saved = { game: E.newGame(), attempt: 1, best: null };
  try { saved = JSON.parse(localStorage.getItem(KEY)) || saved; } catch (e) { /* start fresh */ }

  let variant = 0, turns = 0, mirrored = false, hover = null, hint = null, painting = null;
  let selection = new Set();
  let message = '';

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* play on without saving */ } };

  function resetSelection() {
    const g = saved.game;
    selection = new Set(g.status === 'closing'
      ? g.pieces.filter(p => p.room === g.room).flatMap(p => [...p.cells, ...p.clear]) : []);
    hint = null;
  }

  function apply(result) {
    if (result.error) { message = result.error; return render(); }
    const before = saved.game;
    saved.game = result.state;
    message = '';
    variant = 0; turns = 0; mirrored = false; hover = null;
    if (saved.game.status !== before.status) resetSelection();
    if (saved.game.status === 'finished') {
      const r = saved.game.result;
      if (!saved.best || r.total > saved.best.total) saved.best = { ...r, attempt: saved.attempt };
    }
    save();
    render();
  }

  // ---- drawing ----
  const rect = (c, cls, inset = 0, data = '') => {
    const [x, y] = xy(c);
    return `<rect class="${cls}" x="${x + inset}" y="${y + inset}" width="${SIZE - 2 * inset}" height="${SIZE - 2 * inset}" ${data}/>`;
  };

  function line(cell, side, cls, data = '') {
    const [x, y] = xy(cell);
    const [x1, y1, x2, y2] = {
      n: [x, y, x + SIZE, y], s: [x, y + SIZE, x + SIZE, y + SIZE],
      w: [x, y, x, y + SIZE], e: [x + SIZE, y, x + SIZE, y + SIZE],
    }[side];
    return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${data}/>`;
  }

  function walls(cells) {
    const set = new Set(cells);
    return cells.flatMap(c => Object.keys(E.SIDES)
      .filter(s => !set.has(E.step(B, c, s))).map(s => line(c, s, 'wall'))).join('');
  }

  function drawBoard() {
    const g = saved.game;
    let out = [...B.inside].map(c => rect(c, 'cell', 0, `data-cell="${c}"`)).join('');
    const through = 'pointer-events="none"';
    g.rooms.forEach(r => { out += r.cells.map(c => rect(c, 'room', 0, `data-cell="${c}"`)).join(''); });
    selection.forEach(c => { out += rect(c, 'selected', 1, `data-cell="${c}"`); });
    g.pieces.forEach(p => {
      out += p.clear.map(c => rect(c, 'clear', 8, through)).join('');
      out += p.cells.map(c => rect(c, 'piece', 3, through)).join('');
      const [x, y] = xy(p.cells[0]);
      out += `<text x="${x + 6}" y="${y + 18}">${p.name}</text>`;
    });
    if (g.status === 'furnishing' && hover !== null) {
      const ghost = E.pieceAt(P, g, variant, turns, mirrored, hover);
      const cls = ghost.error ? 'ghost-bad' : 'ghost-ok';
      out += ghost.piece.cells.map(c => rect(c, cls, 3, through)).join('');
      out += ghost.piece.clear.map(c => rect(c, cls, 16, through)).join('');
    }
    // outer walls
    B.inside.forEach(c => Object.keys(E.SIDES).forEach(s => {
      if (!B.inside.has(E.step(B, c, s))) out += line(c, s, 'wall');
    }));
    g.rooms.forEach(r => { out += walls(r.cells) + line(r.door.cell, r.door.side, 'door'); });
    if (g.frontDoor) out += line(g.frontDoor.cell, g.frontDoor.side, 'door');

    if (g.status === 'door') {
      B.inside.forEach(c => Object.keys(E.SIDES).forEach(s => {
        if (!B.inside.has(E.step(B, c, s))) out += line(c, s, 'edge', `data-door="${c}:${s}"`);
      }));
    }
    if (g.status === 'closing') {
      const taken = new Set(g.rooms.flatMap(r => r.cells));
      selection.forEach(c => Object.keys(E.SIDES).forEach(s => {
        const n = E.step(B, c, s);
        if (!B.inside.has(n) || selection.has(n) || taken.has(n)) return;
        const cls = hint && hint.cell === c && hint.side === s ? 'edge hint' : 'edge';
        out += line(c, s, cls, `data-door="${c}:${s}"`);
      }));
    }
    const svg = $('board');
    svg.setAttribute('viewBox', `-8 -8 ${B.width * SIZE + 16} ${B.height * SIZE + 16}`);
    svg.innerHTML = out;
  }

  function preview(item) {
    const cells = E.orient(item.shape, turns, mirrored);
    const w = Math.max(...cells.map(c => c.x)) + 1, h = Math.max(...cells.map(c => c.y)) + 1;
    return `<svg width="${w * 18}" height="${h * 18}" aria-hidden="true">` + cells.map(c =>
      `<rect class="${c.ch === '#' ? 'piece' : 'clear'}" x="${c.x * 18 + 2}" y="${c.y * 18 + 2}" width="14" height="14"/>`).join('') + '</svg>';
  }

  function drawPanel() {
    const g = saved.game;
    const room = P.rooms[g.room];
    let heading = '', help = '', cards = '', actions = '';
    if (g.status === 'door') {
      heading = 'Place the front door';
      help = 'Click an outer wall.';
    } else if (g.status === 'furnishing') {
      heading = `${room.name} — card ${g.card + 1} of ${room.cards.length}`;
      help = 'Pick a variant, then click its top-left square. Dashed squares must stay free.';
      cards = [0, 1].map(i => {
        const item = E.variant(P, g, i);
        return `<button data-variant="${i}" aria-pressed="${i === variant}">${preview(item)}<br>${item.name}</button>`;
      }).join('');
      actions = '<button data-act="turn">Turn (R)</button><button data-act="mirror">Mirror (F)</button><button data-act="skip">Skip card</button>';
    } else if (g.status === 'closing') {
      heading = `${room.name} — draw the walls`;
      help = 'Click or drag to mark the room’s squares, then click an orange edge to put the door there.';
      actions = '<button data-act="suggest">Suggest walls</button><button data-act="clear">Clear marks</button>';
    } else {
      const r = g.result;
      heading = `Finished: ${r.total} points`;
      help = `${r.squares} furniture squares, +${r.bonus} for wishes, ${r.empty} empty room(s).`;
    }
    $('heading').textContent = heading;
    $('help').textContent = help;
    $('cards').innerHTML = cards;
    $('actions').innerHTML = actions;
    $('message').textContent = message;

    const met = E.metWishes(P, g);
    $('wishes').innerHTML = P.wishes.map(w => `<li>${met.includes(w) ? '✅ ' : ''}${w.text} (+${w.bonus})</li>`).join('');

    const best = saved.best;
    let record = `Attempt ${saved.attempt}. ` + (best ? `Best: ${best.total} points.` : 'No finished attempt yet.');
    if (best) {
      record += `<br>Share:<textarea readonly rows="2">Squeeze Inn · ${P.day} · ${best.total} points · wishes ${best.wishesMet}/${P.wishes.length} · empty rooms ${best.empty} · attempt ${best.attempt}</textarea>`;
    }
    $('record').innerHTML = record;
  }

  function render() { drawBoard(); drawPanel(); }

  // ---- input ----
  const act = {
    turn: () => { turns = (turns + 1) % 4; render(); },
    mirror: () => { mirrored = !mirrored; render(); },
    skip: () => apply(E.skip(P, saved.game)),
    clear: () => { selection = new Set(); hint = null; render(); },
    suggest: () => {
      const w = saved.game.witness;
      if (!w) { message = 'No suggestion available.'; return render(); }
      selection = new Set(w.cells);
      hint = w.door;
      message = '';
      render();
    },
  };

  function paint(cell) {
    if (painting) selection.add(cell); else selection.delete(cell);
    hint = null;
    render();
  }

  const board = $('board');
  const cellUnder = e => {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    return el && el.dataset && el.dataset.cell !== undefined ? Number(el.dataset.cell) : null;
  };

  board.addEventListener('pointerdown', e => {
    const g = saved.game;
    const { door, cell } = e.target.dataset;
    if (door !== undefined) {
      const [c, side] = door.split(':');
      if (g.status === 'door') apply(E.placeFrontDoor(P, g, Number(c), side));
      else apply(E.closeRoom(P, g, [...selection], { cell: Number(c), side }));
    } else if (cell !== undefined) {
      const at = Number(cell);
      if (g.status === 'furnishing') {
        // Touch has no hover: the first tap previews, the second places.
        if (e.pointerType === 'touch' && hover !== at) { hover = at; return render(); }
        apply(E.place(P, g, variant, turns, mirrored, at));
      } else if (g.status === 'closing') {
        painting = !selection.has(at);
        paint(at);
      }
    }
  });
  window.addEventListener('pointermove', e => {
    const at = cellUnder(e);
    if (at === null) return;
    if (painting !== null) {
      if (selection.has(at) !== painting) paint(at);
    } else if (saved.game.status === 'furnishing' && at !== hover && e.pointerType !== 'touch') {
      hover = at;
      render();
    }
  });
  window.addEventListener('pointerup', () => { painting = null; });
  window.addEventListener('pointercancel', () => { painting = null; });

  $('cards').addEventListener('click', e => {
    const button = e.target.closest('[data-variant]');
    if (button) { variant = Number(button.dataset.variant); render(); }
  });
  $('actions').addEventListener('click', e => {
    const button = e.target.closest('[data-act]');
    if (button) act[button.dataset.act]();
  });
  window.addEventListener('keydown', e => {
    if (saved.game.status !== 'furnishing' || e.ctrlKey || e.metaKey) return;
    if (e.key === 'r' || e.key === 'R') act.turn();
    if (e.key === 'f' || e.key === 'F') act.mirror();
  });
  let armed = false;
  $('restart').addEventListener('click', () => {
    // Pop-up dialogs are blocked in some viewers, so ask with a second tap.
    if (saved.game.status !== 'finished' && saved.game.status !== 'door' && !armed) {
      armed = true;
      $('restart').textContent = 'Tap again to abandon';
      setTimeout(() => { armed = false; $('restart').textContent = 'New attempt'; }, 4000);
      return;
    }
    armed = false;
    $('restart').textContent = 'New attempt';
    saved.attempt += 1;
    saved.game = E.newGame();
    message = '';
    hover = null;
    resetSelection();
    save();
    render();
  });

  resetSelection();
  render();
}());
