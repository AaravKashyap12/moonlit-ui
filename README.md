<a href="https://moonlit-ui.me"><img src="app/opengraph-image.jpg" alt="Moonlit UI. Small things, made beautifully." width="100%"></a>

# Moonlit UI

Free, open-source React components, finished like a well-made book. They drop straight into [shadcn](https://ui.shadcn.com) and Tailwind projects, and the code is yours to keep.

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

## What is in it

**Showpieces:** [Folio](https://moonlit-ui.me/components/folio), [Score](https://moonlit-ui.me/components/score), [Peel](https://moonlit-ui.me/components/peel), [Folder](https://moonlit-ui.me/components/folder), [Witness](https://moonlit-ui.me/components/witness), [Hours](https://moonlit-ui.me/components/hours), [Measure](https://moonlit-ui.me/components/measure), [Prints](https://moonlit-ui.me/components/prints).

**Actions:** [Button](https://moonlit-ui.me/components/button), [Split button](https://moonlit-ui.me/components/split-button), [Copy button](https://moonlit-ui.me/components/copy), [Delete to bin](https://moonlit-ui.me/components/bin), [Stamp](https://moonlit-ui.me/components/stamp), [Confirm dialog](https://moonlit-ui.me/components/confirm), [Theme toggle](https://moonlit-ui.me/components/theme-toggle).

**Feedback and status:** [Toast](https://moonlit-ui.me/components/toast), [Alert](https://moonlit-ui.me/components/alert), [Progress](https://moonlit-ui.me/components/progress), [Capacity meter](https://moonlit-ui.me/components/meter), [Skeleton](https://moonlit-ui.me/components/skeleton), [Empty state](https://moonlit-ui.me/components/empty).

**Inputs:** [Text field](https://moonlit-ui.me/components/field), [Combobox](https://moonlit-ui.me/components/combobox), [Select](https://moonlit-ui.me/components/select), [Choice cards](https://moonlit-ui.me/components/choice), [Checkbox](https://moonlit-ui.me/components/checkbox), [Radio](https://moonlit-ui.me/components/radio), [Switch](https://moonlit-ui.me/components/switch), [Number stepper](https://moonlit-ui.me/components/stepper), [Slider](https://moonlit-ui.me/components/slider), [Date picker](https://moonlit-ui.me/components/date), [One-time code](https://moonlit-ui.me/components/otp), [Rating](https://moonlit-ui.me/components/rating), [Tag input](https://moonlit-ui.me/components/tags), [Inline edit](https://moonlit-ui.me/components/inline-edit), [Composer](https://moonlit-ui.me/components/composer), [Signature pad](https://moonlit-ui.me/components/signature), [File drop](https://moonlit-ui.me/components/file), [Upload queue](https://moonlit-ui.me/components/upload).

**Navigation:** [Tabs](https://moonlit-ui.me/components/tabs), [Breadcrumb](https://moonlit-ui.me/components/breadcrumb), [Pagination](https://moonlit-ui.me/components/pagination), [Steps](https://moonlit-ui.me/components/steps), [Tree view](https://moonlit-ui.me/components/tree), [Command menu](https://moonlit-ui.me/components/command).

**Menus and overlays:** [Dropdown menu](https://moonlit-ui.me/components/dropdown), [Context menu](https://moonlit-ui.me/components/context-menu), [Popover](https://moonlit-ui.me/components/popover), [Link preview](https://moonlit-ui.me/components/hovercard), [Tooltip](https://moonlit-ui.me/components/tooltip), [Drawer](https://moonlit-ui.me/components/drawer), [Lightbox](https://moonlit-ui.me/components/lightbox).

**Layout and surfaces:** [Card](https://moonlit-ui.me/components/card), [Accordion](https://moonlit-ui.me/components/accordion), [Resizable](https://moonlit-ui.me/components/resizable), [Carousel](https://moonlit-ui.me/components/carousel), [Sortable list](https://moonlit-ui.me/components/sortable).

**Data display:** [Data table](https://moonlit-ui.me/components/table), [Filter bar](https://moonlit-ui.me/components/filters), [Line chart](https://moonlit-ui.me/components/chart), [Stat](https://moonlit-ui.me/components/stat), [Activity heatmap](https://moonlit-ui.me/components/heatmap), [Activity timeline](https://moonlit-ui.me/components/timeline), [Image comparison](https://moonlit-ui.me/components/compare), [Avatar](https://moonlit-ui.me/components/avatar), [Shortcut keys](https://moonlit-ui.me/components/kbd).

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
