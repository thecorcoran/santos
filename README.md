# Santos & Retablos

A searchable reference for people who want to make santos. Live at https://thecorcoran.github.io/santos/

- **Find** by saint, detail (skull, curtains, jointed arms), color, pose or kind of object, in English or Spanish.
- **Study** a piece: palette, traceable outline, light-and-dark steps, grid, mirror, proportions.
- **Print a pattern** at the height you choose, tiled across Letter pages.
- **Workbench** and shop notes, kept in the browser. Workbenches can be shared by link.

## Editing the collection

| File | What it holds |
| --- | --- |
| `src/data/artworks.json` | Harvested records, as the archives gave them |
| `src/data/curation.txt` | The reviewed layer: true subject, kind of object, pose, details, notes. **Edit this one.** |
| `src/data/vocabulary.json` | The words and codes used in `curation.txt` |
| `src/data/saints.json` | Names, patronage and emblems |
| `src/data/original-sizes.json` | Dimensions of the original objects, from National Gallery records |
| `src/data/measurements.json` | Generated palettes and proportions |

One line in `curation.txt`:

```
082 | st-rita | panel | full | cr sk cu |
205 | ?san-jose | panel | full | ch cn ov wa bo | Untitled; bearded, crowned figure holding a child.
```

`?` means the subject was worked out from what is in the picture. `138=220,001` groups versions of one object.

## Commands

- `npm run dev` / `npm run build`: also rebuilds the curation data and thumbnails.
- `npm run import:open`: downloads anything listed in `src/data/import-queue.json` (National Gallery, Met, Minneapolis, Smithsonian American Art Museum) into the site, with the size of each original. Links to other websites belong only in `src/pages/Resources.jsx`.
- `npm run harvest`: fetch more. New pieces show as "not yet reviewed" until they have a line in `curation.txt`.
- `npm run harvest:prune -- art-123`: remove a record for good. Its source goes on a blocklist (`harvest-state.json`).
- `npm run images -- --remeasure`: redo every palette and outline.
