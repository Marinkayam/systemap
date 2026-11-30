<h1 align="center">systemap</h1>

<p align="center">
  <b>Your component library, built from your code.</b><br>
  One command in a React project, and you get a live design system you can browse, play with and share:<br>
  foundations, components, patterns, a playground for every prop, and a health report. No stories to write.
</p>

```bash
npx github:Marinkayam/systemap
```

---

## Who it's for

**Designers who work in code.** Your tokens, components and patterns already live in the repo, but there is no
place to *see* them: every variant side by side, every state, where each piece is used, and where the system is
drifting. Storybook can do some of that, but someone has to write and maintain a story for every component.

systemap reads the code itself. Nothing to write, nothing to keep in sync: change a component and the library
updates.

## What you get

- **Foundations**: every token from your CSS (`@theme` blocks and `:root` variables), grouped into colours,
  typography, radius, shadows, spacing and motion. Each one shows its value, what it resolves to, its note from the
  CSS comment, and how many times the project uses it.
- **Components and patterns**: every component your library exports, rendered live from your source with your own
  styles. Components that build on two or more other components are listed as patterns.
- **A page per component**:
  - **Playground**: change every option (variant, size, booleans, text) and copy the exact JSX.
  - **Variants**: every value of every option, side by side, as a matrix when there are two.
  - **Props**: types, defaults and the descriptions from your JSDoc.
  - **Tokens**: the design tokens the component uses.
  - **States**: the hover, focus, disabled, `aria-*` and `data-*` styles declared in the code.
  - **Hard-coded values**: hex colours, default palette colours, arbitrary values and inline styles that bypass
    your tokens, with line numbers.
  - **Relations**: which components it is built from, and which ones use it.
  - **Usage**: how often it appears in the product, by area and by file.
- **Health**: one score for the whole system, plus the lists behind it: hard-coded values, unused tokens, unused
  components.
- **Preview settings**: white, tinted or dark background, and LTR or RTL.

## How it works

1. **Scan.** systemap finds your component folders (`components/ui`, `components/ds`, `packages/*/src/components`,
   …) and your token CSS. It reads every component's props with the TypeScript compiler: union types become
   options, booleans become toggles, and defaults come from your destructuring (`variant = "primary"`). It works
   with `cva` variants and with plain prop unions alike.
2. **Sample.** Required props get believable sample values made from their types (a list of three items for an
   array of objects, a label for a string), so most components render without any setup.
3. **Render.** A local Vite server loads your real components with your project's own React, CSS pipeline
   (Tailwind, PostCSS) and path aliases. Next.js imports (`next/link`, `next/image`, `next/navigation`) get
   lightweight stand-ins.
4. **Watch.** Change a component or a token and the library rescans and reloads.

Your project is never modified.

## Commands

Until systemap is on npm, write `npx github:Marinkayam/systemap` where it says `npx systemap`.

```bash
npx systemap                 # open the live library (default port 6060)
npx systemap build           # write a static site to systemap-dist/ to share (Vercel, Netlify, Pages)
npx systemap init            # write systemap.config.json with what was found
npx systemap scan            # print the scan as JSON
```

Pass a path to run it on another folder: `npx systemap ../my-app`.

## Configuration

Everything is detected. When a guess is wrong, `systemap.config.json` at the project root sets it:

```json
{
  "name": "Acme",
  "components": ["src/components/ui", "src/components/patterns"],
  "css": ["src/styles/tokens.css"],
  "usage": ["src", "apps"],
  "dir": "ltr",
  "patterns": ["DataTable"],
  "ignore": ["legacy/"],
  "examples": {
    "Tabs": { "items": [{ "id": "a", "label": "Overview" }, { "id": "b", "label": "Activity" }] }
  }
}
```

`examples` holds props for components that need real data to render. A component that can't render, or renders
nothing, says so on its page and names the key to add.

Add `systemap-ignore` in a comment on a line to accept an intentional hard-coded value.

## Requirements

- A React project with its dependencies installed (`react` and `react-dom` are used from your project).
- Node 20 or later.
- TypeScript is recommended: props and variants come from your types. Plain JSX components still render.

## Status

Early. Tested on Tailwind v4 projects (Vite and Next.js). Vue, Svelte and CSS-in-JS are not supported yet.
Ideas and issues are welcome.

## License

MIT
