# Coral Website

Standalone static website for [Coral](https://github.com/coreyt/coral), built with zero-framework Vite and modular ES modules.

This directory is intentionally self-contained so it can be forked cleanly into its own repository without untangling monorepo internals. All diagram assets are generated via the published `@coral-viz/render` CLI (`coral render`).

## Commands

Run commands from the `website/` directory:

```bash
# Start local dev server
npm run dev

# Regenerate SVG diagrams from src/data/samples.js using the Coral CLI
npm run generate:diagrams

# Build static production output into website/dist/
npm run build

# Preview the production build locally
npm run preview

# Run Playwright smoke & interaction tests against the built site
npm run test:smoke
```

## Forking Into a Standalone Repository

When ready to move the website into its own repository:

```bash
git subtree split --prefix=website -b coral-website
```

Then run `npm install && npm run build` inside the new repository.
