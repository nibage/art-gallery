# Art gallery

A portable folder-based gallery for static hosting. The reader lives in [nibage/art-gallery](https://github.com/nibage/art-gallery); original images and prompt records live in the separate private [nibage/art](https://github.com/nibage/art) repository, pinned as a Git submodule at `art/`.

## Get started

```powershell
git clone --recurse-submodules https://github.com/nibage/art-gallery.git
cd art-gallery
node art/_tools/validate.mjs
node tools/build.mjs
node tools/preview.mjs
```

While this integration is under review, add `--branch codex/art-library` to the clone command. Access to the private artwork repository is needed only for Git operations. The build needs Node.js 18 or later. No npm installation, database, CDN or runtime credentials are required.

Open [the local preview](http://127.0.0.1:4173), or open `art/index.html` directly after building. Viewing the exported site only requires a browser. Root-level `gallery.json` controls the site's introduction and footer; edit styles in `assets/style.css`.

For an existing checkout:

```powershell
git submodule update --init --recursive
node tools/build.mjs
```

A missing submodule produces initialization instructions instead of an empty gallery. The prior demo images remain available in Git history; `sample-art-prompts.json` documents those historical sample assets and is not used by the current library.

## Library structure

```text
art-gallery/
  .gitmodules               # pins the artwork dependency to a commit
  gallery.json              # site text
  assets/                   # editable reader design and fonts
  tools/                    # dependency-free Node.js generator
  art/                      # separate nibage/art Git repository
    2026_03_kyrgyz_meadows/
      01-wildflowers-and-mountain-path.webp
      gallery.json          # collection title, order, introduction, cover
      description.txt       # captions
      prompts.md            # prompt, tool, dates, uncertainty
      metadata.json         # structured image provenance
    2026_04_northern_landscapes/
    ...
    _provenance/             # original transcript and import audit
    _tools/                  # library integrity check
    index.html               # generated, ignored by the library Git repo
    _gallery/                # generated reader assets, also ignored
```

Edit artworks and their descriptions inside the submodule. Commit/push those changes from `art/`, then commit the updated `art` pointer from this reader repository. Reader code/design and image history remain independently versioned.

To fetch the latest library main branch, validate it and rebuild, run `UPDATE-ART.cmd` (or `npm run art:update`). This updates the local submodule pointer without committing it. Review the update and run `git add art` followed by a commit in the reader to pin that version. A fresh clone normally uses the pinned commit, not a moving branch tip.

The submodule is normally checked out at a detached commit. Before editing the library, use `git -C art switch main` and `git -C art pull --ff-only`. Make sure existing local changes are committed before switching or updating.

## Add collections and captions

New folders appear automatically after rebuilding. They may be nested to any depth; root-level images also work. Names are naturally sorted, so numeric filename prefixes control display order. Files/folders beginning with `.` or `_` and symbolic links are skipped. The scanner displays only supported media, so prompts and provenance do not become gallery items.

Supported still formats: JPG/JPEG, PNG, WebP, AVIF, GIF. Supported video containers: MP4/M4V, WebM, OGV; browser codec support applies. Media is copied unchanged. Images retain their proportions and open in a keyboard-accessible viewer. Videos use native controls, with no autoplay.

Optional collection `gallery.json`:

```json
{
  "title": "Kyrgyz meadows",
  "introduction": "Wildflowers and distant peaks.",
  "order": 1,
  "cover": "01-wildflowers-and-mountain-path.webp"
}
```

The cover must name media in the same folder. Without one, the first available image is selected. `description.txt` uses quoted exact filenames, separated by a blank line:

```text
"01-wildflowers-and-mountain-path.webp"
Wildflowers beside a narrow mountain path.
A caption can continue on another line.

"02-path-below-the-ridge.webp"
Light above the valley.
```

Captions are plain text. Malformed or repeated entries stop the build while preserving the previous pages; references to missing media produce a warning. Titles are derived from filenames. Keep full prompts, AI tool/model, known generation dates and uncertainty in `prompts.md` and `metadata.json`; see the library README for its catalogue and validation workflow.

## Build, watch and export

```powershell
node tools/build.mjs
node tools/build.mjs --watch
node tools/build.mjs --source "C:\My art repository" --watch
```

Windows launchers: `BUILD.cmd`, `WATCH.cmd`, `PREVIEW.cmd`. The watcher waits for two stable snapshots before building and notices new media, folders, captions, configuration and reader assets. Keep it open and refresh your browser after updates. Restart it after editing generator code.

The builder creates `index.html` in every source folder and `_gallery` at the source root. These names are reserved for generated files. Handwritten index pages are never overwritten. Generated pages/assets are ignored by the artwork repository; rebuild after cloning or updating it.

Export to a dedicated, initially empty local destination:

```powershell
node tools/build.mjs --publish-to "C:\path\to\art-site"
```

The export contains only media, generated HTML and shared assets. Git files, prompt records, source metadata, audit records and validation tools are excluded. Copy that export to an enabled pCloud Public Folder and use its direct `index.html` link. The deployed output is a self-contained static site.

To sync directly through pCloud Drive, use a dedicated new folder:

```powershell
node tools/build.mjs --watch --publish-to "P:\Public Folder\my-art"
```

That destination becomes public through pCloud. The command refuses initial collisions with unmanaged files and removes obsolete files only if an earlier run published them. Local `.gallery-state/` records managed paths; retain it on this computer. The destination must be separate from the source/project. Do not copy the whole Git submodule into Public Folder because it contains private provenance and Git metadata. There is no automatic process running on pCloud; watching and building run locally.

## Checks and credits

```powershell
node art/_tools/validate.mjs
node --test
```

The reader tests cover nested folders, escaping, captions, natural updates, the watcher, publication safety and uninitialized artwork checkouts. Library validation checks image hashes, duplicate/source accounting, covers and prompt references.

Reader code is MIT-licensed under `LICENSE`. Cormorant Garamond and DM Sans are bundled under the SIL Open Font License with their license files. The reader license does not license the separate artwork library.
