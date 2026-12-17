(function () {
  'use strict';
  const E = window.Engine;
  const { levels, list } = window.CHALLENGES;
  const SIZE = 48;
  const KEY = 'squeeze-inn:v3';
  const $ = id => document.getElementById(id);

  // Everything worth keeping: the open challenge, introductions already seen,
  // and per challenge the game in progress, attempt number and best score.
  let store = { current: null, seen: [], records: {} };
  try { store = JSON.parse(localStorage.getItem(KEY)) || store; } catch (e) { /* start fresh */ }

  // The open challenge (P), its board (B) and its record (saved).
  let P = null, B = null, saved = null;
  const xy = c => [(c % B.width) * SIZE, Math.floor(c / B.width) * SIZE];
  let intro = false;

  // Screen state. Everything about the game itself is in saved.game.
  // A preview stands where it was dropped (spot: the centre of the piece, in
  // squares, so turning does not make it wander) until Place fixes it. A mouse
  // also previews under the pointer (hover) while nothing has been dropped.
  let variant = 0, turns = [0, 0], spot = null, hover = null, turnedAt = null;
  let drag = null, dragged = false, pointer = 'mouse', painting = null, armed = null;
  let selection = new Set();
  let error = null;                       // { error, cells } from a refused action

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* play on without saving */ } };
  const clearFeedback = () => { error = null; armed = null; };
  const endDrag = () => {
    if (drag) clearTimeout(drag.hold);
    drag = null;
    $('board').classList.remove('holding');
  };
  const dropPreview = () => { spot = null; hover = null; turnedAt = null; endDrag(); };

  // ---- the preview ----
  // The current piece as turned, with the size and the square the engine aims by.
  function shape() {
    const cells = E.orient(E.variant(P, saved.game, variant).shape, turns[variant]);
    return {
      w: Math.max(...cells.map(c => c.x)) + 1, h: Math.max(...cells.map(c => c.y)) + 1,
      handle: cells.find(c => c.ch === '#'),
    };
  }

  // The spot that puts the first solid part on this square.
  function spotFor(cell) {
    const { w, h, handle } = shape();
    return { x: cell % B.width - handle.x + w / 2, y: Math.floor(cell / B.width) - handle.y + h / 2 };
  }

  // Where the engine should try the piece standing at a spot, kept on the board.
  function anchorAt(at) {
    const { w, h, handle } = shape();
    const within = (value, room) => Math.max(0, Math.min(Math.round(value), room));
    return (within(at.y - h / 2, B.height - h) + handle.y) * B.width + within(at.x - w / 2, B.width - w) + handle.x;
  }

  function preview() {
    if (saved.game.status !== 'furnishing') return null;
    const at = spot || (hover === null ? null : spotFor(hover));
    if (!at) return null;
    const anchor = anchorAt(at);
    return { anchor, ...E.pieceAt(P, saved.game, variant, turns[variant], anchor) };
  }

  function resetSelection() {
    const g = saved.game;
    selection = new Set(g.status === 'closing'
      ? g.pieces.filter(p => p.room === g.room).flatMap(p => [...p.cells, ...p.clear]) : []);
  }

  function apply(result) {
    if (result.error) { error = result; armed = null; return render(); }
    saved.game = result.state;
    variant = 0; turns = [0, 0];
    dropPreview();
    clearFeedback();
    resetSelection();
    if (saved.game.status === 'finished') {
      saved.best = Math.max(saved.best ?? 0, saved.game.result.total);
    }
    save();
    render();
  }

  // ---- what there is to explain right now ----
  function feedback() {
    const g = saved.game;
    const lost = g.frontDoor ? E.unreachable(P, g) : [];
    const view = { lost, ghost: null, ghostClass: '', doors: [], notes: [], marks: [] };
    const shown = preview();
    if (shown) {
      const { piece, problems } = shown;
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

  function outline(cells, cls) {
    const set = new Set(cells);
    return cells.flatMap(c => Object.keys(E.SIDES)
      .filter(s => !set.has(E.step(B, c, s))).map(s => line(c, s, cls))).join('');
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
      out += p.cells.map(c => rect(c, 'piece' + dead, 0)).join('');
      out += outline(p.cells, 'piece-edge');
    });
    g.pieces.forEach(p => { out += label(p.cells[0], p.name, 'name'); });
    if (P.walls) g.rooms.forEach(r => {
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
    if (P.walls) g.rooms.forEach(r => { out += outline(r.cells, 'wall') + line(r.door.cell, r.door.side, 'door'); });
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
    // Small flats keep the square size of an 8 wide one.
    const width = Math.max(B.width, 8) * SIZE;
    svg.setAttribute('viewBox', `${-(width - B.width * SIZE) / 2 - 8} -8 ${width + 16} ${B.height * SIZE + 16}`);
    svg.innerHTML = out;
  }

  function thumbnail(item, turned) {
    const cells = E.orient(item.shape, turned);
    const w = Math.max(...cells.map(c => c.x)) + 1, h = Math.max(...cells.map(c => c.y)) + 1;
    return `<svg width="${w * 18}" height="${h * 18}" aria-hidden="true">` + cells.map(c =>
      `<rect class="${c.ch === '#' ? 'piece' : 'clear'}" x="${c.x * 18 + 2}" y="${c.y * 18 + 2}" width="14" height="14"/>`).join('') + '</svg>';
  }

  // How many cards are still to come, never which pieces they hold.
  function toCome(g) {
    const r = E.remaining(P, g);
    const pieces = n => `${n} piece${n === 1 ? '' : 's'}`;
    const later = r.later ? `${pieces(r.later)} in later rooms` : '';
    if (g.status === 'finished') return '';
    if (g.status === 'furnishing') {
      if (!r.here && !r.later) return 'This is the last card.';
      return `After this card: ${[r.here ? `${pieces(r.here)} here` : 'none here', later].filter(Boolean).join(', ')}.`;
    }
    if (g.status === 'door') return `Still to come: ${[`${pieces(r.here)} in the first room`, later].filter(Boolean).join(', ')}.`;
    return r.later ? `Still to come: ${later}.` : 'No cards left.';
  }

  const button = (act, text, extra = '') =>
    `<button data-act="${act}" ${extra}>${armed && armed.key === act ? 'Tap again to confirm' : text}</button>`;

  function drawPanel(view) {
    const g = saved.game;
    const room = P.rooms[g.room];
    let heading = '', help = '', cards = '', actions = '';
    if (g.status === 'door') {
      heading = 'Place the front door';
      help = 'Choose a place in an outer wall.';
    } else if (g.status === 'furnishing') {
      heading = `${room.name}: card ${g.card + 1} of ${room.cards.length}`;
      help = 'Drag a piece onto the floor plan, or tap a square. Tap the preview to turn it. Hold it, or press Place, to place it. Dashed squares must stay free and be reachable.';
      cards = [0, 1].map(i => {
        const item = E.variant(P, g, i);
        return `<button data-variant="${i}" aria-pressed="${i === variant}">${thumbnail(item, turns[i])}<br>${item.name}</button>`;
      }).join('');
      const shown = spot && preview();
      actions = button('place', 'Place', shown && !shown.problems.length ? '' : 'disabled')
        + button('turn', 'Turn (R)') + button('skip', 'Skip card');
    } else if (g.status === 'review') {
      heading = `${room.name}: all cards used`;
      help = `Finish now for ${E.finish(P, g).state.result.total} points, or undo to try the last cards again.`;
      actions = button('finish', 'Finish', 'class="primary"');
    } else if (g.status === 'closing') {
      heading = `${room.name}: draw the walls`;
      help = 'Tap or drag to mark the room’s squares, then choose an orange edge for the door. A finished room cannot be changed.';
    } else {
      const r = g.result;
      const verdict = r.total >= P.master ? 'Mastered' : r.total >= P.complete ? 'Completed' : 'Not completed yet';
      heading = `${verdict}: ${r.total} points`;
      help = `${r.squares} furniture squares count, ${r.notReachable} are not reachable, ${r.leftOut} room(s) left out at -3 each.`
        + (r.squares - 3 * r.leftOut < 0 ? ' The total never goes below 0.' : '');
      const after = list[list.indexOf(P) + 1];
      if (after) actions = button('next', `Next: ${after.title}`);
    }
    if (E.canUndo(g)) actions += button('undo', 'Undo');
    if (P.walls && (g.status === 'furnishing' || g.status === 'closing')) actions += button('leave', 'Leave room out (-3)');
    if (g.leftOut.length) help += ` Left out: ${g.leftOut.map(i => P.rooms[i].name).join(', ')}.`;

    $('heading').textContent = heading;
    $('remaining').textContent = toCome(g);
    $('help').textContent = help;
    $('cards').innerHTML = cards;
    $('actions').innerHTML = actions;
    $('message').textContent = view.notes.join(' ');

    $('title').textContent = `Level ${P.level}: ${P.title}`;
    $('record').textContent = `Complete at ${P.complete}, master at ${P.master}. Attempt ${saved.attempt}. `
      + (saved.best === null ? 'No finished attempt yet.' : `Best: ${saved.best}.`);
    $('restart').textContent = armed && armed.key === 'restart' ? 'Tap again to confirm' : 'New attempt';
  }

  const exampleSvg = rows => {
    const cells = E.orient(rows, 0);
    const w = Math.max(...cells.map(c => c.x)) + 1, h = Math.max(...cells.map(c => c.y)) + 1;
    return `<svg width="${w * 28}" height="${h * 28}" aria-hidden="true">` + cells.map(c =>
      `<rect class="${c.ch === '#' ? 'piece' : 'clear'}" x="${c.x * 28 + 3}" y="${c.y * 28 + 3}" width="22" height="22"/>`).join('') + '</svg>';
  };

  function drawList() {
    $('levels').innerHTML = levels.map((level, i) => `<section><strong>Level ${i + 1}: ${level.title}</strong><div class="row">`
      + list.filter(c => c.level === i + 1).map(c => {
        const r = store.records[c.id];
        const best = r && r.best !== null ? r.best : null;
        const mark = best === null ? '' : best >= c.master ? '★ Mastered' : best >= c.complete ? '✓ Completed' : 'Not completed';
        const open = r && !['door', 'finished'].includes(r.game.status) && (c.walls || r.game.card > 0);
        return `<button class="challenge" data-challenge="${c.id}">${c.title}<br><small>`
          + (best === null ? `Target ${c.complete}` : `${mark} · best ${best}`)
          + (open ? ' · in progress' : '') + '</small></button>';
      }).join('') + '</div></section>').join('');
  }

  function render() {
    $('list').hidden = P !== null;
    $('play').hidden = P === null;
    $('back').hidden = P === null;
    if (!P) {
      $('title').textContent = 'Challenges';
      return drawList();
    }
    const level = levels[P.level - 1];
    $('intro').hidden = !intro;
    $('game').hidden = intro;
    if (intro) {
      $('title').textContent = `Level ${P.level}: ${P.title}`;
      $('intro-title').textContent = level.title;
      $('intro-text').textContent = level.text;
      $('intro-example').innerHTML = exampleSvg(level.example);
      return;
    }
    const view = feedback();
    drawBoard(view);
    drawPanel(view);
  }

  // ---- moving between challenges ----
  const fresh = challenge => ({ game: E.newGame(challenge), attempt: 1, best: null });

  function forget() {
    $('report-text').hidden = true;
    $('report').textContent = 'Copy game report';
    variant = 0; turns = [0, 0]; painting = null;
    dropPreview();
    clearFeedback();
  }

  // Opens a challenge where it was left. null shows the list.
  function open(id) {
    P = list.find(c => c.id === id) || null;
    store.current = P && P.id;
    forget();
    if (P) {
      B = E.board(P);
      saved = store.records[P.id] || (store.records[P.id] = fresh(P));
      intro = !store.seen.includes(P.level);
      resetSelection();
    }
    save();
    render();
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

  function turn() {
    turns[variant] = (turns[variant] + 1) % 4;
    clearFeedback();
    render();
  }

  const act = {
    next: () => open(list[list.indexOf(P) + 1].id),
    place: () => { if (spot) apply(E.place(P, saved.game, variant, turns[variant], preview().anchor)); },
    turn,
    skip: () => apply(E.skip(P, saved.game)),
    finish: () => apply(E.finish(P, saved.game)),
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

  // A pointer position in squares, not rounded.
  function onBoard(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
    return { x: p.x / SIZE, y: p.y / SIZE };
  }

  function startDrag(e, from) {
    dragged = false;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, ...from };
  }

  // Under a finger the piece floats above it, so it can be seen.
  function dragTo(e) {
    const p = onBoard(e);
    if (e.pointerType === 'touch') p.y -= shape().h / 2 + 1;
    // Carried off the floor plan, the preview goes away.
    spot = p.x >= 0 && p.y >= 0 && p.x <= B.width && p.y <= B.height ? p : null;
    hover = null; turnedAt = null;
    clearFeedback();
    render();
  }

  // Whether a square belongs to the dropped preview, counting the square that
  // was last tapped to turn it.
  function onPreview(cell) {
    const shown = spot && preview();
    return !!shown && (cell === turnedAt || [...shown.piece.cells, ...shown.piece.clear].includes(cell));
  }

  const HOLD = 500;   // milliseconds

  board.addEventListener('pointerdown', e => {
    pointer = e.pointerType;
    if (e.button !== 0) return;
    const g = saved.game;
    const { door, cell } = e.target.dataset;
    const at = cell === undefined ? null : Number(cell);
    if (door !== undefined) {
      const [c, side] = door.split(':');
      chooseDoor(Number(c), side);
    } else if (g.status === 'furnishing') {
      // The whole floor plan is grabbed, so a drag may start beside the piece.
      board.setPointerCapture(e.pointerId);
      startDrag(e, { cell: at });
      if (at !== null && onPreview(at)) {
        board.classList.add('holding');
        drag.hold = setTimeout(() => {
          endDrag();
          if (!preview().problems.length) act.place();
        }, HOLD);
      }
    } else if (g.status === 'closing' && at !== null) {
      painting = !selection.has(at);
      paint(at);
    }
  });
  $('cards').addEventListener('pointerdown', e => {
    const card = e.target.closest('[data-variant]');
    if (card && e.button === 0) startDrag(e, { card: Number(card.dataset.variant) });
  });
  window.addEventListener('pointermove', e => {
    if (drag && e.pointerId === drag.id) {
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      if (!drag.moved) {
        drag.moved = dragged = true;
        clearTimeout(drag.hold);
        board.classList.remove('holding');
        if (drag.card !== undefined) { variant = drag.card; board.setPointerCapture(e.pointerId); }
      }
      return dragTo(e);
    }
    const at = cellUnder(e);
    if (painting !== null) {
      if (at !== null && selection.has(at) !== painting) paint(at);
    } else if (saved && saved.game.status === 'furnishing' && !spot && at !== hover && e.pointerType === 'mouse') {
      hover = at;
      clearFeedback();
      render();
    }
  });
  window.addEventListener('pointerup', e => {
    painting = null;
    if (!drag || e.pointerId !== drag.id) return;
    const { moved, card, cell } = drag;
    endDrag();
    // Cards are chosen by their click event, which also works from the keyboard.
    if (moved || card !== undefined || cell === null) return;
    // A tap on the preview turns it; so does another tap on the same square,
    // even where the turned piece no longer covers it.
    if (onPreview(cell)) {
      turnedAt = cell;
      return turn();
    }
    spot = spotFor(cell);
    turnedAt = null;
    clearFeedback();
    render();
  });
  window.addEventListener('pointercancel', () => { painting = null; endDrag(); });
  board.addEventListener('contextmenu', e => {
    if (saved.game.status !== 'furnishing') return;
    e.preventDefault();
    if (pointer === 'mouse') turn();
  });

  $('cards').addEventListener('click', e => {
    const chosen = e.target.closest('[data-variant]');
    if (!chosen || (dragged && e.detail)) return;
    const index = Number(chosen.dataset.variant);
    if (index === variant) return turn();
    variant = index;
    clearFeedback();
    render();
  });
  $('actions').addEventListener('click', e => {
    const chosen = e.target.closest('[data-act]');
    if (chosen) act[chosen.dataset.act]();
  });
  window.addEventListener('keydown', e => {
    if (!P || intro || saved.game.status !== 'furnishing' || e.ctrlKey || e.metaKey) return;
    if (e.key === 'r' || e.key === 'R') act.turn();
    if (e.key === 'Enter' && !e.target.closest('button')) act.place();
  });
  $('levels').addEventListener('click', e => {
    const chosen = e.target.closest('[data-challenge]');
    if (chosen) open(chosen.dataset.challenge);
  });
  $('back').addEventListener('click', () => open(null));
  $('how').addEventListener('click', () => { intro = true; clearFeedback(); render(); });
  $('got-it').addEventListener('click', () => {
    if (!store.seen.includes(P.level)) store.seen.push(P.level);
    intro = false;
    save();
    render();
  });
  $('report').addEventListener('click', () => {
    const text = 'Squeeze Inn game report\n' + JSON.stringify({
      challenge: P.id, attempt: saved.attempt, width: window.innerWidth,
      message: $('message').textContent, marked: [...selection], game: saved.game,
    });
    const box = $('report-text');
    box.value = text;
    box.hidden = false;
    const copied = ok => { $('report').textContent = ok ? 'Copied' : 'Select the text below and copy it'; };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => copied(true), () => copied(false));
    else copied(false);
    box.select();
  });
  $('restart').addEventListener('click', () => {
    const g = saved.game;
    const playing = g.status !== 'finished' && g.status !== 'door' && (P.walls || g.card > 0);
    if (playing && !confirmed('restart', 'Starting over abandons this attempt.')) return;
    saved.attempt += 1;
    saved.game = E.newGame(P);
    forget();
    resetSelection();
    save();
    render();
  });

  open(store.current);
}());
