// Puts the screen together: renders, applies actions to the game and wires input.
(function () {
  'use strict';
  const UI = window.UI;
  const E = window.Engine;
  const { levels, list } = window.CHALLENGES;
  const S = UI.S;
  const $ = UI.$;
  const board = $('board');
  let gestures = null;

  const dropPreview = () => {
    S.spot = null; S.hover = null; S.turnedAt = null;
    if (gestures) gestures.endDrag();
  };

  function apply(result) {
    if (result.error) { S.error = result; S.armed = null; return render(); }
    S.saved.game = result.state;
    S.variant = 0; S.turns = [0, 0];
    dropPreview();
    UI.clearFeedback();
    UI.resetSelection();
    if (S.saved.game.status === 'finished') {
      S.saved.best = Math.max(S.saved.best ?? 0, S.saved.game.result.total);
    }
    UI.save();
    render();
  }

  function render() {
    const { P } = S;
    $('list').hidden = P !== null;
    $('play').hidden = P === null;
    $('back').hidden = P === null;
    if (!P) {
      $('title').textContent = 'Challenges';
      return UI.drawList();
    }
    const level = levels[P.level - 1];
    $('intro').hidden = !S.intro;
    $('game').hidden = S.intro;
    if (S.intro) {
      $('title').textContent = `Level ${P.level}: ${P.title}`;
      $('intro-title').textContent = level.title;
      $('intro-text').textContent = level.text;
      $('intro-example').innerHTML = UI.exampleSvg(level.example);
      return;
    }
    const view = UI.feedback();
    UI.drawBoard(view);
    UI.drawPanel(view);
  }

  // ---- moving between challenges ----
  const fresh = challenge => ({ game: E.newGame(challenge), attempt: 1, best: null });

  function forget() {
    $('report-text').hidden = true;
    $('report').textContent = 'Copy game report';
    S.variant = 0; S.turns = [0, 0];
    if (gestures) gestures.stopPainting();
    dropPreview();
    UI.clearFeedback();
  }

  // Opens a challenge where it was left. null shows the list.
  function open(id) {
    S.P = list.find(c => c.id === id) || null;
    S.store.current = S.P && S.P.id;
    forget();
    if (S.P) {
      S.B = E.board(S.P);
      S.saved = S.store.records[S.P.id] || (S.store.records[S.P.id] = fresh(S.P));
      S.intro = !S.store.seen.includes(S.P.level);
      UI.resetSelection();
    }
    UI.save();
    render();
  }

  // ---- actions ----
  // Some viewers block pop-up dialogs, so risky actions ask for a second tap.
  function confirmed(key, note) {
    if (S.armed && S.armed.key === key) return true;
    S.error = null;
    S.armed = { key, note };
    render();
    return false;
  }

  function turn() {
    S.turns[S.variant] = (S.turns[S.variant] + 1) % 4;
    UI.clearFeedback();
    render();
  }

  const act = {
    next: () => open(list[list.indexOf(S.P) + 1].id),
    place: () => { if (S.spot) apply(E.place(S.P, S.saved.game, S.variant, S.turns[S.variant], UI.preview().anchor)); },
    turn,
    skip: () => apply(E.skip(S.P, S.saved.game)),
    finish: () => apply(E.finish(S.P, S.saved.game)),
    undo: () => apply(E.undo(S.P, S.saved.game)),
    leave: () => {
      if (confirmed('leave', 'Leaving this room out removes its pieces and costs 3 points. It cannot be undone.')) {
        apply(E.leaveRoomOut(S.P, S.saved.game));
      }
    },
  };

  function chooseDoor(cell, side) {
    const { P } = S;
    const g = S.saved.game;
    if (g.status === 'door') return apply(E.placeFrontDoor(P, g, cell, side));
    const option = E.doorOptions(P, g, [...S.selection]).find(d => d.cell === cell && d.side === side);
    if (option && option.unreachable.length
        && !confirmed(`door:${cell}:${side}`, `With this door the ${option.unreachable.join(' and the ')} would score 0. Tap the door again to accept.`)) return;
    apply(E.closeRoom(P, g, [...S.selection], { cell, side }));
  }

  // ---- input: the gesture machine says what happened, this says what it means ----
  // A pointer position in squares, not rounded.
  function onBoard(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(board.getScreenCTM().inverse());
    return { x: p.x / UI.SIZE, y: p.y / UI.SIZE };
  }

  gestures = UI.Gestures.attach({
    board,
    cards: $('cards'),
    mode: () => S.saved.game.status,
    hooks: {
      door: chooseDoor,
      isSelected: cell => S.selection.has(cell),
      isPreview: UI.onPreview,
      paint(cell, add) {
        if (add) S.selection.add(cell); else S.selection.delete(cell);
        UI.clearFeedback();
        render();
      },
      holdPlace() { if (!UI.preview().problems.length) act.place(); },
      pickCard(index) { S.variant = index; },
      // Under a finger the piece floats above it, so it can be seen.
      drag(e) {
        const p = onBoard(e);
        if (e.pointerType === 'touch') p.y -= UI.shape().h / 2 + 1;
        // Carried off the floor plan, the preview goes away.
        S.spot = p.x >= 0 && p.y >= 0 && p.x <= S.B.width && p.y <= S.B.height ? p : null;
        S.hover = null; S.turnedAt = null;
        UI.clearFeedback();
        render();
      },
      // A tap on the preview turns it; so does another tap on the same square,
      // even where the turned piece no longer covers it.
      tap(cell) {
        if (UI.onPreview(cell)) {
          S.turnedAt = cell;
          return turn();
        }
        S.spot = UI.spotFor(cell);
        S.turnedAt = null;
        UI.clearFeedback();
        render();
      },
      hover(at, type) {
        if (S.saved && S.saved.game.status === 'furnishing' && !S.spot && at !== S.hover && type === 'mouse') {
          S.hover = at;
          UI.clearFeedback();
          render();
        }
      },
    },
  });

  board.addEventListener('contextmenu', e => {
    if (S.saved.game.status !== 'furnishing') return;
    e.preventDefault();
    if (gestures.pointerType() === 'mouse') turn();
  });
  $('cards').addEventListener('click', e => {
    const chosen = e.target.closest('[data-variant]');
    if (!chosen || (gestures.wasDragged() && e.detail)) return;
    const index = Number(chosen.dataset.variant);
    if (index === S.variant) return turn();
    S.variant = index;
    UI.clearFeedback();
    render();
  });
  $('actions').addEventListener('click', e => {
    const chosen = e.target.closest('[data-act]');
    if (chosen) act[chosen.dataset.act]();
  });
  window.addEventListener('keydown', e => {
    if (!S.P || S.intro || S.saved.game.status !== 'furnishing' || e.ctrlKey || e.metaKey) return;
    if (e.key === 'r' || e.key === 'R') act.turn();
    if (e.key === 'Enter' && !e.target.closest('button')) act.place();
  });
  $('levels').addEventListener('click', e => {
    const chosen = e.target.closest('[data-challenge]');
    if (chosen) open(chosen.dataset.challenge);
  });
  $('back').addEventListener('click', () => open(null));
  $('how').addEventListener('click', () => { S.intro = true; UI.clearFeedback(); render(); });
  $('got-it').addEventListener('click', () => {
    if (!S.store.seen.includes(S.P.level)) S.store.seen.push(S.P.level);
    S.intro = false;
    UI.save();
    render();
  });
  $('report').addEventListener('click', () => {
    const text = 'Squeeze Inn game report\n' + JSON.stringify({
      challenge: S.P.id, attempt: S.saved.attempt, width: window.innerWidth,
      message: $('message').textContent, marked: [...S.selection], game: S.saved.game,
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
    const g = S.saved.game;
    const playing = g.status !== 'finished' && g.status !== 'door' && (S.P.walls || g.card > 0);
    if (playing && !confirmed('restart', 'Starting over abandons this attempt.')) return;
    S.saved.attempt += 1;
    S.saved.game = E.newGame(S.P);
    forget();
    UI.resetSelection();
    UI.save();
    render();
  });

  open(S.store.current);
}());
