(function () {
  'use strict';
  const E = window.Engine, P = window.PUZZLE, B = E.board(P);
  const SIZE = 48;
  const KEY = 'squeeze-inn:v2:' + P.day;
  const $ = id => document.getElementById(id);
  const xy = c => [(c % B.width) * SIZE, Math.floor(c / B.width) * SIZE];

  let saved = { game: E.newGame(), attempt: 1, best: null };
  try { saved = JSON.parse(localStorage.getItem(KEY)) || saved; } catch (e) { /* start fresh */ }

  // Screen state. Everything about the game itself is in saved.game.
  let variant = 0, turns = 0, hover = null, painting = null, armed = null;
  let selection = new Set();
  let error = null;                       // { error, cells } from a refused action

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) { /* play on without saving */ } };
  const clearFeedback = () => { error = null; armed = null; };

  function resetSelection() {
    const g = saved.game;
    selection = new Set(g.status === 'closing'
      ? g.pieces.filter(p => p.room === g.room).flatMap(p => [...p.cells, ...p.clear]) : []);
  }

  function apply(result) {
    if (result.error) { error = result; armed = null; return render(); }
    saved.game = result.state;
    variant = 0; turns = 0; hover = null;
    clearFeedback();
    resetSelection();
    if (saved.game.status === 'finished') {
      const r = saved.game.result;
      if (!saved.best || r.total > saved.best.total) saved.best = { ...r, attempt: saved.attempt };
    }
    save();
    render();
  }

  // ---- what there is to explain right now ----
  function feedback() {
    const g = saved.game;
    const lost = g.frontDoor ? E.unreachable(P, g) : [];
    const view = { lost, ghost: null, ghostClass: '', doors: [], notes: [], marks: [] };
    if (g.status === 'furnishing' && hover !== null) {
      const { piece, problems } = E.pieceAt(P, g, variant, turns, hover);
      view.ghost = piece;
      if (problems.length) {
        view.ghostClass = 'ghost-bad';
        view.notes = problems.map(p => p.message);
        view.marks = problems.flatMap(p => p.cells);
      } else {
        const already = new Set(lost.map(u => u.piece));
        const newly = E.unreachable(P, { ...g, pieces: [...g.pieces, piece] }).filter(u => !already.has(u.piece));
        view.ghostClass = newly.length ? 'ghost-warn' : 'ghost-ok';
        view.notes = newly.map(u => u.piece === piece
          ? `Allowed, but the ${piece.name} could not be reached and would score 0.`
          : `Allowed, but this cuts off the ${u.piece.name}, which would then score 0.`);
        view.marks = newly.flatMap(u => u.cells);
      }
    } else if (g.status === 'closing') {
      const problems = E.wallProblems(P, g, [...selection]);
      view.doors = E.doorOptions(P, g, [...selection]);
      view.notes = problems.map(p => p.message);
      view.marks = problems.flatMap(p => p.cells);
      if (!problems.length) {
        if (!view.doors.length) view.notes = ['No door fits: every square next to the hallway is covered by furniture. Mark more squares or undo.'];
        else if (view.doors.some(d => d.unreachable.length)) view.notes = ['Dashed doors would leave a piece unreachable.'];
      }
    } else {
      view.notes = lost.map(u => u.message);
      view.marks = lost.flatMap(u => u.cells);
    }
    if (armed && armed.note) view.notes = [armed.note];
    if (error) {
      view.notes = [error.error];
      view.marks = error.cells || [];
    }
    return view;
  }

  // ---- drawing ----
  const rect = (c, cls, inset = 0, data = 'pointer-events="none"') => {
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

  function label(cell, text, cls) {
    const [x, y] = xy(cell);
    return `<text class="${cls}" x="${x + 5}" y="${y + 17}">`
      + text.split(' ').map((word, i) => `<tspan x="${x + 5}" dy="${i ? 14 : 0}">${word}</tspan>`).join('') + '</text>';
  }

  function walls(cells) {
    const set = new Set(cells);
    return cells.flatMap(c => Object.keys(E.SIDES)
      .filter(s => !set.has(E.step(B, c, s))).map(s => line(c, s, 'wall'))).join('');
  }

  function drawBoard(view) {
    const g = saved.game;
    const data = c => `data-cell="${c}"`;
    let out = [...B.inside].map(c => rect(c, 'cell', 0, data(c))).join('');
    g.rooms.forEach(r => { out += r.cells.map(c => rect(c, 'room', 0, data(c))).join(''); });
    selection.forEach(c => { out += rect(c, 'selected', 1, data(c)); });
    if (g.frontDoor) out += rect(g.frontDoor.cell, 'reserved', 6);

    const lost = new Set(view.lost.map(u => u.piece));
    g.pieces.forEach(p => {
      const dead = lost.has(p) ? ' dead' : '';
      out += p.clear.map(c => rect(c, 'clear' + dead, 8)).join('');
      out += p.cells.map(c => rect(c, 'piece' + dead, 3)).join('');
    });
    g.pieces.forEach(p => { out += label(p.cells[0], p.name, 'name'); });
    g.rooms.forEach(r => {
      const free = r.cells.find(c => !g.pieces.some(p => p.cells.includes(c)));
      if (free !== undefined) out += label(free, P.rooms[r.room].name, 'room-name');
    });
    if (view.ghost) {
      out += view.ghost.cells.map(c => rect(c, view.ghostClass, 3)).join('');
      out += view.ghost.clear.map(c => rect(c, view.ghostClass, 16)).join('');
    }
    view.marks.forEach(c => { out += rect(c, 'problem', 2); });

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
    view.doors.forEach(d => {
      const cls = d.unreachable.length ? 'edge warn' : 'edge';
      out += line(d.cell, d.side, cls, `data-door="${d.cell}:${d.side}"`);
    });
    const svg = $('board');
    svg.setAttribute('viewBox', `-8 -8 ${B.width * SIZE + 16} ${B.height * SIZE + 16}`);
    svg.innerHTML = out;
  }

  function preview(item) {
    const cells = E.orient(item.shape, turns);
    const w = Math.max(...cells.map(c => c.x)) + 1, h = Math.max(...cells.map(c => c.y)) + 1;
    return `<svg width="${w * 18}" height="${h * 18}" aria-hidden="true">` + cells.map(c =>
      `<rect class="${c.ch === '#' ? 'piece' : 'clear'}" x="${c.x * 18 + 2}" y="${c.y * 18 + 2}" width="14" height="14"/>`).join('') + '</svg>';
  }

  const button = (act, text) => `<button data-act="${act}">${armed && armed.key === act ? 'Tap again to confirm' : text}</button>`;

  function drawPanel(view) {
    const g = saved.game;
    const room = P.rooms[g.room];
    let heading = '', help = '', cards = '', actions = '';
    if (g.status === 'door') {
      heading = 'Place the front door';
      help = 'Choose a place in an outer wall.';
    } else if (g.status === 'furnishing') {
      heading = `${room.name}: card ${g.card + 1} of ${room.cards.length}`;
      help = 'Pick a variant, then a square for its first solid part. On touch screens, tap once to preview and again to place. Dashed squares must stay free and be reachable.';
      cards = [0, 1].map(i => {
        const item = E.variant(P, g, i);
        return `<button data-variant="${i}" aria-pressed="${i === variant}">${preview(item)}<br>${item.name}</button>`;
      }).join('');
      actions = button('turn', 'Turn (R)') + button('skip', 'Skip card');
    } else if (g.status === 'closing') {
      heading = `${room.name}: draw the walls`;
      help = 'Tap or drag to mark the room’s squares, then choose an orange edge for the door. A finished room cannot be changed.';
    } else {
      const r = g.result;
      heading = `Finished: ${r.total} points`;
      help = `${r.squares} furniture squares count, ${r.notReachable} are not reachable, ${r.leftOut} room(s) left out at -3 each.`
        + (r.squares - 3 * r.leftOut < 0 ? ' The total never goes below 0.' : '');
    }
    if (E.canUndo(g)) actions += button('undo', 'Undo');
    if (g.status === 'furnishing' || g.status === 'closing') actions += button('leave', 'Leave room out (-3)');
    if (g.leftOut.length) help += ` Left out: ${g.leftOut.map(i => P.rooms[i].name).join(', ')}.`;

    $('heading').textContent = heading;
    $('help').textContent = help;
    $('cards').innerHTML = cards;
    $('actions').innerHTML = actions;
    $('message').textContent = view.notes.join(' ');

    let record = `Attempt ${saved.attempt}. ` + (saved.best ? `Best: ${saved.best.total} points.` : 'No finished attempt yet.');
    if (saved.best) {
      record += `<br>Share:<textarea readonly rows="2">Squeeze Inn · ${P.day} · ${saved.best.total} points · rooms left out ${saved.best.leftOut} · attempt ${saved.best.attempt}</textarea>`;
    }
    $('record').innerHTML = record;
    $('restart').textContent = armed && armed.key === 'restart' ? 'Tap again to confirm' : 'New attempt';
  }

  function render() {
    const view = feedback();
    drawBoard(view);
    drawPanel(view);
  }

  // ---- input ----
  // Some viewers block pop-up dialogs, so risky actions ask for a second tap.
  function confirmed(key, note) {
    if (armed && armed.key === key) return true;
    error = null;
    armed = { key, note };
    render();
    return false;
  }

  const act = {
    turn: () => { turns = (turns + 1) % 4; clearFeedback(); render(); },
    skip: () => apply(E.skip(P, saved.game)),
    undo: () => apply(E.undo(P, saved.game)),
    leave: () => {
      if (confirmed('leave', 'Leaving this room out removes its pieces and costs 3 points. It cannot be undone.')) {
        apply(E.leaveRoomOut(P, saved.game));
      }
    },
  };

  function chooseDoor(cell, side) {
    const g = saved.game;
    if (g.status === 'door') return apply(E.placeFrontDoor(P, g, cell, side));
    const option = E.doorOptions(P, g, [...selection]).find(d => d.cell === cell && d.side === side);
    if (option && option.unreachable.length
        && !confirmed(`door:${cell}:${side}`, `With this door the ${option.unreachable.join(' and the ')} would score 0. Tap the door again to accept.`)) return;
    apply(E.closeRoom(P, g, [...selection], { cell, side }));
  }

  function paint(cell) {
    if (painting) selection.add(cell); else selection.delete(cell);
    clearFeedback();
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
      chooseDoor(Number(c), side);
    } else if (cell !== undefined) {
      const at = Number(cell);
      if (g.status === 'furnishing') {
        if (e.pointerType === 'touch' && hover !== at) { hover = at; clearFeedback(); return render(); }
        hover = at;
        apply(E.place(P, g, variant, turns, at));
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
      clearFeedback();
      render();
    }
  });
  window.addEventListener('pointerup', () => { painting = null; });
  window.addEventListener('pointercancel', () => { painting = null; });

  $('cards').addEventListener('click', e => {
    const chosen = e.target.closest('[data-variant]');
    if (chosen) { variant = Number(chosen.dataset.variant); clearFeedback(); render(); }
  });
  $('actions').addEventListener('click', e => {
    const chosen = e.target.closest('[data-act]');
    if (chosen) act[chosen.dataset.act]();
  });
  window.addEventListener('keydown', e => {
    if (saved.game.status !== 'furnishing' || e.ctrlKey || e.metaKey) return;
    if (e.key === 'r' || e.key === 'R') act.turn();
  });
  $('restart').addEventListener('click', () => {
    const playing = saved.game.status !== 'finished' && saved.game.status !== 'door';
    if (playing && !confirmed('restart', 'Starting over abandons this attempt.')) return;
    saved.attempt += 1;
    saved.game = E.newGame();
    hover = null;
    clearFeedback();
    resetSelection();
    save();
    render();
  });

  resetSelection();
  render();
}());
