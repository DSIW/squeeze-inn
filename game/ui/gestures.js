// Pointer input as a small state machine. It knows nothing about the game: it
// turns raw pointer events into a few intents (hooks) and the screen decides.
//
// Phases of one press on the floor plan or on a card:
//   idle      nothing pressed
//   pressed   pressed, not moved yet
//   holding   pressed on the preview: a timer will place it
//   dragging  moved past the threshold: the piece follows the pointer
// Marking squares for walls (painting) runs beside it.
(function () {
  'use strict';
  const UI = window.UI;
  const HOLD = 500;       // milliseconds
  const THRESHOLD = 8;    // pixels before a press becomes a drag

  UI.Gestures = {
    // hooks: door(cell, side), paint(cell, add), isSelected(cell), isPreview(cell),
    // holdPlace(), pickCard(index), drag(event), tap(cell), hover(cell, pointerType)
    attach({ board, cards, mode, hooks }) {
      let phase = 'idle', drag = null, painting = null, dragged = false, pointer = 'mouse';

      const endDrag = () => {
        if (drag) clearTimeout(drag.hold);
        drag = null;
        phase = 'idle';
        board.classList.remove('holding');
      };
      const stopPainting = () => { painting = null; };
      const startDrag = (e, from) => {
        dragged = false;
        phase = 'pressed';
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, ...from };
      };
      const cellUnder = e => {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        return el && el.dataset && el.dataset.cell !== undefined ? Number(el.dataset.cell) : null;
      };

      board.addEventListener('pointerdown', e => {
        pointer = e.pointerType;
        if (e.button !== 0) return;
        const status = mode();
        const { door, cell } = e.target.dataset;
        const at = cell === undefined ? null : Number(cell);
        if (door !== undefined) {
          const [c, side] = door.split(':');
          hooks.door(Number(c), side);
        } else if (status === 'furnishing') {
          // The whole floor plan is grabbed, so a drag may start beside the piece.
          board.setPointerCapture(e.pointerId);
          startDrag(e, { cell: at });
          if (at !== null && hooks.isPreview(at)) {
            phase = 'holding';
            board.classList.add('holding');
            drag.hold = setTimeout(() => { endDrag(); hooks.holdPlace(); }, HOLD);
          }
        } else if (status === 'closing' && at !== null) {
          painting = !hooks.isSelected(at);
          hooks.paint(at, painting);
        }
      });
      cards.addEventListener('pointerdown', e => {
        const card = e.target.closest('[data-variant]');
        if (card && e.button === 0) startDrag(e, { card: Number(card.dataset.variant) });
      });
      window.addEventListener('pointermove', e => {
        if (drag && e.pointerId === drag.id) {
          if (phase !== 'dragging') {
            if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < THRESHOLD) return;
            phase = 'dragging';
            drag.moved = dragged = true;
            clearTimeout(drag.hold);
            board.classList.remove('holding');
            if (drag.card !== undefined) { hooks.pickCard(drag.card); board.setPointerCapture(e.pointerId); }
          }
          return hooks.drag(e);
        }
        const at = cellUnder(e);
        if (painting !== null) {
          if (at !== null && hooks.isSelected(at) !== painting) hooks.paint(at, painting);
        } else {
          hooks.hover(at, e.pointerType);
        }
      });
      window.addEventListener('pointerup', e => {
        painting = null;
        if (!drag || e.pointerId !== drag.id) return;
        const { moved, card, cell } = drag;
        endDrag();
        // Cards are chosen by their click event, which also works from the keyboard.
        if (moved || card !== undefined || cell === null) return;
        hooks.tap(cell);
      });
      window.addEventListener('pointercancel', () => { painting = null; endDrag(); });

      return {
        endDrag, stopPainting,
        cancel() { stopPainting(); endDrag(); },
        wasDragged: () => dragged,
        pointerType: () => pointer,
        phase: () => phase,
      };
    },
  };
})();
