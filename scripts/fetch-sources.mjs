// Downloads each official source in sources/list.json and saves a plain-text copy in snapshots/<id>.txt.
// Runs in GitHub Actions (open network). It never edits published data: numbers are copied by hand after review.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { htmlToText } from './htmltext.js';

const outDir = process.argv[2] || 'snapshots';
const { sources } = JSON.parse(await readFile(new URL('../sources/list.json', import.meta.url)));
await mkdir(outDir, { recursive: true });
const failures = [];
for (const s of sources) {
  try {
    const res = await fetch(s.url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; netpaylab-source-check/1.0)' }, redirect: 'follow' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const type = res.headers.get('content-type') || '';
    let text;
    if (type.includes('pdf') || buf.subarray(0, 5).toString() === '%PDF-') {
      await writeFile(`${outDir}/${s.id}.pdf`, buf);
      execFileSync('pdftotext', ['-layout', `${outDir}/${s.id}.pdf`, `${outDir}/${s.id}.txt`]);
      text = await readFile(`${outDir}/${s.id}.txt`, 'utf8');
    } else {
      if (s.raw) await writeFile(`${outDir}/${s.id}.html.txt`, buf.toString('utf8'));
      text = htmlToText(buf.toString('utf8'));
      await writeFile(`${outDir}/${s.id}.txt`, `SOURCE: ${s.url}\nFETCHED: ${new Date().toISOString()}\n\n${text}`);
    }
    if (text.length < 500) throw new Error(`suspiciously short (${text.length} chars)`);
    console.log(`ok ${s.id} ${text.length} chars`);
  } catch (e) {
    console.error(`fail ${s.id} ${s.url}: ${e.message}`);
    failures.push(s.id);
  }
}
await writeFile(`${outDir}/_status.json`, JSON.stringify({ fetched: new Date().toISOString(), failures }, null, 2));
if (failures.length) console.error(`FAILED: ${failures.join(', ')}`);
