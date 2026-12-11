# The app in parts (since 2.5.0)

Until 2.4.7 all logic was one file, `app.js`. Since 2.5.0 the same code is split into the parts below, loaded in this order by `index.html`. Nothing else changed: the parts were cut along the existing section headings, and all browser tests pass unchanged.

## How the parts fit together

- They are ordinary scripts (not ES modules) and **share one scope**: a name declared at the top of one part can be used in every part that loads **after** it, and inside functions in any part.
- **Order matters only for code that runs while the page loads** (top-level statements and functions they call). That code may only use names from the same or an earlier part. `dev/check_parts.mjs` checks this.
- Everything runs in strict mode (`'use strict'` at the top of each part).
- `22-init.js` starts the app and must stay last.
- 2.15.0: the new layout lives in `../ab.css` and parts 21a–21d, switched by `<html data-ui="new|old">` (stored as `ab.ui`; theme as `ab.theme`). Do not use `data-layout`: the print-sheet layout buttons use it. The older test suites run in the old layout (`dev/stub.js` sets `ab.ui=old` unless `window.__abNew`).
- Parts whose name starts with `svc-` hold the code that talks to an outside service (see the Dependencies tab in the improvement document). Since 2.6.0 every address lives in `SERVICE_DEFAULTS` (end of `01-core.js`) and is called through `svcFetch`, so a provider can be swapped or switched off in `config.js` (`SERVICES: { tiles: { url: "…" }, gbif: false }`) without changing code. The admin page has a Service check that tests them all.
- `sw.js` (next to `index.html`, since 2.6.0) lets the app open without a connection. It always tries the network first, so it never holds back an update.

## Rules when editing

1. Open the files in Notepad (right-click > Open with); never double-click a `.js` file.
2. A new part gets the next free number that puts it in the right place, a one-line description on line 1, and a `<script>` line in `index.html`.
3. The version: `APP_VERSION` in `01-core.js`, every `?v=` in `index.html`, and the number in `#appVer`. `dev/check_version.py` checks they match.
4. After changes run `node dev/check_parts.mjs site/js` (once: `cd dev && npm install acorn acorn-walk`) and the browser tests in `dev/`.

## Parts

| File | Contains | Lines |
|---|---|---|
| `01-core.js` | Helpers, option lists, field schema, lengths (cm/m), cultivars, app state, family/public setting, outside-service registry | 238 |
| `02-data.js` | Data layer (Supabase or in-memory demo), projects column, offline copy on the device, favourites, photos, merging entries | 192 |
| `03-artie-sources.js` | Outside sources pre-filled by Artie (the bot): labels and rules | 99 |
| `04-i18n.js` | Labels and language switching | 41 |
| `05-print.js` | Printable A5 sheet, QR codes and links to a species | 119 |
| `06-values.js` | Value text in the chosen language | 149 |
| `07-species.js` | Species card, overview, Add/Edit form and its draft, sheet view | 316 |
| `08-winter.js` | Winter survival records and sanity checks | 63 |
| `09-svc-gbif-names.js` | SERVICE: Latin name check while typing (GBIF name service) | 21 |
| `10-visuals.js` | Pictograms, layer diagram, year wheel, genus, grid, display, season, shields, bulk fill, admin extras | 238 |
| `11-svc-map.js` | SERVICE: map of planting records (Leaflet from vendor/leaflet, tiles from SERVICES.tiles) | 25 |
| `12-review-live.js` | Install on home screen; section marks, dismissed problems, live updates for admins | 142 |
| `13-svc-zones-soil.js` | SERVICE: Swedish zones and winter temperatures; soil permeability (SGU open data) | 63 |
| `14-review.js` | Verified marks, review flags, admin dashboard, service check, unused photo files | 177 |
| `14b-facts-review.js` | Supplier facts review (admin): Artie's staged shop facts, decide, bulk, offline file mode | 330 |
| `15-exports.js` | Exports, picture-slot icons, completeness and gaps, links, near matches, renames, plant sources | 209 |
| `16-autofill.js` | Auto-fill requests (Artie) and my contributions | 146 |
| `17-planning.js` | Planning: compare (table), calendar, pick a plant, hardiness scale | 339 |
| `18-plantings.js` | Projects (sites, members, places, notes), planting records and comments | 175 |
| `19-svc-climate.js` | SERVICE: winter climate of a map position (Open-Meteo archive, ERA5-Land) | 205 |
| `19a-svc-stations.js` | SERVICE: measured winter lows from the nearest weather station (SMHI, MET Norway Frost, FMI), Open-Meteo as fallback and comparison | 192 |
| `19b-svc-site.js` | SERVICE: site values from a project's private site point (Open-Meteo, SGU, Natural Earth coastline in vendor/) | 114 |
| `19c-records.js` | Records: spot of a plant, summers, harvests, field notes, history page, season checks, quick capture, monthly to-do, places in Pick a plant | 342 |
| `19d-plan.js` | Garden plan in metres: outline, beds, plants, tape-measure placement, photo background with scale, mature-size circles, planned plants, link to the map, print | 292 |
| `19e-mapplan.js` | Garden plan on the map (2.11.0, plan A): several named plans (table plans, database update v11), drawing beds, zones, plants, notes and measure lines in real-world coordinates, snapping, editing, undo, backgrounds and grid | 419 |
| `19f-mapplan2.js` | Garden plan on the map, plan B (2.12.0): planting lines with spacing and strips, structures, supports, paths, water, illustrated view, Log as planted, typed lengths, repeat, phone view | 233 |
| `19g-mapplan3.js` | Garden plan on the map, plan C (2.13.0): aerial photo (PDOK live in NL, Esri World Imagery live elsewhere with ESRI_API_KEY), elevation request (Markhöjdmodell / AHN via the backup job), hill-shade, contours, slope and aspect, sun position and shadows | 148 |
| `19h-mapplan4.js` | Garden plan on the map, plan D (2.14.0): tape measure (place by two distances), print to scale (SVG, A4/A3, scale bar, north arrow, plant list), picture to share (PNG, privacy defaults), CSV lists, GeoJSON/KML export and import, archive preview | 357 |
| `19i-mapplan5.js` | Garden plan as places (2.15.0): the Block kind, a drawn bed/zone/row/block becomes a place, the one-time link list, the "Plan ▾" menu and the tape measure on the phone | 70 |
| `20-lists.js` | Shared lists, who and when, trash, display name, manual | 106 |
| `21-ui.js` | Home, navigation, events, sign-in, roles and realtime | 377 |
| `21a-ab-core.js` | New layout (2.15.0): words, icons, component builders, TabBar/SideNav, routes, old-layout switch, themes, primary garden, trash notice, status line, offline outbox, Record sheet, photo-rights question | 253 |
| `21b-ab-fit.js` | Evidence counted in gardens, the five-factor fit, snapshots at planting, limit tests, the planting minimum | 158 |
| `21c-ab-garden.js` | Garden screen, season check, Start a garden, garden settings tabs, More, Choose | 235 |
| `21d-ab-species.js` | Species list chips, species page (Will it grow here?), plant record extras | 117 |
| `21e-ab-garden2.js` | Garden v2 (2.15.1): map preview of the newest current plan with plant dots (Map · Aerial · Plan, filters, selection, laptop list), the garden calendar, #gplants route | 224 |
| `21f-sp-combo.js` | Type to choose a species or plant (2.15.2): every `<select data-spc>` becomes a typing field (Latin, EN, SV, NL, no accents needed); `data-spc="new"` offers a new Latin name checked in GBIF, saved and sent to Artie's waitlist (queued offline) | 163 |
| `21g-ab-nav3.js` | Navigation by ownership (2.15.3): TabBar Garden · Browse · Record + · Lists · Contribute, SideNav with Admin dashboard count, account button → More, routes (#garden/…, #browse?mode=, #mylists, #l-<id>, #contribute; #pick/#choose → Fit a site); the old-layout switch is removed | 110 |
| `21h-ab-hub.js` | Garden hub (2.15.3): tabs Overview · Plan · Calendar · Lists · Notes · Settings (phone: More ▾), month line with the check, map preview with Edit, plant rows, garden lists, Leave via leave_project | 121 |
| `21i-ab-browse.js` | Browse species (2.15.3): All species · Fit a site · Filter, search in every mode, site sources with tags, fit groups, all filters, sort, ⋯ print/export/calendar, selection bar, phone rows / laptop cards, 60 at a time | 361 |
| `21j-ab-lists.js` | My lists (2.15.3): index with filters, list page (Share private/garden/everyone, Link, Rename, ⋯), Cards/Table, items {qty, place, note}, Planted, add by typing, selection bar | 144 |
| `21k-ab-contrib.js` | Contribute (2.15.3): task tiles with counts (family rules kept) and Most wanted gaps from my gardens and lists | 47 |
| `22-init.js` | Loading screen, start-up and the offline service worker (runs last) | 120 |


Parts added between two numbers get a letter (19b, 19c) so existing files keep their names; the loader order is the alphabetical order of the names.
