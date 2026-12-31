<a href="https://moonlit-ui.me"><img src="app/opengraph-image.jpg" alt="Moonlit UI. Try it before you copy it." width="100%"></a>

# Moonlit UI

Free, open-source React components for [shadcn](https://ui.shadcn.com) and Tailwind. Try each one on its page, then add it to your project. The code is yours to keep, and there is no paid version.

**[See them all at moonlit-ui.me](https://moonlit-ui.me/components)**

## Add one

Your project needs Tailwind CSS 4 and shadcn set up. Then:

```sh
npx shadcn@latest add https://moonlit-ui.me/r/drawer.json
```

The code lands in `components/moonlit`. Colours come from your own theme, light and dark, and nothing else in your project is changed.

Each part's page has its command, a working example, its props and its keyboard keys. You can also copy the files by hand from there.

## Ask your agent

[moonlit-ui.me/agents.md](https://moonlit-ui.me/agents.md) describes the whole library in one text file. Point your coding agent at it:

> Read https://moonlit-ui.me/agents.md, then put a date picker on the booking form.

## A few of them

<table>
  <tr>
    <td width="50%"><a href="https://moonlit-ui.me/components/seats"><img src="public/link/seats.jpg" alt="Seat picker. See the stage from a seat before you book it."></a></td>
    <td width="50%"><a href="https://moonlit-ui.me/components/password"><img src="public/link/password.jpg" alt="Password field. What a password is really worth to someone guessing it."></a></td>
  </tr>
  <tr>
    <td width="50%"><a href="https://moonlit-ui.me/components/log-viewer"><img src="public/link/log-viewer.jpg" alt="Log viewer. Folds the lines that say the same thing into one."></a></td>
    <td width="50%"><a href="https://moonlit-ui.me/components/context"><img src="public/link/context.jpg" alt="Context meter. What the model still has in mind, and what your next message pushes out."></a></td>
  </tr>
  <tr>
    <td width="50%"><a href="https://moonlit-ui.me/components/gantt"><img src="public/link/gantt.jpg" alt="Gantt chart. Push one task late and see what it does to the finish."></a></td>
    <td width="50%"><a href="https://moonlit-ui.me/components/loupe"><img src="public/link/loupe.jpg" alt="Loupe. A magnifying glass for a picture, with a scale in the lens."></a></td>
  </tr>
</table>

By kind: [Showpieces](https://moonlit-ui.me/components/showpieces), [AI](https://moonlit-ui.me/components/ai), [Blocks and whole screens](https://moonlit-ui.me/components/blocks), [Inputs](https://moonlit-ui.me/components/inputs), [Actions](https://moonlit-ui.me/components/actions), [Feedback and status](https://moonlit-ui.me/components/feedback), [Navigation](https://moonlit-ui.me/components/navigation), [Menus and overlays](https://moonlit-ui.me/components/overlays), [Layout](https://moonlit-ui.me/components/layout), [Data display](https://moonlit-ui.me/components/data), [Charts](https://moonlit-ui.me/components/charts), [Pictures, sound and objects](https://moonlit-ui.me/components/media), [Words](https://moonlit-ui.me/components/text).

## What every part does

- Is built for keyboards and screen readers, and lists its keys on its page.
- Answers at once and settles slowly. With reduced motion on, movement becomes a short fade.
- Has its own light and dark, drawn separately.
- Is sized for a finger on a touch screen.

Most parts are built on [Base UI](https://base-ui.com), and some use [Motion](https://motion.dev).

## Work on it

```sh
git clone https://github.com/AaravKashyap12/moonlit-ui.git
cd moonlit-ui
npm install
npm run dev
```

The site opens on [localhost:4340](http://localhost:4340). [CONTRIBUTING.md](CONTRIBUTING.md) says where things are and what a change needs.

## Licence

[MIT](LICENSE), by [Aarav Kashyap Singh](https://aaravkashyapsingh.com). Twelve parts are adapted from [Arc UI](https://uiarc.dev), also MIT. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
