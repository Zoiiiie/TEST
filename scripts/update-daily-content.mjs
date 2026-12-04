import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const timezone = 'Asia/Shanghai';
const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit'
}).formatToParts(new Date());
const part = type => parts.find(item => item.type === type).value;
const date = `${part('year')}-${part('month')}-${part('day')}`;
const prompts = JSON.parse(await readFile(path.join(root, 'data/daily-prompts.json'), 'utf8'));
let hash = 2166136261;
for (const char of `${date}|daily-insight`) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
const prompt = prompts[(hash >>> 0) % prompts.length];
const content = { date, prompt, timezone };
await writeFile(
  path.join(root, 'site/daily-content.js'),
  `window.DAILY_CONTENT = ${JSON.stringify(content)};\n`,
  'utf8'
);
console.log(`Prepared daily content for ${date} (${timezone}).`);
