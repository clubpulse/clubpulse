// npm run content:build  -> writes src/content/v1/academy.json, wellness.json and content/NOTES-unverified.md
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { notes, parseAcademy, parseWellness } from '../src/content/v1/build';

const root = join(__dirname, '..');
const md = readFileSync(join(root, 'content/academy-wellness-v1.md'), 'utf8');
writeFileSync(join(root, 'src/content/v1/academy.json'), JSON.stringify(parseAcademy(md), null, 2) + '\n');
writeFileSync(join(root, 'src/content/v1/wellness.json'), JSON.stringify(parseWellness(md), null, 2) + '\n');
writeFileSync(join(root, 'content/NOTES-unverified.md'), notes(md) + '\n');
console.log('content built');
