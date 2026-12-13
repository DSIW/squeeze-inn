// One hand-made puzzle. '#' furniture, 'o' square that must stay free.
// Only pieces with a free square need to be reachable.
(function (root) {
  const f = (name, ...shape) => ({ name, shape });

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
        [f('long sofa', '###', 'ooo'), f('corner sofa', '###', '#o.')],
        [f('TV bench', '##', 'oo'), f('big screen', '###', '.o.')],
        [f('coffee table', '##'), f('side table', '#')],
        [f('tall plant', '#'), f('plant corner', '##', '#.')],
      ] },
      { name: 'Bedroom', cards: [
        [f('double bed', 'o##', 'o##'), f('single bed', '###', 'o..')],
        [f('wardrobe', '###', '.o.'), f('dresser', '##', 'o.')],
        [f('desk', '##', 'o.'), f('corner desk', '##', '#o')],
        [f('cat tree', '##', '##'), f('cat bed', '#')],
      ] },
      { name: 'Kitchen', cards: [
        [f('kitchen row', '####', '.oo.'), f('corner kitchen', '###', '#oo')],
        [f('fridge', '#', 'o'), f('pantry shelf', '##', 'o.')],
        [f('dining table', 'oo', '##', 'oo'), f('bar table', '###', 'ooo')],
        [f('herb shelf', '##'), f('herb pot', '#')],
      ] },
    ],
  };

  if (typeof module !== 'undefined') module.exports = puzzle;
  else root.PUZZLE = puzzle;
})(this);
