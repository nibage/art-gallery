# Elsewhere — a folder-based art gallery

## Use the reader as a dependency

Your artwork repository is the top-level gallery. This repository provides the generator and reader assets; it does not depend on your artwork repository. A Git submodule is not required. The npm package includes only the generator, preview server, reader assets and documentation, without demo artwork, tests or Windows launchers.

For a ready-made example of this arrangement, clone [nibage/art](https://github.com/nibage/art) (access required). Its `index.html` and `_gallery/` assets are committed at the root beside the collection folders. Open `index.html` immediately; no installation or build is needed for viewing.

Keep optional development tooling in a hidden `.gallery/` directory. From the artwork repository root:

```powershell
npm --prefix .gallery ci
npm --prefix .gallery run build
npm --prefix .gallery run watch
npm --prefix .gallery run preview
```

In that directory, `package.json` declares this engine as a Git-pinned development dependency and uses these scripts:

```json
{
  "scripts": {
    "build": "art-gallery --source .. --config gallery.json",
    "watch": "art-gallery --source .. --config gallery.json --watch",
    "preview": "art-gallery-preview --source .."
  }
}
```

The engine's `--source` selects the actual gallery root. `--config` selects site settings independently from the installed engine; publication state is stored next to that config. Hidden directories and `node_modules` are ignored by scanning and watching. Generated pages always sit in the selected source root and each collection, with shared assets in its `_gallery/` directory.

After adding images or folders, rebuild and commit the resulting pages/assets in the artwork repository. A new clone is then ready to open or host. The site has no runtime dependency on Node.js or the engine package. For a runtime-only export, append `--publish-to PATH` to the build command; source prompts, tooling, settings and Git files are excluded.

The sections below describe the standalone reader checkout and its bundled demo.

A complete dark gallery for static hosting. The example contains three generated artworks and a short MP4 camera study, with an introduction, a generated collection index, and individual gallery pages. All images, fonts, CSS and JavaScript are local. No CDN, account, database, npm install, or network request is needed to view it.

## Work from the repository

The project lives at [nibage/art-gallery](https://github.com/nibage/art-gallery). Clone it once:

```powershell
git clone https://github.com/nibage/art-gallery.git
cd art-gallery
node tools/build.mjs --watch
```

Edit the artwork, descriptions, metadata and `assets/` in this checkout. Before committing, run `node tools/build.mjs` and `node --test`. Commit both the editable source and the generated `art` pages/assets so a fresh clone is ready to copy to pCloud. Edit styles in `assets/style.css`; `art/_gallery/style.css` is regenerated from it.

## Try the ready-built example

1. Open `art/index.html` in your browser. It also works directly from your disk.
2. Copy the **entire `art` folder**, including `_gallery` and every subfolder, into your pCloud **Public Folder**.
3. In pCloud, get the **direct link** for the uploaded `art` folder or its `index.html`. Open that link to see the site. An ordinary pCloud shared link opens pCloud's sharing interface instead.

pCloud documents static HTML hosting in its [Public Folder guide](https://help.pcloud.com/article/public-folder). It requires an enabled Public Folder, which pCloud currently includes with Premium and Business plans. This project has been checked locally; it has not been uploaded to or tested against your pCloud account.

## Add your own art

Keep the whole project on your computer or in your Git repository. Put your artwork in `art`, arranged however you like:

```text
art-gallery/
  gallery.json                  ← site name, introduction and footer
  BUILD.cmd                     ← rebuild once on Windows
  WATCH.cmd                     ← rebuild automatically on Windows
  PREVIEW.cmd                   ← optional local web server
  tools/                        ← dependency-free Node.js generator
  assets/                       ← editable styles, viewer script and fonts
  art/                          ← copy this folder to pCloud
    index.html                  ← generated introduction and contents
    _gallery/                   ← generated copy of shared assets
    landscape/
      index.html                ← generated gallery
      gallery.json              ← optional folder title / introduction
      description.txt           ← captions you edit
      my landscape.jpg
      timelapse.mp4
    futuristic/
      ...
    concept art/
      ...
```

Folders can be nested to any depth. Every folder gets its own index page. Empty folders get a friendly empty state. Root-level images are also supported. Images and videos are shown centered, one below another, with descriptions beneath them. Image proportions are preserved. Clicking an image opens a viewer; use Escape to close and the left/right arrow keys to move between still images.

Supported images: JPG/JPEG, PNG, WebP, AVIF, GIF. Supported video containers: MP4/M4V, WebM, OGV. Browser codec support still applies; MP4 with H.264 video and AAC audio is a practical choice. MOV, HEIC, TIFF and other formats should be converted first. Original media is served unchanged; the builder does not resize or transcode your files.

Folder/file names can contain spaces, accents, `#`, and `&`. Links are URL-encoded. Files and folders starting with `.` or `_`, and symbolic links, are skipped. This keeps `.git`, `_drafts`, and generated assets out of the collection scan. Only supported media becomes gallery content. Files are naturally sorted (`2` before `10`); use numeric prefixes to control order.

## Edit descriptions

Create a UTF-8 `description.txt` in each folder:

```text
"my landscape.jpg"
A quiet lake just before sunrise.
A description can continue on the next line.

"timelapse.mp4"
Clouds drifting over the valley.
```

Use straight double quotes around the **exact filename, including the extension**. Separate entries with an empty line. Captions are plain text, with single line breaks preserved. HTML is displayed as text. Missing descriptions are allowed. Duplicate entries or unquoted filenames produce a useful error and keep the previous generated pages in place. Descriptions for missing media generate a warning.

## Rebuild and watch

Building requires [Node.js](https://nodejs.org/en/download), version 18 or later; a current supported LTS release is recommended. Viewing the prebuilt example requires only a browser.

On Windows, double-click `BUILD.cmd` to rebuild once or `WATCH.cmd` to watch for changes. No npm packages need installing. In a terminal, from this project folder:

```powershell
node tools/build.mjs
node tools/build.mjs --watch
```

The watcher checks about once a second and waits for two unchanged snapshots before building. It notices new/renamed/removed media and folders, and changes to descriptions, metadata and assets. Keep its window open. After a build, refresh your browser. For very large files, finish copying before saving metadata; stability checks cannot guarantee a file is complete if a copy operation pauses for more than a second. Restart the watcher after changing the generator itself.

To use an existing Git-managed art directory elsewhere:

```powershell
node tools/build.mjs --source "C:\My art repository\art" --watch
```

The builder creates `index.html` in every source folder and `_gallery` at the source root. Those names are reserved for generated files. It refuses to replace hand-written index pages: rename any existing page before using the generator. The source tree is yours to commit; this project does not run Git commands automatically.

## Automatically copy updates to pCloud

With pCloud Drive or a pCloud-synced local directory, point the watcher at a **dedicated, initially empty destination**:

```powershell
node tools/build.mjs --watch --publish-to "P:\Public Folder\art"
```

Replace that path with the actual location on your computer. You can also pass those arguments to the Windows launcher:

```powershell
.\WATCH.cmd --publish-to "P:\Public Folder\art"
```

The watcher rebuilds locally and copies media, generated HTML and shared assets into that destination. pCloud handles uploading them. Description files, metadata, Git files and unrelated files are excluded from this automatic copy. On later builds it removes obsolete files **only when a previous run of this project published them**. Unrelated destination files are left alone. A first build refuses collisions with existing unmanaged files; choose a new empty destination if you already copied the demo there manually.

The local `.gallery-state` directory records which files were published. Keep it on this computer and outside Git. If it is lost, the tool cannot safely take over an existing populated destination; use a new empty one. The destination cannot overlap your source. Use one watcher per destination.

Automatic regeneration runs **on your computer while the watcher is open**, not on pCloud's static host. If you upload through the website instead, run `BUILD.cmd` and copy the updated `art` folder yourself. When manually copying, remove old renamed/deleted files on pCloud too. Everything copied into Public Folder is public, including description/config files if you copy the source `art` tree manually. Use `--publish-to` for a media-and-pages-only export.

## Customize the text and appearance

Edit the project-root `gallery.json` to change the site title, eyebrow, headline, introduction, footer text, and HTML language. Edit `assets/style.css` to change colors, typography or layout; rebuild afterwards.

Each artwork folder can have an optional `gallery.json`:

```json
{
  "title": "Landscape",
  "introduction": "Quiet horizons and changing light.",
  "order": 1,
  "cover": "my landscape.jpg"
}
```

`order` sorts sibling folders numerically, then alphabetically. Folders without an order use zero. `cover` must name a supported media file in that same folder. Otherwise, the first image is chosen automatically, then the first video, then a cover from a nested folder. **Remove or update `cover` if you delete the file it names.** Work titles are derived from filenames (`01-stillwater.jpg` becomes “Stillwater”).

## Preview and checks

Double-click `PREVIEW.cmd` or run:

```powershell
node tools/preview.mjs
```

Open [the local preview](http://127.0.0.1:4173). It serves only the `art` directory on your computer's loopback interface. Refresh after rebuilding. Ctrl+C stops it. It is an optional development tool; pCloud does not need it. Double-clicking `art/index.html` also works, although some browsers apply extra restrictions to local video files.

Run the generator's tests with `node --test`. They exercise nested folders, captions, escaping, encoded filenames, video markup, automatic rebuilding, publication updates/removals and overwrite protection.

The gallery is responsive, respects reduced-motion settings, and supports keyboard navigation. Basic page navigation, artwork and captions remain usable with JavaScript disabled; only the image viewer enhancement needs JavaScript. Videos use native controls, with no autoplay.

## Credits and sample assets

The three example artworks were created with the built-in image generation tool for this demo. Their exact prompts are in `sample-art-prompts.json`. The MP4 is a six-second camera movement made from the landscape image. Replace these examples with your art whenever ready.

Typography: [Cormorant Garamond](https://github.com/google/fonts/tree/main/ofl/cormorantgaramond) and [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans), self-hosted under the SIL Open Font License. The original license texts are included alongside the font files and copied with the site. Font files were downloaded from the Google Fonts repository.

The project code is provided under the MIT license in `LICENSE` (fonts retain their own licenses).
