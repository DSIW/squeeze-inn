// Draws the floor plan as SVG from a view model. No event code.
(function () {
  'use strict';
  const UI = window.UI;
  const E = window.Engine;
  const S = UI.S;
  const SIZE = UI.SIZE;

  const xy = c => [(c % S.B.width) * SIZE, Math.floor(c / S.B.width) * SIZE];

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
      .filter(s => !set.has(E.step(S.B, c, s))).map(s => line(c, s, cls))).join('');
  }

  UI.drawBoard = function (view) {
    const { P, B, selection } = S;
    const g = S.saved.game;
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
    g.pieces.forEach(p => {
      const [x, y] = xy(p.cells[Math.floor(p.cells.length / 2)]);
      out += UI.icon(p.name, x + (SIZE - 30) / 2, y + (SIZE - 30) / 2 + 4, 30);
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
    const svg = UI.$('board');
    // Small flats keep the square size of an 8 wide one.
    const width = Math.max(B.width, 8) * SIZE;
    svg.setAttribute('viewBox', `${-(width - B.width * SIZE) / 2 - 8} -8 ${width + 16} ${B.height * SIZE + 16}`);
    svg.innerHTML = out;
  };
})();
