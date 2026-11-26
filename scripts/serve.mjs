// Paikallinen kehityspalvelin CORS-otsakkeella, jotta muut tarinat (esim. toisessa portissa) voivat ladata moottorin ja datan.
// Käyttö: node scripts/serve.mjs [portti]   (oletus 8000)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const juuri = fileURLToPath(new URL('..', import.meta.url));
const portti = Number(process.argv[2]) || 8000;
const tyypit = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8' };

createServer(async (req, res) => {
  try {
    let polku = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
    let tiedosto = join(juuri, polku);
    if (!tiedosto.startsWith(juuri)) throw new Error('polku');
    if ((await stat(tiedosto)).isDirectory()) tiedosto = join(tiedosto, 'index.html');
    const data = await readFile(tiedosto);
    res.writeHead(200, { 'Content-Type': tyypit[extname(tiedosto)] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' });
    res.end(data);
  } catch (e) { res.writeHead(404, { 'Access-Control-Allow-Origin': '*' }); res.end('404'); }
}).listen(portti, '127.0.0.1', () => console.log(`Selkobudjetti: http://localhost:${portti}`));
