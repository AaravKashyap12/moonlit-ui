# Working in this repository

Moonlit UI is a React component library and its website. Read [CONTRIBUTING.md](CONTRIBUTING.md) first: it says where things are and the rules for a part.

- `registry/moonlit` is what people install. Nothing in it may import from `site` or `app`.
- After a change, run `npm run check`, `npm run build` and `npm test`. All three must pass.
- When a part's behaviour changes, change its page in `site/parts` in the same commit.
- To use the library in another project rather than work on it, read https://moonlit-ui.me/agents.md instead.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
