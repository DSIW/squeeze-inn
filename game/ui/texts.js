// The words the screen shows. Pure functions of the challenge and the game.
(function () {
  'use strict';
  const UI = window.UI;
  const E = window.Engine;

  // How many cards are still to come, never which pieces they hold.
  function toCome(P, g) {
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

  // The heading and the help line for the state of the game.
  function describe(P, g) {
    const room = P.rooms[g.room];
    let heading, help;
    if (g.status === 'door') {
      heading = 'Place the front door';
      help = 'Choose a place in an outer wall.';
    } else if (g.status === 'furnishing') {
      heading = `${room.name}: card ${g.card + 1} of ${room.cards.length}`;
      help = 'Drag a piece onto the floor plan, or tap a square. Tap the preview to turn it. Hold it, or press Place, to place it. Dashed squares must stay free and be reachable.';
    } else if (g.status === 'review') {
      heading = `${room.name}: all cards used`;
      help = `Finish now for ${E.finish(P, g).state.result.total} points, or undo to try the last cards again.`;
    } else if (g.status === 'closing') {
      heading = `${room.name}: draw the walls`;
      help = 'Tap or drag to mark the room’s squares, then choose an orange edge for the door. A finished room cannot be changed.';
    } else {
      const r = g.result;
      const verdict = r.total >= P.master ? 'Mastered' : r.total >= P.complete ? 'Completed' : 'Not completed yet';
      heading = `${verdict}: ${r.total} points`;
      help = `${r.squares} furniture squares count, ${r.notReachable} are not reachable, ${r.leftOut} room(s) left out at -${E.CONFIG.leftOutRoomPenalty} each.`
        + (r.floored ? ' The total never goes below 0.' : '');
    }
    if (g.leftOut.length) help += ` Left out: ${g.leftOut.map(i => P.rooms[i].name).join(', ')}.`;
    return { heading, help };
  }

  UI.toCome = toCome;
  UI.describe = describe;
})();
