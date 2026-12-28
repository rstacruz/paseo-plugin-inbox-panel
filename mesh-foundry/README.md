# Mesh Foundry lab

Standalone lab for the Mesh Foundry avatar look, adapted from artefact-lab (`public/a/mesh-foundry/index.html`, commit 6537695). This copy adds eight palettes on top of the upstream twelve (Bright Red & Coral, Bright Orange & Amber, Charcoal & Ice and five more).

## Using it

Open `index.html` in a browser. The preview is sticky on wide screens; all controls sit beside it.

- **Field and palette**: switch between Drift and Facet, and preview/select any of the 20 palettes. Changing the seed resets manual tweaks.
- **Icon**: each seed also picks a Lucide icon — arbitrary shapes and every chess piece — drawn over the mesh in the palette's darkest stop, a dark colour in a compatible hue. Palette overrides recolour the icon; the seed picks its shape.
- **Parameters**: every parameter fed by the seed is exposed — `angle`, `p1`, `p2`, `p3`, `f1`, `f2`, `amp`, `shift`, `sharp`, `ridgePhase`, `flip`, `focusX` and `focusY`. Drag a slider or toggle `flip`; a reset button appears on any parameter you changed, and **Reset to seed** clears them all.
- **Outputs**: shape, PNG download and shelf tiles all use the current tweaks and icon. The caption marks a tweaked preview, and the download filename gains `-tweaked`.

## Shared core

The seed math lives in `../shared/mesh-foundry.ts` and is used directly by the sidebar's `client/mesh-avatar.ts`. `core.js` is transpiled from that file for this standalone page by `npm run lab:sync`; do not edit it by hand. `npm test` fails if `core.js` is stale.
