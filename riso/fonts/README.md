# Fonts

All three families are under the SIL Open Font License, so they may be self-hosted and redistributed.
Never load them from Google Fonts or any other font CDN (privacy / GDPR, and robustness).

Expected files in this folder (names must match exactly, `riso.css` points at them):

| File | Family | Where to get it |
|---|---|---|
| `ArchivoBlack-Regular.ttf` | Archivo Black | included |
| `CourierPrime-Regular.ttf` | Courier Prime | https://fonts.google.com/specimen/Courier+Prime → "Get font" → "Download all" |
| `CourierPrime-Bold.ttf` | Courier Prime | same zip |
| `CourierPrime-Italic.ttf` | Courier Prime | same zip |
| `WorkSans-Regular.ttf` | Work Sans | https://fonts.google.com/specimen/Work+Sans → "Download all" → inside the zip, folder `static/` |
| `WorkSans-SemiBold.ttf` | Work Sans | same zip, `static/` |
| `WorkSans-Italic.ttf` | Work Sans | same zip, `static/` |

Also keep each family's `OFL.txt` (rename to `OFL-CourierPrime.txt`, `OFL-WorkSans.txt`).

If a file is missing, the page still works: each role has a fallback (Courier New, Impact, system sans-serif).
