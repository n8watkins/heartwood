# Heartwood

A family tree you can explore in a browser.

Heartwood shows a family five ways:

- **Tree:** ancestors above, children below.
- **Rings:** each generation is a ring around one person, like the rings in a trunk.
- **Timeline:** everyone's lifespan on one line of time.
- **Directory:** search people, places and facts.
- **Path:** pick two people and see how they are related.

Every fact shows its source and how sure it is: documented, probable, family tradition or a guess.
A link between parent and child that still needs a record is drawn as a dashed line.

This is an early version.
You can look around, but you cannot edit or save a tree in the app yet.
The family that comes with it is made up.

## Run it

You need Node 24 or newer.

```bash
npm install
npm run dev
```

`npm run check` runs the type check, the tests and the build.
The build is a single file, `dist/index.html`.
It loads its two fonts from Google Fonts.

## Use your own family

Write a file in the same shape as [`src/sample/family.json`](src/sample/family.json).
The fields are described in [`src/types.ts`](src/types.ts).
Then build a private copy:

```bash
FAMILY_FILE=/path/to/family.json OUT_DIR=/path/to/private-copy npm run build
```

Keep that file and the copy it makes out of this repository.
Anyone who opens the copy can read everything in it, including the names of living relatives.

## Planned

1. Sign-in, editing, photos, and GEDCOM import and export.
2. An MCP connection, so your own AI can suggest additions. Nothing joins the tree until you approve it.
3. Research along a chosen path, one generation at a time.
4. Short narrated films made from a path.

## License

[MIT](LICENSE)
