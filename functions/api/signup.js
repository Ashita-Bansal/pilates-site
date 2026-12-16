// POST /api/signup — saves one waitlist sign-up into the SIGNUPS KV namespace.
const FIELDS = { name: 80, email: 120, phone: 20, city: 60, experience: 40, price: 40,
  utm_source: 100, utm_medium: 100, utm_campaign: 150, utm_content: 150, utm_term: 100, fbclid: 300, page: 100 };

// Pages allowed to send sign-ups here (the page itself is served by GitHub Pages).
const ORIGINS = ["https://wardrobery.com", "https://www.wardrobery.com", "https://ashita-bansal.github.io",
  "http://localhost:8788"];


function corsFor(request) {
  const origin = request.headers.get("origin") || "";
  const ok = ORIGINS.includes(origin) || /^https:\/\/([a-z0-9-]+\.)?pilates-site-76o\.pages\.dev$/.test(origin);
  return ok ? { "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS",
    "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "origin" } : {};
}

export async function onRequestOptions({ request }) {
  return new Response(null, { status: 204, headers: corsFor(request) });
}

export async function onRequestPost({ request, env }) {
  const cors = corsFor(request);
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...cors } });
  if (!env.SIGNUPS) return json({ error: "Sign-ups are not set up yet." }, 503);

  let input;
  try { input = await request.json(); } catch { return json({ error: "Bad request." }, 400); }

  // Bots fill the hidden field; pretend it worked.
  if (input.company) return json({ ok: true });

  const row = {};
  for (const [k, max] of Object.entries(FIELDS)) {
    row[k] = typeof input[k] === "string" ? input[k].trim().slice(0, max) : "";
  }
  row.email = row.email.toLowerCase();
  if (!row.name) return json({ error: "Please add your name." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) return json({ error: "Please check your email address." }, 400);
  if (input.consent !== true) return json({ error: "Please tick the consent box." }, 400);

  const key = "signup:" + row.email;
  if (await env.SIGNUPS.get(key)) return json({ ok: true, duplicate: true });

  row.consent = true;
  row.created_at = new Date().toISOString();
  row.country = request.cf?.country || "";
  await env.SIGNUPS.put(key, JSON.stringify(row));
  return json({ ok: true });
}
