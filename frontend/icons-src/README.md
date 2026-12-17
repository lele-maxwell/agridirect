# Icon sources

`icon.svg` is the rounded app icon (the leaf from the logo, white on dark green). `icon-full.svg` is the same with no rounded corners and a smaller leaf, for places that crop the icon themselves (Android "maskable" icons keep the leaf inside the middle 60%, and Apple rounds its own corners).

The PNGs in `public/icons/` are made from these two files. To make them again:

```sh
docker run --rm -v "$PWD":/w -w /w alpine:3.22 sh -c 'apk add --no-cache rsvg-convert >/dev/null && \
  rsvg-convert -w 192 -h 192 icons-src/icon.svg -o public/icons/icon-192.png && \
  rsvg-convert -w 512 -h 512 icons-src/icon.svg -o public/icons/icon-512.png && \
  rsvg-convert -w 512 -h 512 icons-src/icon-full.svg -o public/icons/icon-maskable-512.png && \
  rsvg-convert -w 180 -h 180 icons-src/icon-full.svg -o public/icons/apple-touch-icon.png && \
  rsvg-convert -w 32 -h 32 icons-src/icon.svg -o public/icons/favicon-32.png'
```
