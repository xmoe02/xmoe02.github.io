# Mishkat (مشكاة)

Prayer times, Quran, adhkar, tasbih and Qibla in English, Italian and Arabic. Plain HTML, CSS and JavaScript with no build step; it installs on a phone and works offline.

Serve the folder over HTTPS (or localhost). After changing any file, raise `V` in `sw.js` so installed copies update.

| File | What it holds |
|---|---|
| `app.js` | All screens and logic |
| `words.js` | Interface text in three languages, calculation methods, city aliases |
| `data/` | Quran, translations, adhkar, cities |

Sources: Quran text from quran-json (CC BY 4.0), open tanween marks converted to standard Unicode; Clear Quran by Talal Itani and the Italian of Hamza Roberto Piccardo via Tanzil.net / quran-api; Hisn al-Muslim (Hisn-Muslim-Json); city-timezones (MIT); Adhan (MIT); Amiri Quran font (OFL).
