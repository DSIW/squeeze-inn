// Screen state and the preview. Everything about the game itself is in S.saved.game.
// A preview stands where it was dropped (spot: the centre of the piece, in
// squares, so turning does not make it wander) until Place fixes it. A mouse
// also previews under the pointer (hover) while nothing has been dropped.
(function () {
  'use strict';
  const UI = window.UI = window.UI || {};
  const E = window.Engine;
  const KEY = 'squeeze-inn:v3';

  // Everything worth keeping: the open challenge, introductions already seen,
  // and per challenge the game in progress, attempt number and best score.
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch { /* start fresh */ }
  const store = E.restore(raw, window.CHALLENGES.list).store;

  const S = {
    store,
    P: null, B: null, saved: null,        // the open challenge, its board, its record
    intro: false,
    variant: 0, turns: [0, 0],            // the chosen card, and a turn count per card
    spot: null, hover: null, turnedAt: null,
    armed: null,                          // a risky action waiting for a second tap
    error: null,                          // { error, cells } from a refused action
    selection: new Set(),                 // squares marked for the room's walls
  };
  UI.S = S;
  UI.SIZE = 48;
  UI.$ = id => document.getElementById(id);
  UI.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S.store)); } catch { /* play on without saving */ } };
  UI.clearFeedback = () => { S.error = null; S.armed = null; };

  // The current piece as turned, with the size and the square the engine aims by.
  function shape() {
    const cells = E.orient(E.variant(S.P, S.saved.game, S.variant).shape, S.turns[S.variant]);
    return {
      w: Math.max(...cells.map(c => c.x)) + 1, h: Math.max(...cells.map(c => c.y)) + 1,
      handle: cells.find(c => c.ch === '#'),
    };
  }

  // The spot that puts the first solid part on this square.
  function spotFor(cell) {
    const { w, h, handle } = shape();
    return { x: cell % S.B.width - handle.x + w / 2, y: Math.floor(cell / S.B.width) - handle.y + h / 2 };
  }

  // Where the engine should try the piece standing at a spot, kept on the board.
  function anchorAt(at) {
    const { w, h, handle } = shape();
    const within = (value, room) => Math.max(0, Math.min(Math.round(value), room));
    return (within(at.y - h / 2, S.B.height - h) + handle.y) * S.B.width + within(at.x - w / 2, S.B.width - w) + handle.x;
  }

  function preview() {
    if (S.saved.game.status !== 'furnishing') return null;
    const at = S.spot || (S.hover === null ? null : spotFor(S.hover));
    if (!at) return null;
    const anchor = anchorAt(at);
    return { anchor, ...E.pieceAt(S.P, S.saved.game, S.variant, S.turns[S.variant], anchor) };
  }

  // Whether a square belongs to the dropped preview, counting the square that
  // was last tapped to turn it.
  function onPreview(cell) {
    const shown = S.spot && preview();
    return !!shown && (cell === S.turnedAt || [...shown.piece.cells, ...shown.piece.clear].includes(cell));
  }

  function resetSelection() {
    const g = S.saved.game;
    S.selection = new Set(g.status === 'closing'
      ? g.pieces.filter(p => p.room === g.room).flatMap(p => [...p.cells, ...p.clear]) : []);
  }

  Object.assign(UI, { shape, spotFor, anchorAt, preview, onPreview, resetSelection });
})();
