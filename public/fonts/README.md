# Xila web typography

The site uses two faces (decision record 0023). `fonts.css` declares them and references only the local files of this directory.

| File                      | Face                                            | Source                                                                                                       | License              |
| ------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------- |
| `Montserrat-normal.woff2` | Montserrat 9.000, weight axis 400 to 700        | `fonts/Montserrat-Variable.ttf` of `xila-project/brand`, commit `11911cf`                                    | `OFL-Montserrat.txt` |
| `Montserrat-italic.woff2` | Montserrat 9.000 italic, weight axis 400 to 700 | `fonts/Montserrat-Italic-Variable.ttf` of `xila-project/brand`, commit `11911cf`                             | `OFL-Montserrat.txt` |
| `GeistMono-normal.woff2`  | Geist Mono, weight 400                          | `files/geist-mono-latin-400-normal.woff2` of the npm package `@fontsource/geist-mono` 5.3.1, without changes | `OFL-GeistMono.txt`  |

Montserrat is the text face: Regular 400 for text, Medium 500 for controls, SemiBold 600 for headings and Bold 700 for emphasis. Geist Mono is the face of code and of measured values. Geist Mono ships at weight 400 only, so the browser synthesizes bold code.

The Montserrat files keep the Latin characters only, the weight range 400 to 700 and the default OpenType features, without hinting. The normal file is 30,604 bytes and the italic file is 32,052 bytes. The full variable fonts are 211 KiB and 225 KiB. The site is in English, so the other scripts are not necessary. Generate the files again with `fontTools` (Python) from a checkout of the brand repository:

```sh
UNICODES="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2248,U+2264-2265,U+FEFF,U+FFFD"
for pair in Montserrat-Variable:normal Montserrat-Italic-Variable:italic; do
  source=${pair%%:*}
  style=${pair##*:}
  fonttools varLib.instancer "brand/fonts/$source.ttf" wght=400:700 \
    -o "scratch-$style.ttf"
  pyftsubset "scratch-$style.ttf" --unicodes="$UNICODES" \
    --no-hinting --desubroutinize --flavor=woff2 \
    --output-file="public/fonts/Montserrat-$style.woff2"
done
```

Do not fetch fonts from a remote service during a build or in a page. Record the commit or the package version of every new import in this file.
