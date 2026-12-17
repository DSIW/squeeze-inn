// Node entry: all engine files as one object. The page loads the files one by one instead.
module.exports = Object.assign({},
  ...['geometry', 'state', 'placing', 'reach', 'walls', 'score', 'play', 'saved'].map(n => require('./' + n + '.js')));
