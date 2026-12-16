# Heartwood

- This repository is public.
  Never commit real family data, not even in tests or screenshots.
  The family in `src/sample/family.json` is made up; change it through `scripts/make-sample.mjs`.
- Living people show as "Living", with no dates.
  Keep it that way in every view, export and research request.
- Run `npm run check` before committing.
- `src/graph.ts` works out relationships and `src/layout.ts` positions the drawings.
  Both are plain functions with tests; keep drawing code out of them.
