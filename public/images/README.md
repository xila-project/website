# Xila deployment artwork

The editable masters and export tooling live in [xila-project/brand](https://github.com/xila-project/brand).

Imported revision: `a9e95e72a1eca6d9b2d0f577095f4aebba721f14` (Monogram, identity version `2.0.0`).

Logo design by [Martin Legand](https://www.behance.net/martinlegand).

| File                        | Use                                                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `logo_light.svg`            | Black symbol for light backgrounds                                                                                    |
| `logo_dark.svg`             | White symbol for dark backgrounds                                                                                     |
| `logo_dark.png`             | White raster compatibility export                                                                                     |
| `xila-horizontal-ink.svg`   | Horizontal lockup (symbol and name) of the header in the light theme, from `assets/lockup/` at brand commit `11911cf` |
| `xila-horizontal-white.svg` | Horizontal lockup of the header in the dark theme, from `assets/lockup/` at brand commit `11911cf`                    |
| `favicon.svg`               | Ink symbol on a light tile, visible in either browser theme                                                           |
| `xila-social-1280x640.png`  | Share preview (`og:image`, `twitter:image`) of every Starlight page, set in `astro.config.mjs`                        |

These are local deployment copies. Preserve their public paths: external README files also reference them. Original artwork is archived with provenance in the brand repository.

The only change to either horizontal lockup is a hyphen in its `<title>` in place of the source em dash.

To update them, run the following from the website repository root with a checkout of the reviewed brand revision. The historical brand sync script targets the former VitePress layout; Astro publishes these files from `public/images/`:

```sh
cp /path/to/brand/integrations/website/images/logo_light.svg public/images/logo_light.svg
cp /path/to/brand/integrations/website/images/logo_dark.svg public/images/logo_dark.svg
cp /path/to/brand/integrations/website/images/logo_dark.png public/images/logo_dark.png
cp /path/to/brand/assets/favicon/favicon.svg public/images/favicon.svg
cp /path/to/brand/assets/lockup/xila-horizontal-ink.svg public/images/xila-horizontal-ink.svg
cp /path/to/brand/assets/lockup/xila-horizontal-white.svg public/images/xila-horizontal-white.svg
cp /path/to/brand/assets/social/xila-social-1280x640.png public/images/xila-social-1280x640.png
```

The share preview needs an absolute URL. If the file name changes, change `shareImage` in `astro.config.mjs` too.

Record the imported commit here, format changed text files, and run `npm run check` in the website checkout. Edit the master in brand rather than changing these copies. Website builds require no access to the brand repository.

## Board photograph

`nano-33-ble.jpg` is the [Arduino Nano 33 BLE photograph](https://github.com/arduino/docs-content/blob/38bd285cf3726438b95b5d9cdcff27980139b4d8/content/hardware/nano/boards/nano-33-ble/datasheet/assets/featured.jpg) by Arduino, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The file is an unmodified copy from the [media repository](https://github.com/xila-project/media/blob/c1be0ce5af2722fbfed65c9738ce888e49f493d4/assets/images/makerspace-bench/nano-33-ble.jpg).
