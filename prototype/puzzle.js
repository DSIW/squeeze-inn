// One hand-made puzzle. '#' furniture, 'o' square that must stay free.
(function (root) {
  const f = (name, kind, ...shape) => ({ name, kind, shape });

  const puzzle = {
    day: 'Prototype 1',
    outline: [
      '##########..',
      '############',
      '############',
      '############',
      '############',
      '############',
      '..##########',
      '..##########',
      '..##########',
    ],
    rooms: [
      { name: 'Living room', cards: [
        [f('long sofa', 'sofa', '###', 'ooo'), f('corner sofa', 'sofa', '###', '#o.')],
        [f('TV bench', 'tv', '##', 'oo'), f('big screen', 'tv', '###', '.o.')],
        [f('coffee table', 'table', '##'), f('side table', 'table', '#')],
        [f('tall plant', 'plant', '#'), f('plant corner', 'plant', '##', '#.')],
      ] },
      { name: 'Bedroom', cards: [
        [f('double bed', 'bed', 'o##', 'o##'), f('single bed', 'bed', '###', 'o..')],
        [f('wardrobe', 'storage', '###', '.o.'), f('dresser', 'storage', '##', 'o.')],
        [f('desk', 'desk', '##', 'o.'), f('corner desk', 'desk', '##', '#o')],
        [f('cat tree', 'cat', '##', '##'), f('cat bed', 'cat', '#')],
      ] },
      { name: 'Kitchen', cards: [
        [f('kitchen row', 'kitchen', '####', '.oo.'), f('corner kitchen', 'kitchen', '###', '#oo')],
        [f('fridge', 'fridge', '#', 'o'), f('pantry shelf', 'fridge', '##', 'o.')],
        [f('dining table', 'table', 'oo', '##', 'oo'), f('bar table', 'table', '###', 'ooo')],
        [f('herb shelf', 'plant', '##'), f('herb pot', 'plant', '#')],
      ] },
    ],
    wishes: [
      { type: 'near', kind: 'sofa', other: 'tv', amount: 3, bonus: 4, text: 'Sofa within 3 squares of the TV' },
      { type: 'at_least', kind: 'plant', amount: 2, bonus: 3, text: 'At least 2 plant pieces' },
      { type: 'in_room', kind: 'cat', room: 'Bedroom', bonus: 2, text: 'The cat sleeps in the bedroom' },
    ],
  };

  if (typeof module !== 'undefined') module.exports = puzzle;
  else root.PUZZLE = puzzle;
})(this);
