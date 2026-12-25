import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { build, parseDescriptions, fingerprint } from '../tools/build.mjs';

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function fixture(t) {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'elsewhere-test-'));
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  const project = path.join(base, 'project');
  const source = path.join(project, 'art');
  await fs.mkdir(source, { recursive: true });
  await fs.mkdir(path.join(project, 'assets'));
  await fs.writeFile(path.join(project, 'assets', 'style.css'), 'body{}');
  return { project, source, base };
}
async function write(source, name, contents = 'sample image bytes') {
  const file = path.join(source, name); await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, contents); return file;
}

test('description blocks support UTF-8, CRLF, multiline text and blank lines', () => {
  const descriptions = parseDescriptions('\uFEFF"image one.jpg"\r\nA quiet lake.\r\nSecond line.\r\n\r\n"město.mp4"\r\nCity at night.\r\n');
  assert.equal(descriptions.get('image one.jpg'), 'A quiet lake.\nSecond line.');
  assert.equal(descriptions.get('město.mp4'), 'City at night.');
  assert.equal(parseDescriptions('').size, 0);
});

test('malformed or duplicate descriptions are rejected with an actionable error', () => {
  assert.throws(() => parseDescriptions('image.jpg\nDescription'), /quoted filename/);
  assert.throws(() => parseDescriptions('"../image.jpg"\nDescription'), /quoted filename/);
  assert.throws(() => parseDescriptions('"a.jpg"\nOne\n\n"a.jpg"\nTwo'), /duplicate/);
});

test('nested and empty folders, video, escaped text and URL-sensitive names build correctly', async t => {
  const options = await fixture(t);
  await write(options.source, 'concept art/Čas #1 & moon.JPG');
  await write(options.source, 'concept art/02.mp4');
  await write(options.source, 'concept art/description.txt', '"Čas #1 & moon.JPG"\nA <script>alert(1)</script> & "moon".');
  await write(options.source, 'concept art/nested/deep.jpg');
  await write(options.source, '.git/private.png');
  await write(options.source, '_drafts/private.jpg');
  await fs.mkdir(path.join(options.source, 'empty'));
  const result = await build(options);
  assert.equal(result.count, 3);
  assert.equal(result.pages.length, 4);
  const page = await fs.readFile(path.join(options.source, 'concept art/index.html'), 'utf8');
  assert.match(page, /%C4%8Cas%20%231%20%26%20moon.JPG/);
  assert.match(page, /&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; &quot;moon&quot;/);
  assert.match(page, /type="video\/mp4"/);
  assert.match(page, /\.\.\/_gallery\/style.css/);
  assert.match(await fs.readFile(path.join(options.source, 'concept art/nested/index.html'), 'utf8'), /\.\.\/\.\.\/_gallery\/style.css/);
  assert.match(await fs.readFile(path.join(options.source, 'empty/index.html'), 'utf8'), /A space for new work/);
  assert.match(await fs.readFile(path.join(options.source, 'index.html'), 'utf8'), /concept%20art\/index.html/);
});

test('new folders and media appear on rebuild; unchanged pages keep their timestamps', async t => {
  const options = await fixture(t);
  await write(options.source, 'first/1.jpg');
  await build(options);
  const file = path.join(options.source, 'first/index.html');
  const before = (await fs.stat(file)).mtimeMs;
  const beforeSnapshot = await fingerprint(options.project, options.source);
  await build(options);
  assert.equal((await fs.stat(file)).mtimeMs, before);
  assert.equal(await fingerprint(options.project, options.source), beforeSnapshot);
  await write(options.source, 'new folder/2.webp');
  assert.notEqual(await fingerprint(options.project, options.source), beforeSnapshot);
  assert.equal((await build(options)).count, 2);
  assert.match(await fs.readFile(path.join(options.source, 'index.html'), 'utf8'), /new%20folder\/index.html/);
});

test('description edits regenerate captions; a malformed edit preserves the last good pages', async t => {
  const options = await fixture(t);
  await write(options.source, 'one.jpg');
  const description = await write(options.source, 'description.txt', '"one.jpg"\nFirst caption');
  await build(options);
  await fs.writeFile(description, '"one.jpg"\nEdited caption');
  await build(options);
  const page = path.join(options.source, 'index.html');
  const good = await fs.readFile(page, 'utf8');
  assert.match(good, /Edited caption/);
  await fs.writeFile(description, 'broken caption');
  await assert.rejects(build(options), /quoted filename/);
  assert.equal(await fs.readFile(page, 'utf8'), good);
});

test('hand-written index files are never overwritten', async t => {
  const options = await fixture(t);
  const file = await write(options.source, 'index.html', '<h1>My existing page</h1>');
  await assert.rejects(build(options), /hand-written page/);
  assert.equal(await fs.readFile(file, 'utf8'), '<h1>My existing page</h1>');
});

test('publish excludes metadata and unrelated files, updates content, and removes only managed obsolete files', async t => {
  const options = await fixture(t); options.publishTo = path.join(options.base, 'public art');
  const image = await write(options.source, 'art one/1.jpg');
  await write(options.source, 'art one/description.txt', '"1.jpg"\nCaption');
  await write(options.source, 'art one/private.txt', 'not a published asset');
  await write(options.source, 'art one/gallery.json', '{"title":"My title"}');
  await build(options);
  assert.equal(await fs.readFile(path.join(options.publishTo, 'art one/1.jpg'), 'utf8'), 'sample image bytes');
  await assert.rejects(fs.access(path.join(options.publishTo, 'art one/description.txt')));
  await assert.rejects(fs.access(path.join(options.publishTo, 'art one/private.txt')));
  await assert.rejects(fs.access(path.join(options.publishTo, 'art one/gallery.json')));
  await write(options.publishTo, 'keep-me.txt', 'unmanaged');
  await fs.rm(image);
  await write(options.source, 'new/2.jpg', 'new image');
  await build(options);
  await assert.rejects(fs.access(path.join(options.publishTo, 'art one/1.jpg')));
  assert.equal(await fs.readFile(path.join(options.publishTo, 'keep-me.txt'), 'utf8'), 'unmanaged');
  assert.equal(await fs.readFile(path.join(options.publishTo, 'new/2.jpg'), 'utf8'), 'new image');
});

test('publish refuses existing unmanaged collisions and overlapping paths', async t => {
  const options = await fixture(t);
  options.publishTo = path.join(options.base, 'public');
  await write(options.publishTo, 'index.html', 'existing');
  await assert.rejects(build(options), /unmanaged file/);
  assert.equal(await fs.readFile(path.join(options.publishTo, 'index.html'), 'utf8'), 'existing');
  await assert.rejects(build({ ...options, publishTo: path.join(options.source, 'nested') }), /separate/);
  await assert.rejects(build({ ...options, publishTo: options.project }), /separate/);
});

test('collection metadata controls titles, order, introduction and cover', async t => {
  const options = await fixture(t);
  await write(options.project, 'gallery.json', JSON.stringify({title:'My art',headline:'My worlds',introduction:'Welcome.'}));
  await write(options.source, 'z/1.jpg');
  await write(options.source, 'z/gallery.json', JSON.stringify({title:'First collection',order:-1,introduction:'First intro.',cover:'1.jpg'}));
  await write(options.source, 'a/2.jpg');
  await build(options);
  const home = await fs.readFile(path.join(options.source, 'index.html'), 'utf8');
  assert.match(home, /<title>My art<\/title>/); assert.match(home, /My worlds/);
  assert.ok(home.indexOf('First collection') < home.indexOf('>A</h3>'));
  assert.match(home, /First intro\./);
});

test('a top-level gallery uses its hidden settings and keeps build state with the gallery', async t => {
  const options = await fixture(t);
  const source = path.join(options.base, 'my gallery');
  const configFile = await write(source, '.gallery/gallery.json', JSON.stringify({title:'Root gallery',headline:'At the top level'}));
  await write(source, 'collection/1.webp');
  await write(source, '.gallery/node_modules/engine/demo.jpg');
  await write(source, 'node_modules/another-package/demo.jpg');
  const publishTo = path.join(options.base, 'export');
  const result = await build({...options, source, configFile, publishTo});
  assert.equal(result.count, 1);
  assert.equal(result.pages.length, 2);
  assert.match(await fs.readFile(path.join(source, 'index.html'), 'utf8'), /<title>Root gallery<\/title>/);
  await fs.access(path.join(source, '_gallery/style.css'));
  assert.equal((await fs.readdir(path.join(source, '.gallery/.gallery-state'))).length, 1);
  await assert.rejects(fs.access(path.join(options.project, '.gallery-state')));
  await assert.rejects(fs.access(path.join(publishTo, '.gallery')));
  await assert.rejects(fs.access(path.join(source, 'art')));
  const before = await fingerprint(options.project, source, configFile);
  await fs.appendFile(configFile, '\n ');
  assert.notEqual(await fingerprint(options.project, source, configFile), before);
});

test('the preview serves a chosen gallery root', {timeout:10000}, async t => {
  const options = await fixture(t);
  await write(options.source, 'index.html', '<h1>Root preview</h1>');
  await write(options.source, '.gallery/package.json', '{"private":true}');
  const child = spawn(process.execPath, [path.join(repository, 'tools/preview.mjs'), '--source', options.source, '--port', '0'], {stdio:['ignore','pipe','pipe']});
  t.after(() => child.kill());
  let output=''; child.stdout.on('data', d=>output+=d); child.stderr.on('data', d=>output+=d);
  const deadline=Date.now()+5000;
  while(!output.includes('http://127.0.0.1:') && Date.now()<deadline) await new Promise(resolve=>setTimeout(resolve,50));
  const address=output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
  assert(address, output);
  assert.equal(await (await fetch(address)).text(), '<h1>Root preview</h1>');
  assert.equal((await fetch(address+'/.gallery/package.json')).status, 404);
});

test('watcher detects added folders, descriptions and external site settings', {timeout:20000}, async t => {
  const options = await fixture(t);
  const configFile = await write(options.source, '.gallery/gallery.json', '{"title":"Original site"}');
  const child = spawn(process.execPath, [path.join(repository, 'tools/build.mjs'), '--watch', '--source', options.source, '--config', configFile], { stdio:['ignore','pipe','pipe'] });
  let output = ''; child.stdout.on('data', d => output += d); child.stderr.on('data', d => output += d);
  t.after(() => child.kill());
  async function waitFor(check) {
    const deadline = Date.now() + 6000;
    while (Date.now() < deadline) { try { if (await check()) return; } catch {} await new Promise(resolve => setTimeout(resolve,100)); }
    assert.fail(`Watcher timed out: ${output}`);
  }
  await waitFor(() => fs.readFile(path.join(options.source, 'index.html'), 'utf8'));
  await write(options.source, 'new folder/new image.jpg');
  await write(options.source, 'new folder/description.txt', '"new image.jpg"\nWatch caption');
  await waitFor(async () => (await fs.readFile(path.join(options.source, 'new folder/index.html'), 'utf8')).includes('Watch caption'));
  await write(options.source, 'new folder/description.txt', '"new image.jpg"\nChanged through watcher');
  await waitFor(async () => (await fs.readFile(path.join(options.source, 'new folder/index.html'), 'utf8')).includes('Changed through watcher'));
  await fs.writeFile(configFile, '{"title":"Updated external settings"}');
  await waitFor(async () => (await fs.readFile(path.join(options.source, 'index.html'), 'utf8')).includes('<title>Updated external settings</title>'));
});
