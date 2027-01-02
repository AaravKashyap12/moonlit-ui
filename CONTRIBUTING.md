# Contributing

Thank you for looking. Bug reports, fixes and small improvements are welcome. For a new part, or a change to how one looks or moves, please open an issue first so nobody builds something that won't fit.

## Report a bug

Open an [issue](https://github.com/AaravKashyap12/moonlit-ui/issues) with the part's name, your browser, what you did and what happened. A short recording helps for anything that moves.

## Make a change

```sh
npm install
npm run dev        # the site, on localhost:4340
npm run check      # types, and that every part stands on its own
npm run build
npx playwright install   # once
npm test           # every part in Chromium, Firefox and WebKit
```

For a change to one part, its own test in one browser is enough; GitHub runs the rest when you open the pull request:

```sh
npm run check && npm run build && npx playwright test tests/password.spec.ts --project=chromium
```

Then try the part with a keyboard, on a phone-sized window, in dark and with reduced motion on.

New here? Issues marked [good first issue](https://github.com/AaravKashyap12/moonlit-ui/labels/good%20first%20issue) are small, and say where to look.

## Where things are

| Folder | What it holds |
|---|---|
| `registry/moonlit` | The parts themselves: one `.tsx` and one `.css` each, and a few files that several share. This is what people install. |
| `site/parts` | What each part's page says: its props, keys, rules and example. |
| `site/demos` | The working examples. |
| `site/table`, `site/front` | The front page: the table, where the first things are drawings until you reach for them and hands use the rest, and everything below it. |
| `site`, `app` | The rest of the website. |
| `tests` | A file for each part that does something, with the name in its address, and some for the whole site. `parts.spec.ts` opens every example of every part. |
| `tools` | Checks, and the code that draws the pictures. |

The parts are listed by hand in one place, `site/parts/index.ts`. `node tools/light.mjs` makes the other lists from it. Files that a tool writes say so at the top, and say which.

## Rules for a part

- Nothing in `registry/moonlit` may import from the site. `npm run check` tests this.
- Class names, slots, keyframes and variables start with `moon-`, so they can't collide with someone's project.
- Use the theme's own colours (`bg-card`, `text-muted-foreground`, `border`). Never write one in.
- Whatever is in use, chosen or alive is `var(--moon-live, var(--moon-brand))`, and nothing else is. What is written on it is `var(--moon-live-foreground, var(--moon-brand-foreground))`. Only a picture keeps a colour of its own. `npm run check` tests this.
- It has to work with a keyboard, a screen reader, touch and reduced motion.
- Motion answers at once and settles slowly. Please don't make it snappier.
- An icon shows what its button does. No sparkles, wands, brains or robots, and no em dashes in the words. `npm run check` tests this.
- One idea, a few sizes of type, and corners inside that follow the corners outside.
- If a part's packages change, run `node tools/fix-deps.mjs`.
- If you adapt someone else's work, its licence must allow that, and its text goes in the file.
