# Pilates pre-order site

Waitlist page for the Pilates-at-home kit. **Mat & Muse** is a working name: change it in `public/index.html` and `public/privacy.html`.
Temporarily served on wardrobery.com; it moves to its own domain later.

- Static page: `public/` (index, styles, script, privacy)
- Sign-ups: `functions/api/signup.js` saves each one to the Cloudflare KV namespace `SIGNUPS`
- Export: open `/api/export?token=<EXPORT_TOKEN>` to download every sign-up as CSV
- Meta Pixel: set `META_PIXEL_ID` at the top of `main.js`
- Ad links: add `?utm_source=meta&utm_campaign=<name>&utm_content=<ad>` and the tags are saved with each sign-up

## Run locally

```sh
echo "EXPORT_TOKEN=local-test-token" > .dev.vars
npx wrangler pages dev
```

## Hosting

- **Page:** GitHub Pages at https://wardrobery.com (www redirects). Every push that changes `public/` republishes it.
- **Sign-up service:** Cloudflare Pages project `pilates-site` (https://pilates-site-76o.pages.dev). After changing `functions/`, run `npx wrangler pages deploy`.
- **DNS (Cloudflare, DNS only):** four A records for `@` → 185.199.108–111.153, CNAME `www` → ashita-bansal.github.io.
- **Moving to the brand's own domain later:** add the same records on the new domain, change the custom domain in the repo's Pages settings, and add the new address to `ORIGINS` in `functions/api/signup.js`.
