// Packages dist/ and api/ in Vercel's Build Output API v3 format.
// Used when deploying without a Git connection between Vercel and GitHub.
// Usage: node scripts/vercel-output.mjs <output directory>
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(process.argv[2] ?? join(root, '.vercel', 'output'));
const { headers, functions } = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));

rmSync(out, { recursive: true, force: true });
cpSync(join(root, 'dist'), join(out, 'static'), { recursive: true });

const func = join(out, 'functions', 'api', 'form.func');
mkdirSync(func, { recursive: true });
cpSync(join(root, 'api'), join(func, 'api'), { recursive: true });
writeFileSync(join(func, 'package.json'), '{"type":"module"}');
writeFileSync(join(func, '.vc-config.json'), JSON.stringify({
  runtime: 'nodejs22.x',
  handler: 'api/form.js',
  launcherType: 'Nodejs',
  maxDuration: functions['api/form.js'].maxDuration,
}, null, 2));

writeFileSync(join(out, 'config.json'), JSON.stringify({
  version: 3,
  routes: [
    ...headers.map(({ source, headers: list }) => ({
      src: source,
      headers: Object.fromEntries(list.map(({ key, value }) => [key, value])),
      continue: true,
    })),
    { handle: 'filesystem' },
  ],
}, null, 2));
console.log(`Wrote ${out}`);
