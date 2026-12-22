# Kharcha web app

The web app and the Android app are the same project. Files ending in `.web.ts(x)` are the browser versions of parts that differ (storage, dates, photo, scanner, text fitting).

- `npm run build:web` makes the finished site in `dist/`
- `npm run serve:web` opens it on this computer at http://localhost:4173

## Live address

https://kharcha-topaz.vercel.app (Vercel project `kharcha`)

`npm run deploy:web` builds the site and publishes the update there.

## Putting it somewhere else

Upload the contents of `dist/` to any static host. It must be:

- on **https** (offline use and the camera need it)
- at the **root** of a domain, not in a subfolder

`dist/` already has the rules that make invite links (`/j/CODE`) work on Netlify, Cloudflare Pages and Vercel. On another host, send unknown paths to `index.html`.

Pick the address before people start using it. Data is saved per address, so moving to a new one starts everybody from zero.

## Installing on iPhone

Open the address in Safari, tap Share, then Add to Home Screen. Set up from the Home Screen icon, because Safari and the installed app keep separate data.

## Updates

Upload a new `dist/`. Phones fetch it in the background and show it the next time the app is opened. Saved data stays.
