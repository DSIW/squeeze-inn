// Draws the cards, buttons, text and the challenge list. No event code.
(function () {
  'use strict';
  const UI = window.UI;
  const E = window.Engine;
  const { levels, list } = window.CHALLENGES;
  const S = UI.S;
  const $ = UI.$;

  const button = (act, text, extra = '') =>
    `<button data-act="${act}" ${extra}>${S.armed && S.armed.key === act ? 'Tap again to confirm' : text}</button>`;

  const thumbnailSvg = (rows, turned, step, inset, size) => {
    const cells = E.orient(rows, turned);
    const w = Math.max(...cells.map(c => c.x)) + 1, h = Math.max(...cells.map(c => c.y)) + 1;
    return `<svg width="${w * step}" height="${h * step}" aria-hidden="true">` + cells.map(c =>
      `<rect class="${c.ch === '#' ? 'piece' : 'clear'}" x="${c.x * step + inset}" y="${c.y * step + inset}" width="${size}" height="${size}"/>`).join('') + '</svg>';
  };

  // A card shows the same plan-view drawing as the board, with its free squares dashed.
  const cardSvg = (item, turned, step) => {
    const cells = E.orient(item.shape, turned);
    const w = Math.max(...cells.map(c => c.x)) + 1, h = Math.max(...cells.map(c => c.y)) + 1;
    const solid = cells.filter(c => c.ch === '#').map(c => c.y * w + c.x);
    const clear = cells.filter(c => c.ch !== '#').map(c => c.y * w + c.x);
    const free = cells.filter(c => c.ch !== '#').map(c =>
      `<rect class="clear" x="${c.x * UI.SIZE + 8}" y="${c.y * UI.SIZE + 8}" width="${UI.SIZE - 16}" height="${UI.SIZE - 16}"/>`).join('');
    return `<svg width="${w * step}" height="${h * step}" viewBox="0 0 ${w * UI.SIZE} ${h * UI.SIZE}" aria-hidden="true">${free}`
      + `${UI.drawPiece({ name: item.name, cells: solid, clear, shape: item.shape, turns: turned }, w, false).replace(/ role="img" aria-label="[^"]*"/, '').replace(/<title>[^<]*<\/title>/, '')}</svg>`;
  };

  UI.exampleSvg = rows => thumbnailSvg(rows, 0, 28, 3, 22);

  UI.drawPanel = function (view) {
    const { P, saved, variant, turns, spot } = S;
    const g = saved.game;
    const { heading, help } = UI.describe(P, g);
    let cards = '', actions = '';
    if (g.status === 'furnishing') {
      cards = [0, 1].map(i => {
        const item = E.variant(P, g, i);
        return `<button data-variant="${i}" aria-pressed="${i === variant}">${cardSvg(item, turns[i], 22)}<br>${item.name}</button>`;
      }).join('');
      const shown = spot && UI.preview();
      actions = button('place', 'Place', shown && !shown.problems.length ? '' : 'disabled')
        + button('turn', 'Turn (R)') + button('skip', 'Skip card');
    } else if (g.status === 'review') {
      actions = button('finish', 'Finish', 'class="primary"');
    } else if (g.status === 'finished') {
      const after = list[list.indexOf(P) + 1];
      if (after) actions = button('next', `Next: ${after.title}`);
    }
    if (E.canUndo(g)) actions += button('undo', 'Undo');
    if (P.walls && (g.status === 'furnishing' || g.status === 'closing')) actions += button('leave', `Leave room out (-${E.CONFIG.leftOutRoomPenalty})`);

    $('heading').textContent = heading;
    $('remaining').textContent = UI.toCome(P, g);
    $('help').textContent = help;
    $('cards').innerHTML = cards;
    $('actions').innerHTML = actions;
    $('message').textContent = view.notes.join(' ');

    $('title').textContent = `Level ${P.level}: ${P.title}`;
    $('record').textContent = `Complete at ${P.complete}, master at ${P.master}. Attempt ${saved.attempt}. `
      + (saved.best === null ? 'No finished attempt yet.' : `Best: ${saved.best}.`);
    $('restart').textContent = S.armed && S.armed.key === 'restart' ? 'Tap again to confirm' : 'New attempt';
  };

  UI.drawList = function () {
    $('levels').innerHTML = levels.map((level, i) => `<section><strong>Level ${i + 1}: ${level.title}</strong><div class="row">`
      + list.filter(c => c.level === i + 1).map(c => {
        const r = S.store.records[c.id];
        const best = r && r.best !== null ? r.best : null;
        const mark = best === null ? '' : best >= c.master ? '★ Mastered' : best >= c.complete ? '✓ Completed' : 'Not completed';
        const open = r && !['door', 'finished'].includes(r.game.status) && (c.walls || r.game.card > 0);
        return `<button class="challenge" data-challenge="${c.id}">${c.title}<br><small>`
          + (best === null ? `Target ${c.complete}` : `${mark} · best ${best}`)
          + (open ? ' · in progress' : '') + '</small></button>';
      }).join('') + '</div></section>').join('');
  };
})();
