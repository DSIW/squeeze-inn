// Our own furniture symbols in plan view (seen from above), one small drawing per kind.
// Each draws a landscape rectangle of W x H pixels; footprint.js turns and fits it.
(function () {
  'use strict';
  const UI = window.UI;
  const S = UI.SIZE;

  const R = (x, y, w, h, r, c) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const C = (x, y, r, c) => `<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;
  const E = (x, y, rx, ry, c) => `<ellipse class="${c}" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`;
  const L = (x1, y1, x2, y2) => `<line class="f" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
  const side = (W, H) => Math.min(W, H) / 2;

  function sofa(W, H, n) {
    const arm = Math.min(13, H * 0.24), back = H * 0.3;
    const cushions = n || Math.max(1, Math.round((W - 6 - 2 * arm) / S));
    return R(3, 3, W - 6, H - 6, 8, 'o') + R(3 + arm, 3 + back, W - 6 - 2 * arm, H - 10 - back, 4, 'f')
      + L(3 + arm, 3, 3 + arm, H - 3) + L(W - 3 - arm, 3, W - 3 - arm, H - 3)
      + many(cushions - 1, i => L(3 + arm + (W - 6 - 2 * arm) * (i + 1) / cushions, 3 + back, 3 + arm + (W - 6 - 2 * arm) * (i + 1) / cushions, H - 7));
  }

  function bed(W, H) {
    const n = H > 70 ? 2 : 1, ph = (H - 14 - (n - 1) * 5) / n, pw = Math.min(26, W * 0.2), bx = 14 + pw;
    return R(3, 3, W - 6, H - 6, 5, 'o') + many(n, i => R(8, 7 + i * (ph + 5), pw, ph, 5, 'w'))
      + R(bx, 7, W - 3 - bx - 4, H - 14, 3, 'f') + L(bx + (W - bx) * 0.28, 7, bx + (W - bx) * 0.28, H - 7);
  }

  function plant(W, H) {
    const r = side(W, H) - 4;
    return many(8, k => `<path class="g" transform="translate(${W / 2} ${H / 2}) rotate(${k * 45})" d="M0 0Q${r * 0.42} ${-r * 0.5} 0 ${-r}Q${-r * 0.42} ${-r * 0.5} 0 0z"/>`) + C(W / 2, H / 2, r * 0.22, 'k');
  }

  function kitchen(W, H) {
    const n = Math.max(1, Math.round(W / S)), hob = (cx) => [[-8, -8], [8, -8], [-8, 8], [8, 8]].map(([a, b]) => C(cx + a, H / 2 + b, 5, 'f')).join('');
    return R(3, 3, W - 6, H - 6, 3, 'o') + many(n, i => {
      const cx = (i + 0.5) * W / n;
      return i % 2 ? R(cx - 15, H / 2 - 11, 30, 22, 7, 'w') + C(cx, H / 2, 3, 'f') : hob(cx);
    });
  }

  const round = (W, H, ring) => C(W / 2, H / 2, side(W, H) - 5, 'o') + C(W / 2, H / 2, side(W, H) - ring, 'f');

  const DRAW = {
    bed, sofa, plant, kitchen,
    chair: (W, H) => sofa(W, H, 1),
    table: (W, H) => (W <= 60 && H <= 60 ? round(W, H, 12) : R(5, 5, W - 10, H - 10, 7, 'o') + R(11, 11, W - 22, H - 22, 4, 'f')),
    desk: (W, H) => R(4, 5, W - 8, H - 10, 3, 'o') + R(W / 2 - 11, 10, 22, 4, 1, 'f') + R(W / 2 - 12, H * 0.5, 24, 8, 1.5, 'f') + R(W - 24, 10, 14, 10, 1.5, 'f'),
    shelf: (W, H) => R(3, 3, W - 6, H - 6, 3, 'o') + many(Math.floor((W - 18) / 7) + 1, i => L(9 + i * 7, 8, 9 + i * 7, H - 8)),
    wardrobe: (W, H) => R(3, 3, W - 6, H - 6, 3, 'o') + R(8, 8, W - 16, H - 16, 2, 'f') + L(8, 8, W - 8, H - 8) + L(W - 8, 8, 8, H - 8),
    fridge: (W, H) => R(4, 4, W - 8, H - 8, 5, 'o') + L(4, H * 0.58, W - 4, H * 0.58) + R(10, H * 0.58 + 4, 4, 10, 2, 'f') + R(10, H * 0.58 - 14, 4, 10, 2, 'f'),
    bath: (W, H) => R(3, 3, W - 6, H - 6, 10, 'o') + R(9, 9, W - 18, H - 18, 15, 'w') + C(W - 20, H / 2, 3, 'f') + C(14, H / 2, 2, 'k'),
    basin: (W, H) => R(3, 3, W - 6, H - 6, 5, 'o') + E(W / 2, H / 2 + 2, W * 0.28, H * 0.26, 'w') + C(W / 2, 11, 3, 'k'),
    toilet: (W, H) => R(3, 8, W * 0.3, H - 16, 3, 'o') + E(W * 0.65 + 1, H / 2, W * 0.31, H * 0.34, 'o') + E(W * 0.65 + 1, H / 2, W * 0.2, H * 0.22, 'w'),
    shower: (W, H) => R(3, 3, W - 6, H - 6, 4, 'o') + L(3, 3, W - 3, H - 3) + C(W / 2, H / 2, 4, 'w'),
    piano: (W, H) => R(3, 3, W - 6, H - 6, 4, 'o') + R(8, H - 18, W - 16, 11, 1, 'f') + many(Math.floor((W - 16) / 8) - 1, i => L(16 + i * 8, H - 18, 16 + i * 8, H - 7)),
    chest: (W, H) => R(4, 4, W - 8, H - 8, 3, 'o') + L(4, 4, W - 4, H - 4) + L(W - 4, 4, 4, H - 4) + C(W / 2, H / 2, 4, 'k'),
    bin: (W, H) => round(W, H, 14),
    stool: (W, H) => round(W, H, 11),
    cat: (W, H) => C(W / 2, H / 2, side(W, H) - 5, 'o') + E(W / 2, H / 2, side(W, H) - 12, side(W, H) - 17, 'w') + C(W / 2 + 8, H / 2 - 3, 2.5, 'k'),
    globe: (W, H) => C(W / 2, H / 2, side(W, H) - 6, 'o') + E(W / 2, H / 2, side(W, H) / 2 - 2, side(W, H) - 6, 'f') + L(W / 2 - side(W, H) + 6, H / 2, W / 2 + side(W, H) - 6, H / 2),
    speaker: (W, H) => R(5, 4, W - 10, H - 8, 4, 'o') + C(W / 2, H * 0.62, side(W, H) * 0.5, 'f') + C(W / 2, H * 0.22, 4, 'f'),
    stand: (W, H) => (W > H * 1.6 ? R(3, H / 2 - 6, W - 6, 12, 3, 'o') + many(4, i => C(12 + i * (W - 24) / 3, H / 2, 2, 'k'))
      : C(W / 2, H / 2, 6, 'o') + L(W / 2 - 16, H / 2, W / 2 + 16, H / 2) + L(W / 2, H / 2 - 16, W / 2, H / 2 + 16)),
    easel: (W, H) => R(W / 2 - 15, 8, 30, H - 22, 2, 'o') + L(W / 2 - 14, H - 12, W / 2, H - 4) + L(W / 2 + 14, H - 12, W / 2, H - 4),
    telescope: (W, H) => C(W / 2, H / 2, 7, 'o') + L(W / 2, H / 2, W / 2 - 14, H / 2 + 14) + L(W / 2, H / 2, W / 2 + 14, H / 2 + 14) + L(W / 2, H / 2, W / 2, H / 2 - 17),
    horse: (W, H) => R(5, 5, W - 10, 5, 2.5, 'o') + R(5, H - 10, W - 10, 5, 2.5, 'o') + E(W / 2 - 4, H / 2, W * 0.28, H * 0.22, 'k') + C(W / 2 + W * 0.28, H / 2, 6, 'o'),
    screen: (W, H) => R(3, H / 2 - 8, W - 6, 16, 3, 'o') + R(9, H / 2 - 3, W - 18, 6, 1, 'f'),
    bench: (W, H) => R(3, 3, W - 6, H - 6, 3, 'o') + L(W / 2, 3, W / 2, H - 3) + R(W / 2 - 16, H / 2 - 5, 32, 10, 1.5, 'f'),
    lathe: (W, H) => R(3, 3, W - 6, H - 6, 3, 'o') + C(14, H / 2, 7, 'f') + L(24, H / 2, W - 10, H / 2),
    saw: (W, H) => R(3, 3, W - 6, H - 6, 3, 'o') + C(W / 2, H / 2, side(W, H) - 9, 'f') + L(W / 2, 3, W / 2, H - 3),
    logs: (W, H) => R(3, 3, W - 6, H - 6, 3, 'o') + many(Math.floor((H - 12) / 9) + 1, i => L(8, 9 + i * 9, W - 8, 9 + i * 9)),
    offcuts: (W, H) => R(3, 3, W - 6, H - 6, 3, 'o') + R(9, 9, 18, 8, 1, 'f') + R(W - 30, H - 20, 20, 8, 1, 'f') + R(W / 2 - 4, H / 2 - 4, 12, 8, 1, 'f'),
    drums: (W, H) => C(W / 2, H / 2, side(W, H) * 0.42, 'o') + C(W * 0.22, H * 0.3, side(W, H) * 0.24, 'f') + C(W * 0.78, H * 0.3, side(W, H) * 0.24, 'f') + C(W * 0.3, H * 0.8, side(W, H) * 0.2, 'f'),
    cello: (W, H) => E(W * 0.36, H / 2, W * 0.2, H * 0.36, 'o') + E(W * 0.58, H / 2, W * 0.14, H * 0.26, 'o') + L(W * 0.7, H / 2, W - 8, H / 2),
  };

  UI.drawings = DRAW;
})();
