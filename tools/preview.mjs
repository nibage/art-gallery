#!/usr/bin/env node
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2);
let root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../art'), port = 4173;
for (let i=0; i<args.length; i++) {
  if (args[i] === '--source' && args[i+1]) root = path.resolve(args[++i]);
  else if (args[i] === '--port' && /^\d+$/.test(args[i+1] ?? '') && Number(args[i+1]) <= 65535) port = Number(args[++i]);
  else if (args[i] === '--help') { console.log('art-gallery-preview [--source PATH] [--port NUMBER]'); process.exit(0); }
  else { console.error(`Invalid preview argument: ${args[i]}`); process.exit(1); }
}
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png', '.webp':'image/webp', '.avif':'image/avif', '.gif':'image/gif', '.mp4':'video/mp4', '.m4v':'video/mp4', '.webm':'video/webm', '.ogv':'video/ogg', '.ttf':'font/ttf' };
const server = http.createServer(async (req,res) => {
  try {
    if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    let file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(`${root}${path.sep}`) && file !== root) throw new Error('Invalid path');
    if (pathname.split('/').some(part => part.startsWith('.'))) throw new Error('Hidden file');
    const real = await fs.realpath(file);
    if (real !== root && !real.startsWith(`${root}${path.sep}`)) throw new Error('Invalid symlink');
    if ((await fs.stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const data = await fs.readFile(file);
    const headers = { 'Content-Type': mime[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control':'no-store', 'Accept-Ranges':'bytes' };
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    if (range) {
      const start = Number(range[1]); const end = Math.min(range[2] ? Number(range[2]) : data.length - 1, data.length - 1);
      if (start > end || start >= data.length) { res.writeHead(416, {'Content-Range':`bytes */${data.length}`}).end(); return; }
      res.writeHead(206, {...headers, 'Content-Range':`bytes ${start}-${end}/${data.length}`, 'Content-Length':end-start+1});
      res.end(req.method === 'HEAD' ? undefined : data.subarray(start,end+1));
    } else { res.writeHead(200,{...headers,'Content-Length':data.length}); res.end(req.method === 'HEAD' ? undefined : data); }
  } catch { res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'}).end('Page not found. Run BUILD.cmd first.'); }
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
server.listen(port,'127.0.0.1',()=>console.log(`Gallery preview: http://127.0.0.1:${server.address().port}\nPress Ctrl+C to stop. Refresh your browser after a rebuild.`));
