// Joins the source files into one self-contained page that opens from disk.
import { readFileSync, writeFileSync } from 'node:fs';
const src = f => readFileSync(new URL('src/' + f, import.meta.url), 'utf8');
const safe = s => s.replace(/<\/script/gi, '<\\/script');
const font = readFileSync(new URL('assets/archivo.woff2', import.meta.url)).toString('base64');
const worker = ['util.js', 'analysis.js', 'synth.js', 'rekordbox.js', 'worker.js'].map(src).join('\n'), worklet = ['core.js', 'worklet.js'].map(src).join('\n');
const page = ['util.js', 'synth.js', 'core.js', 'judge.js', 'crowd.js', 'rekordbox.js', 'guide.js', 'career.js', 'workshop.js', 'engine.js', 'rooms.js', 'people.js', 'club.js', 'library.js', 'gear.js', 'midi.js', 'lessons.js', 'ui.js', 'home.js', 'sound.js', 'crate.js', 'next.js', 'score.js', 'main.js'].map(f => `// ===== ${f}\n${src(f)}`).join('\n');
const html = src('index.html')
  .replace('/*FONT*/', () => `@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;font-display:swap;src:url(data:font/woff2;base64,${font}) format("woff2")}`)
  .replace('<!--SCRIPTS-->', () => `<script>\n{\nconst WORKER_SRC = ${safe(JSON.stringify(worker))};\nconst WORKLET_SRC = ${safe(JSON.stringify(worklet))};\n${safe(page)}\n}\n</script>`);
for (const [n, code] of [['worker', worker], ['worklet', worklet], ['page', page]]) try { new Function(code); } catch (e) { console.error(`${n}: ${e.message}`); process.exit(1); }
writeFileSync(new URL('hold-the-floor.html', import.meta.url), html);
console.log('hold-the-floor.html', (html.length / 1024).toFixed(0) + ' KB');
