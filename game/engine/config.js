// The numbers the spec calls `config` (see ../../squeeze-inn.allium). One place in
// the code; game/test/config.test.js checks it against the spec. No DOM.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined';
  const api = {
    CONFIG: Object.freeze({
      minimumRoomSquares: 4,
      pointsPerSquare: 1,
      leftOutRoomPenalty: 3,
      spareSquaresPerRoom: 3,
    }),
  };
  /* node:coverage ignore next 2 */
  if (node) module.exports = api;
  else root.Engine = Object.assign(root.Engine || {}, api);
})(this);
