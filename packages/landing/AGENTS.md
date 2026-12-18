# AGENTS.md — packages/landing

Next.js 16 static-export application for the American championship simulator. Routes are `/` plus `/simulation` (hub; leaf simulators land as formats are added). UI state is persisted in browser localStorage; all competition logic comes from `@open.american.championship/simulation`.

Keep `output: "export"` and the production `/open.american.championship` base path. Use the monochrome DaisyUI theme, with red reserved for errors. Validate with `pnpm --filter @open.american.championship/landing typecheck`, `lint`, `test`, `test:e2e`, and a root `pnpm build` after changes.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
