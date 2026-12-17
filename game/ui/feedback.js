// What there is to explain right now: a view model for the board and the message line.
(function () {
  'use strict';
  const UI = window.UI;
  const E = window.Engine;
  const S = UI.S;

  UI.feedback = function () {
    const { P, saved, armed, error, selection } = S;
    const g = saved.game;
    const lost = g.frontDoor ? E.unreachable(P, g) : [];
    const view = { lost, ghost: null, ghostClass: '', doors: [], notes: [], marks: [] };
    const shown = UI.preview();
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
  };
})();
