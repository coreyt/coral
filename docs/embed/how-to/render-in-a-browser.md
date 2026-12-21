# Render in an ordinary browser page

Use `@coral-viz/browser` when a page needs accessible SVG from Coral source
without React or editor integration.

The package accepts Coral source only. Import Mermaid, DOT, PlantUML, or GraphIR
through an explicit supported conversion first; this API does not accept their
text or GraphIR JSON directly. Source writers cover bounded subsets and can
refuse input; preserve the original document when conversion is unavailable.
Rendering makes no network request, and nothing scans the document or registers
an element automatically.

## Install the package

Use the verified 0.2.22 archive with the published Core dependency:

```sh
npm install @graph-ir/core@0.2.5 ./coral-viz-browser-0.2.22.tgz
```

The archive bundles its Coral language and render implementation. Use local
assets from the same verified package version.

## ES module

Bundle the package with your application and provide a target element whose id
is `diagram`:

<<< ../examples/browser-esm.mjs

`render` returns `svg`, diagnostics, authored GraphIR 4 `sourceGraph`, and
`graph`, a temporary GraphIR 3 display projection before layout. Layout produces
the SVG geometry. Keep the original source for editing and saving; neither a
display projection nor generated SVG replaces its authored meaning.

`renderTo` inserts accessible SVG into a shadow root on the target (or on a
`<span data-coral-surface>` child of a target that cannot have one), so page
CSS cannot restyle the diagram. The closed option set is `theme` (`light` or
`dark`), `style` (`lowfi`, `hifi`, or `anemone` / `ane`), `direction`
(`RIGHT`, `DOWN`, `LEFT`, or `UP`), and `title`; unknown options fail. The
default style is `lowfi`; the example explicitly selects `hifi`. Invalid
source is rejected with located diagnostics. Preserve rejected text for
correction.

## Plain-text and ASCII output

Call `await renderText(source, options)` from the ES module (or
`await Coral.renderText(source, options)` from the self-contained script) to
lay out saved Coral source as paginated US Letter or A4 ASCII documents
(`profile: 'document'`) or compact code comments (`profile: 'comment'`) across
all 13 notations. See the [Render API](../reference/render-api.md#character-output).

## Self-contained script

Copy the package's built IIFE to the shown local asset path (or another path
you control), then call the helpers explicitly:

<<< ../examples/browser-script.html

`scan()` processes each `[data-coral]` target once. `defineCustomElement()`
registers `<coral-diagram>` idempotently. The script adds only the `Coral`
global. Keep that asset version aligned with the installed package.

## Entry points and payload budgets (updated in 0.2.22)

Starting in Coral `0.2.22` (available once `0.2.22` is published), choose the
`@coral-viz/browser` entry point that matches your page budget (all ceilings
measured at gzip level 9):

| Entry point | Scope | Gzip-9 ceiling |
| --- | --- | --- |
| `@coral-viz/browser` (`.`) | Split ESM (added in `0.2.22`); lazy-loads ELK, Caveat, and `renderText` chunks | `<= 280 KiB` eager graph |
| `@coral-viz/browser/iife` (`./iife`) | Full zero-fetch `Coral` script with Caveat and `renderText` (`<= 855 KiB` tightened in `0.2.22`) | `<= 855 KiB` |
| `@coral-viz/browser/iife-modern` (`./iife-modern`) | Slim zero-fetch `Coral` script (added in `0.2.22`; Inter-only SVG, omits Caveat and `renderText`) | `<= 816 KiB` |
| `@coral-viz/browser/viewer` (`./viewer`) | Ultra-light viewer for pre-rendered Coral SVGs (added in `0.2.22`; zero ELK/parser/render/fonts) | `<= 15 KiB` |

For pages displaying CI-rendered SVGs (added in `0.2.22`), import
`mountCoralViewer`, `scanCoralViewers`, or `defineCoralViewerElement` from
`@coral-viz/browser/viewer`. The viewer mounts light/dark SVG pairs inside
isolated ShadowRoots, refuses unsafe SVG markup fail-closed, and supports
optional zoom controls and `.coral` source links without bundling layout code.

Reference owners: [Shared examples and editable
source](../../use/how-to/start-from-an-example.md), [Language Specification
1.4.0](../reference/language-specification-1.4.0.md), [Language evolution
policy](../../contribute/reference/language-evolution.md).

## Related

- [Embed Coral](../index.md)
- [Render API](../reference/render-api.md)
- [Render a diagram with the low-level packages](render-a-diagram.md)
- [Capability matrix](../../use/reference/capabilities.md)
