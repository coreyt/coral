# Coral Starter Icon Packs

This directory holds the offline SVG sources, manifest, and license texts
for the curated starter icon packs bundled lazily in
`@coral-viz/diagram-editor`. Build and verification steps never make network
requests.

## Packs and licenses

- `k8s-cncf`: Kubernetes and cloud-native geometric primitives under
  [Apache-2.0.txt](Apache-2.0.txt).
- `cloud-generic`: Vendor-neutral cloud topology primitives under
  [CC0-1.0.txt](CC0-1.0.txt).
- `platform-primitives`: Platform engineering and DevOps primitives under
  [Apache-2.0.txt](Apache-2.0.txt).

## Trademark and non-endorsement notice

All icons in these packs are original, vendor-neutral geometric stroke
primitives authored offline for Coral. They do not bundle proprietary
vendor cloud icon sets, and inclusion of concepts such as Kubernetes or
Helm implies no affiliation with or endorsement by the Cloud Native
Computing Foundation (CNCF), the Linux Foundation, or any cloud provider.

## Regenerating packs

```bash
node scripts/build-starter-icon-packs.mjs
node scripts/build-starter-icon-packs.mjs --check
```
