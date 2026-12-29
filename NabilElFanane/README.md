# NabilElFanane

The public portfolio opens at [index.html](index.html). The [Atelier control panel](admin/index.html) opens at `admin/`. Both pages are ready to use. Artwork, room textures, fonts, sound and interface icons are included locally.

## Project layout

| Path | Purpose |
| --- | --- |
| `index.html` | Gallery entrance and public pages |
| `scripts/` | Artwork catalogue and interactive walkthrough |
| `styles/` | Responsive gallery styling |
| `assets/artworks/` | Seven full-resolution exhibition images |
| `assets/artist/` | Signature and studio photograph |
| `assets/gallery/` | Doors, room walls, parquet, arches, windows and furnishings |
| `assets/audio/` | Optional entrance sound |
| `assets/fonts/` | Local fonts and their licenses |
| `admin/index.html` | Self-contained CMS with preview, backups and publishing |
| `admin/src/` | Editable CMS source and icons |
| `admin/supabase/schema.sql` | Supabase tables, storage buckets and access policies |
| `admin/build.py` | Optional rebuild script |

## Run locally

Open the two HTML files directly, or run the following command inside this folder and visit [the gallery](http://localhost:8080/) and [the CMS](http://localhost:8080/admin/).

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

## Manage the portfolio

The gallery starts with the existing Elena Moreau example. Set your own artist name, signature, artwork and email before sharing. The folder name does not change the artist identity.

The CMS saves edits in your browser. Use **Publish → Download gallery HTML** for a standalone snapshot. To publish changes from Supabase, follow the [admin guide](admin/README.md). After the first publication, download the connected index.html and use it as the homepage in your deployment. The original multi-file gallery remains available here.

The repository contains no Supabase credentials. Keep backups, passwords and service keys outside the project. Only authorized Supabase editors can change a connected gallery. The CMS itself can be opened by anyone who can access its URL. Protect the admin route on your host or keep it on your own computer if you want to restrict access to the interface.

## Rebuild the CMS

The bundled admin page includes its own copy of the assets for offline use. After editing the source or the sample catalogue, run `python3 admin/build.py` from this folder with Node.js installed. The script regenerates the bundled page from the source files. Your browser's current workspace is separate. Save a backup before moving between devices or site addresses.
