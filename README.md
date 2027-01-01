# Alex Sindhwani portfolio

A static site with no backend and no build step. `index.html` is the whole page, and the other files load from it.

## What's in here

- `index.html`: the page and its copy
- `support.js`: the small runtime that turns `index.html` into the live page
- `printer-scene.js`: the 3D printer and the objects on the bed
- `profile-pass.js`, `skills-board.js`, `opl-dashboard.js`: the boarding pass, the skills board and the OPL dashboard
- `ballthrow-model.js`: the 3D model on the ballThrow page (`assets/ballthrow-loop.glb.gz`)
- `assets/fonts/`: Geist, the font on the ballThrow page
- `ballthrow-media.js`, `media-gallery.js`: the ballThrow clips, linked from Cloudflare R2, and the row that shows them
- `assets/`: photos, decks, case packets, the tab icon and the link preview image
- `stickers/`: the stickers on the printer

It loads React, three.js and Babel from unpkg.com, and its fonts from Google Fonts.

## Run it on your computer

Opening `index.html` straight from the folder won't work, because browsers block the 3D files that way. Run a tiny server instead:

```
cd alex-portfolio
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Put it online with Vercel

1. Push this folder to a new GitHub repo.
2. In Vercel, choose Add New, then Project, and import the repo.
3. Set the Framework Preset to Other. Leave the build command and output directory empty.
4. Deploy. Every push to `main` goes live after that.

## Custom domain

In the Vercel project, open Settings, then Domains, and add your domain. Once it's live, change the `og:image` line in `index.html` to the full address, for example `https://alexsindhwani.ca/assets/og-image.jpg`. LinkedIn only shows the preview image when the address is complete.
# port
