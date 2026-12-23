# Coral Repository Publishing Example

This example layout shows how a team keeps `.coral` diagram sources,
deterministically rendered `.svg` files, and a publish manifest in version
control so documentation readers never need Coral installed.

## Layout

- [diagrams/order-flow.coral](diagrams/order-flow.coral): Authored diagram
  source with pinned core services.
- [diagrams/order-flow.svg](diagrams/order-flow.svg): Reproducible SVG rendered
  by `coral publish`.
- [diagrams/coral-manifest.json](diagrams/coral-manifest.json): SHA-256 manifest
  tracking sources and outputs for staleness and orphan detection.
- [docs/architecture.md](docs/architecture.md): Documentation page linking the
  committed SVG with descriptive alt text and an adjacent `.coral` source link.
- [workflows/coral-diagrams.yml](workflows/coral-diagrams.yml): Ready-to-copy
  GitHub Actions workflow (copy to `.github/workflows/coral-diagrams.yml` in
  your repository).

## Local workflow

Re-render all diagrams and refresh the manifest after editing a `.coral` file:

```sh
npx -y --package=@coral-viz/render@0.2.23 -- coral publish diagrams \
  --style anemone \
  --manifest diagrams/coral-manifest.json
```

Verify locally that every committed SVG and manifest entry is up to date with
zero stale, missing, invalid, or orphaned artifacts:

```sh
npx -y --package=@coral-viz/render@0.2.23 -- coral publish diagrams \
  --style anemone \
  --manifest diagrams/coral-manifest.json \
  --check --prune-check
```

## CI workflow

Copy [workflows/coral-diagrams.yml](workflows/coral-diagrams.yml) to
`.github/workflows/coral-diagrams.yml` in your repository. On every push and
pull request, the action verifies committed SVGs against `.coral` sources and
writes an anchor-aligned visual diff summary to the workflow job summary (and
a sticky PR comment when token permissions allow; fork PRs degrade gracefully).
