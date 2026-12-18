# 08 — Tech Stack

| Layer    | Choice                                                                                                                                        |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo | pnpm workspaces + Turborepo                                                                                                                   |
| Engine   | TypeScript 6, ESM, zero runtime dependencies, vitest                                                                                          |
| Landing  | Next.js 16 (`output: 'export'`), React 19, Tailwind 4 + DaisyUI 5 (`american-light`), react-icons (Phosphor)                                  |
| Data     | Python 3.15 via uv (`packages/data`, no deps)                                                                                                 |
| Tests    | vitest unit tests; Playwright e2e (`packages/landing/e2e`)                                                                                    |
| Tooling  | eslint (typescript-eslint + eslint-config-next), prettier + tailwind plugin, commitlint (Conventional Commits), husky + lint-staged, renovate |
| CI       | GitHub Actions: install → lint → typecheck → test → build → Pages deploy on `master`                                                          |
| Hosting  | GitHub Pages at `https://hieudoanm.github.io/open.american.championship/`                                                                     |
