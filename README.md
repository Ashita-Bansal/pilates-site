# Pilates pre-order site

Waitlist page for the Pilates-at-home kit. **Mat & Muse** is a working name: change it in `index.html` and `privacy.html`.
Temporarily served on wardrobery.com; it moves to its own domain later.

- Static page: `index.html`, `styles.css`, `main.js`, `privacy.html`
- Sign-ups: `functions/api/signup.js` saves each one to the Cloudflare KV namespace `SIGNUPS`
- Export: open `/api/export?token=<EXPORT_TOKEN>` to download every sign-up as CSV
- Meta Pixel: set `META_PIXEL_ID` at the top of `main.js`
- Ad links: add `?utm_source=meta&utm_campaign=<name>&utm_content=<ad>` and the tags are saved with each sign-up

## Run locally

```sh
echo "EXPORT_TOKEN=local-test-token" > .dev.vars
npx wrangler pages dev .
```

## Deploy

```sh
npx wrangler pages deploy .
```
