// GET /api/export?token=... — downloads every sign-up as CSV. EXPORT_TOKEN is a secret set in Cloudflare.
const COLS = ["created_at", "name", "email", "phone", "city", "experience", "price", "country",
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "page", "source_form", "updated_at"];

export async function onRequestGet({ request, env }) {
  const token = new URL(request.url).searchParams.get("token") || "";
  if (!env.EXPORT_TOKEN || !env.SIGNUPS || !(await same(token, env.EXPORT_TOKEN))) {
    return new Response("Not found", { status: 404 });
  }

  const rows = [];
  let cursor;
  do {
    const page = await env.SIGNUPS.list({ prefix: "signup:", cursor });
    const values = await Promise.all(page.keys.map((k) => env.SIGNUPS.get(k.name, "json")));
    rows.push(...values.filter(Boolean));
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  rows.sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  const cell = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const csv = [COLS.join(","), ...rows.map((r) => COLS.map((c) => cell(r[c])).join(","))].join("\n");

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="signups-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}

async function same(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", enc.encode(s))));
  const u = new Uint8Array(x), v = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < u.length; i++) diff |= u[i] ^ v[i];
  return diff === 0;
}
