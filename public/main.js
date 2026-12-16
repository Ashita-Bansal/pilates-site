// Meta Pixel: paste the pixel ID here once the ad account exists. Empty = no tracking.
const META_PIXEL_ID = "";
// Sign-ups are saved by a small Cloudflare service; the page itself is hosted on GitHub Pages.
const API = location.hostname.endsWith("pages.dev") || location.hostname === "localhost" ? "" : "https://pilates-site-76o.pages.dev";

(function () {
  // Keep ad-campaign tags (utm_*, fbclid) from the landing URL so each sign-up records where it came from.
  const params = new URLSearchParams(location.search);
  const tagKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
  const stored = JSON.parse(sessionStorage.getItem("tags") || "{}");
  tagKeys.forEach((k) => { if (params.get(k)) stored[k] = params.get(k); });
  sessionStorage.setItem("tags", JSON.stringify(stored));

  if (META_PIXEL_ID) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq("init", META_PIXEL_ID);
    fbq("track", "PageView");
  }

  const form = document.getElementById("signup");
  if (!form) return;
  const msg = form.querySelector(".msg");
  const btn = form.querySelector("button");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.className = "msg";
    const data = Object.fromEntries(new FormData(form));
    data.consent = form.consent.checked;

    if (!data.name.trim()) return show("Please add your name.", true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) return show("Please check your email address.", true);
    if (!data.consent) return show("Please tick the box so we can tell you about the launch.", true);

    btn.disabled = true;
    btn.textContent = "Saving…";
    try {
      const res = await fetch(API + "/api/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...data, ...JSON.parse(sessionStorage.getItem("tags") || "{}"), page: location.pathname }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error || "Something went wrong. Please try again.");
      form.reset();
      show(out.duplicate ? "You're already on the list. We'll be in touch soon." : "You're on the list! Watch your inbox for the week-one preview.");
      if (window.fbq) fbq("track", "Lead");
    } catch (err) {
      show(err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = "Reserve my spot";
    }
  });

  function show(text, isErr) {
    msg.textContent = text;
    msg.className = "msg " + (isErr ? "err" : "ok");
  }
})();
