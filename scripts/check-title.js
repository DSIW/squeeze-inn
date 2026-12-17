// Pull request titles become the commit message on squash merge, so they follow
// Conventional Commits: type(scope)?!?: summary. Usage: node scripts/check-title.js "<title>"
const types = ['feat', 'fix', 'docs', 'test', 'refactor', 'perf', 'build', 'ci', 'chore', 'revert'];
const title = process.argv[2] || '';
const ok = new RegExp(`^(${types.join('|')})(\\([a-z0-9-]+\\))?!?: \\S.{0,70}$`).test(title);
if (!ok) {
  console.error(`"${title}" is not a conventional commit title: type(scope): summary (max 72 characters).`);
  console.error(`Types: ${types.join(', ')}`);
  process.exit(1);
}
console.log('Title follows Conventional Commits.');
