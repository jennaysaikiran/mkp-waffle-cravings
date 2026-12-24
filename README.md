# MKP's Waffle Cravings website

- `npm run dev`: work on the site at http://localhost:4321
- `npm run build`: make the finished site in `dist/`, ready to upload to any static host

For launch, set the real domain first so search and sharing links are correct (PowerShell):
`$env:SITE_URL='https://your-domain'; npm run build`

## What to edit

- `src/data/site.ts`: phone, WhatsApp, Instagram, hours, address, map pin, opening notice. Anything set to `null` stays hidden.
- `src/data/menu.ts`: dishes, descriptions and prices. A price appears once it is a number.
- `src/assets/`: photos. Replace a file with the same name to swap a picture.
- `public/media/`: logo and the three videos (`hero.mp4`, `mobile.mp4`, `film.mp4`).

The current shop and food pictures are AI-generated placeholders. The videos are made from them by `tools/film`.
The music is original, composed in code by `tools/film/music.mjs` (run `node tools/film/music.mjs` to add it again after re-rendering a video).

Pushing to the `main` branch on GitHub publishes the site through `.github/workflows/deploy.yml` (GitHub Pages, source set to GitHub Actions).
