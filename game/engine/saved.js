// Saved data from the browser: keep what is valid, drop the rest. No DOM.
// Anything that cannot be trusted becomes a fresh start for that challenge, never an error.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined';
  /* node:coverage ignore next */
  // Stryker disable next-line StringLiteral: require('./x.js') and require('./x') load the same module
  const need = n => (node ? require('./' + n + '.js') : root.Engine);
  const { newGame } = need('state');
  const { orient } = need('geometry');

  const STATUSES = ['door', 'furnishing', 'review', 'closing', 'finished'];
  const isList = v => Array.isArray(v);
  const isObject = v => v !== null && typeof v === 'object' && !isList(v);

  const cells = list => isList(list) && list.every(Number.isInteger);
  // How a piece was placed: its card shape and quarter turns, which must give back its squares.
  // Pieces saved before this was recorded have neither, and are drawn as they stand.
  function validShape(p) {
    if (p.shape === undefined && p.turns === undefined) return true;
    if (!isList(p.shape) || !p.shape.length || !p.shape.every(row => typeof row === 'string' && /^[#o.]+$/.test(row))) return false;
    if (![0, 1, 2, 3].includes(p.turns)) return false;
    const squares = orient(p.shape, p.turns);
    return squares.filter(c => c.ch === '#').length === p.cells.length && squares.filter(c => c.ch === 'o').length === p.clear.length;
  }
  const validPiece = p => isObject(p) && cells(p.cells) && cells(p.clear) && typeof p.name === 'string' && validShape(p);
  const validRoom = r => isObject(r) && cells(r.cells) && isObject(r.door);

  const index = (v, below) => Number.isInteger(v) && v >= 0 && v < below;

  // Where the game is: status, room and card, and what that status needs.
  function validProgress(game, challenge) {
    if (!STATUSES.includes(game.status)) return false;
    if (!index(game.room, challenge.rooms.length) || !index(game.card, Infinity)) return false;
    if (game.status !== 'door' && !isObject(game.frontDoor)) return false;
    return game.status !== 'finished' || isObject(game.result);
  }

  // The shape a game must have for the screen to draw it without surprises.
  function validGame(game, challenge) {
    if (!isObject(game) || !validProgress(game, challenge)) return false;
    if (!isList(game.pieces) || !isList(game.rooms) || !isList(game.leftOut)) return false;
    return game.pieces.every(validPiece) && game.rooms.every(validRoom);
  }

  function validRecord(record, challenge) {
    return isObject(record) && validGame(record.game, challenge)
      && Number.isInteger(record.attempt) && record.attempt >= 1
      && (record.best === null || Number.isFinite(record.best));
  }

  // raw: whatever was parsed from storage (or anything at all). challenges: the list.
  // Returns { store, dropped } where dropped names the challenges that started over.
  function restore(raw, challenges) {
    const store = { current: null, seen: [], records: {} };
    const dropped = [];
    if (!isObject(raw)) return { store, dropped };
    const known = new Map(challenges.map(c => [c.id, c]));
    if (known.has(raw.current)) store.current = raw.current;
    if (isList(raw.seen)) store.seen = raw.seen.filter(Number.isInteger);
    const records = isObject(raw.records) ? raw.records : {};
    for (const [id, record] of Object.entries(records)) {
      if (!known.has(id)) continue;
      if (validRecord(record, known.get(id))) store.records[id] = record;
      else dropped.push(id);
    }
    return { store, dropped };
  }

  const fresh = challenge => ({ game: newGame(challenge), attempt: 1, best: null });

  const api = { restore, validGame, fresh };
  /* node:coverage ignore next 2 */
  if (node) module.exports = api;
  else root.Engine = Object.assign(root.Engine || {}, api);
})(this);
