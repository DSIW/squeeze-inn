// Prints the result of a Stryker run as a Markdown table: per engine file,
// how many mutants were caught and how many survived. The weekly workflow
// writes it to the job summary. Usage: node scripts/mutation-summary.js [report.json]
const fs = require('node:fs');

const report = JSON.parse(fs.readFileSync(process.argv[2] || 'reports/mutation/mutation.json', 'utf8'));
const CAUGHT = ['Killed', 'Timeout'];
const rows = Object.entries(report.files).map(([file, data]) => {
  const caught = data.mutants.filter(m => CAUGHT.includes(m.status)).length;
  const survived = data.mutants.filter(m => m.status === 'Survived' || m.status === 'NoCoverage').length;
  return { file, caught, survived, score: (100 * caught) / ((caught + survived) || 1) };
});

const out = ['| File | Caught | Survived | Score |', '|---|---|---|---|'];
for (const r of rows.sort((a, b) => a.score - b.score)) {
  out.push(`| ${r.file} | ${r.caught} | ${r.survived} | ${r.score.toFixed(1)}% |`);
}
const sum = key => rows.reduce((n, r) => n + r[key], 0);
const total = sum('caught') + sum('survived');
out.push(`| **all** | ${sum('caught')} | ${sum('survived')} | ${((100 * sum('caught')) / (total || 1)).toFixed(1)}% |`);
console.log(out.join('\n'));
