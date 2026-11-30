<h1 align="center">systemap</h1>

<p align="center">
  <b>Your component library, built from your code.</b><br>
  Run one command in a React project and get a live design system you can browse, play with and share.<br>
  No stories to write. Nothing to keep in sync.
</p>

<p align="center">
  <a href="#try-it-in-one-minute"><b>Try it</b></a>
  &nbsp;·&nbsp; <a href="#a-tour">A tour</a>
  &nbsp;·&nbsp; <a href="#how-it-works">How it works</a>
  &nbsp;·&nbsp; <a href="#configuration">Configuration</a>
  &nbsp;·&nbsp; <a href="#questions">Questions</a>
</p>

![The systemap overview of an example design system: the main finding, the numbers, the palette, the most used components and what needs attention](docs/overview.jpg)

---

## What it is

You design in code. Your tokens live in a CSS file, your components in a folder, and your patterns are built from
both. But there is no place to **see** all of it: every variant side by side, every state, which tokens a component
uses, where it appears in the product, and where the system is drifting.

**systemap** reads your project and opens that place:

- **Foundations:** your colours, type, radius, shadows, spacing and motion, straight from your CSS.
- **Components and patterns:** every component, rendered live with your own styles.
- **A playground for every prop:** change any option and copy the exact JSX.
- **A health report:** hard-coded values, tokens nobody uses, components nobody renders.

It is for **designers who work in code**, and for the developers and design leads who work with them.

## Try it in one minute

In the root of a React project, with its dependencies installed:

```bash
npx github:Marinkayam/systemap
```

Then open **http://localhost:6060**. That's it.

- It finds your component folders and token CSS by itself.
- It never changes your project.
- It updates by itself when you change a component or a token.

**No project at hand?** The repository includes a small example design system, Pebble UI. Every screenshot here
comes from it:

```bash
git clone https://github.com/Marinkayam/systemap
cd systemap/example
npm install
npx github:Marinkayam/systemap
```

## A tour

<p align="center">
  <img src="docs/tour.gif" alt="A 15-second tour: the overview arrives, then the Button page; the playground switches variant, size, loading and background, and the tabs slide to Props and Usage" width="100%">
</p>

### Every component, on its own page

The component page opens on the **playground**: your real component on a stage, its props beside it. Options become
chips, booleans become switches, text becomes a field, and the JSX below updates as you go. Switch the background
(white, grid, dark) and the direction (LTR, RTL) to see it the way your product shows it.

![The Alert component in the playground, set to its warning tone with a custom title, and the JSX for it](docs/playground.jpg)

### Every variant, side by side

Under the playground, **every value of every option** is rendered from the source. Two options become a matrix
(variant × size), and every boolean shows off and on.

![The Button variants: a matrix of four variants by three sizes, then loading and block on and off](docs/variants.jpg)

### Props, tokens, states, usage

The tabs hold everything else you'd otherwise dig through the code for:

| Props | Hard-coded values |
| --- | --- |
| ![The Props tab: each prop with its type, default and description](docs/props.jpg) | ![The Hard-coded tab: each value that bypasses the tokens, with its line](docs/hard-coded.jpg) |
| Types, defaults and your JSDoc descriptions. | Hex colours, palette colours, arbitrary values and inline styles that bypass your tokens, with line numbers. |

- **Tokens:** which design tokens the component uses, and how often.
- **States:** the hover, focus, disabled, `aria-*` and `data-*` styles declared in the code.
- **Usage:** where the component appears in the product, by area and by file, and which library components it is built from and used inside.

### Foundations

| Colours | Typography |
| --- | --- |
| ![Colour tokens grouped into families, each with a strip of its colours](docs/colors.jpg) | ![Type families and the type scale, each with a live sample](docs/typography.jpg) |
| Every colour token, grouped by family, with how often it is used. | Families and the type scale, each set in itself. |

Click any token for its page: its value, what it resolves to, its Tailwind class, where it is defined, other values
under themes, and the components that use it.

### Health

One score for the whole system, and the lists behind it: which components carry hard-coded values, which tokens are
defined but never used, and which components are exported but never rendered.

![The health report: the score, three numbers, and the components with hard-coded values with examples of each](docs/health.jpg)

### Find anything

Press <kbd>⌘</kbd> <kbd>K</kbd> to jump to a component, a pattern or a token.

| Search | On a phone |
| --- | --- |
| ![Searching for "ca" lists Card, StatCard and two tokens](docs/search.jpg) | <img src="docs/phone.jpg" alt="The Button page on a phone" width="300"> |

## How it works

1. **Scan.** systemap finds your component folders (`components/ui`, `components/ds`, `packages/*/src/components`,
   …) and the CSS files that define tokens (`@theme` blocks and `:root` variables). It reads every component's props
   with the TypeScript compiler: union types become options, booleans become switches, and defaults come from your
   code (`variant = "primary"`). It works with `cva` and with plain prop types alike.
2. **Fill in.** Required props get believable sample values made from their types (three items for a list, a label
   for a string), so most components render with no setup at all.
3. **Render.** A local server loads your real components with your project's own React, CSS (Tailwind v4 or
   PostCSS) and path aliases. In Next.js projects, `next/link`, `next/image` and `next/navigation` get lightweight
   stand-ins.
4. **Watch.** Save a component or a token and the library rescans and reloads.

**Patterns** are found the same way: a component built from two or more other library components is listed as a
pattern.

Nothing leaves your machine. There is no account, no upload and no telemetry.

## Commands

```bash
npx github:Marinkayam/systemap                  # open the live library on port 6060
npx github:Marinkayam/systemap build            # write a static site to systemap-dist/ to share
npx github:Marinkayam/systemap init             # write systemap.config.json with what was found
npx github:Marinkayam/systemap scan             # print everything it found as JSON
```

Add a path to run it on another folder (`npx github:Marinkayam/systemap ../my-app`) and `--port 7000` to change
the port.

**Share it with your team:** `build` writes a static site that you can put on Vercel, Netlify or GitHub Pages.

## Configuration

You usually need none. When a guess is wrong, add a `systemap.config.json` at the project root
(`npx github:Marinkayam/systemap init` writes one with what it found):

```json
{
  "name": "Pebble UI",
  "components": ["src/components/ui", "src/components/patterns"],
  "css": ["src/styles/tokens.css"],
  "usage": ["src", "apps"],
  "dir": "ltr",
  "patterns": ["DataTable"],
  "ignore": ["legacy/"],
  "examples": {
    "Tabs": {
      "items": [{ "id": "overview", "label": "Overview" }, { "id": "activity", "label": "Activity" }],
      "value": "overview"
    }
  }
}
```

| Key | What it does |
| --- | --- |
| `name` | The name shown in the sidebar. Defaults to your package name. |
| `components` | Folders that hold the library. |
| `css` | CSS files that define your tokens. |
| `usage` | Folders to count component usage in. |
| `dir` | `"rtl"` to preview right-to-left by default. |
| `patterns` | Components to list as patterns, by name or path. |
| `ignore` | Paths to leave out of the library. |
| `examples` | Props for components that need real data to render. |

A component that can't render, or renders nothing, says so on its page and names the `examples` key to add.

To accept an intentional hard-coded value, add `systemap-ignore` in a comment on that line.

## Questions

**Do I need Storybook?** No. systemap needs no stories and no setup. If you already have Storybook, they live side
by side.

**Does it change my code?** No. It reads your files and runs its own local server. Nothing is written to your
project unless you run `init` or `build`.

**What does it support?** React with TypeScript or JavaScript, Tailwind v4 on Vite or Next.js, and plain CSS
variables. Vue, Svelte and CSS-in-JS are not supported yet.

**A component shows "Can't render on its own".** It needs data or a parent (a provider, a router) to render. Give
it props under `examples` in `systemap.config.json`.

**What do I need installed?** Node 20 or later, and your project's own dependencies (systemap uses your `react`
and `react-dom`).

## Status

Early and moving fast. Issues and ideas are welcome.

## License

MIT
