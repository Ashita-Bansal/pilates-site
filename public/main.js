// Meta Pixel: paste the pixel ID here once the ad account exists. Empty = no tracking.
const META_PIXEL_ID = "";
// Sign-ups are saved by a small Cloudflare service; the page itself is hosted on GitHub Pages.
const API = location.hostname.endsWith("pages.dev") || location.hostname === "localhost" ? "" : "https://pilates-site-76o.pages.dev";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

document.documentElement.classList.add("js");

(function () {
  // Keep ad-campaign tags (utm_*, fbclid) from the landing URL so each sign-up records where it came from.
  const params = new URLSearchParams(location.search);
  const tags = JSON.parse(sessionStorage.getItem("tags") || "{}");
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"].forEach((k) => { if (params.get(k)) tags[k] = params.get(k); });
  sessionStorage.setItem("tags", JSON.stringify(tags));

  if (META_PIXEL_ID) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    fbq("init", META_PIXEL_ID);
    fbq("track", "PageView");
  }

  async function send(payload) {
    const res = await fetch(API + "/api/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...payload, ...tags, page: location.pathname }),
    });
    const out = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(out.error || "Something went wrong. Please try again.");
    return out;
  }
  const show = (el, text, isErr) => { el.textContent = text; el.className = "msg " + (isErr ? "err" : "ok"); };

  // Step 2 form switches to "help us shape your kit" once the email is saved.
  const form = document.getElementById("signup");
  let joinedEmail = sessionStorage.getItem("joined") || "";
  function moreMode() {
    form.classList.add("more");
    form.querySelectorAll("[data-more]").forEach((el) => (el.textContent = el.dataset.more));
    form.querySelector("button").textContent = "Send my answers";
  }
  if (joinedEmail) moreMode();

  // Step 1: email only, in the hero.
  const quick = document.getElementById("quick");
  const done = document.querySelector(".quick-done");
  quick.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = quick.querySelector(".msg");
    const email = quick.email.value.trim();
    if (!EMAIL_RE.test(email)) return show(msg, "Please check your email address.", true);
    const btn = quick.querySelector("button");
    btn.disabled = true; btn.textContent = "Saving…";
    try {
      await send({ email, consent: true, company: quick.company.value, source_form: "hero" });
      joinedEmail = email.toLowerCase();
      sessionStorage.setItem("joined", joinedEmail);
      quick.hidden = true; done.hidden = false;
      moreMode();
      celebrate(done.querySelector(".tick-burst"));
      if (window.fbq) fbq("track", "Lead");
    } catch (err) {
      show(msg, err.message, true);
    } finally {
      btn.disabled = false; btn.textContent = "Reserve my kit";
    }
  });

  // Step 2 (or full sign-up if they skipped the hero).
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = form.querySelector(".msg");
    const data = Object.fromEntries(new FormData(form));
    const isMore = form.classList.contains("more");
    if (isMore) { data.email = joinedEmail; data.update = true; data.consent = true; }
    else {
      if (!EMAIL_RE.test((data.email || "").trim())) return show(msg, "Please check your email address.", true);
      if (!form.consent.checked) return show(msg, "Please tick the box so we can tell you about the launch.", true);
      data.consent = true;
    }
    data.source_form = isMore ? "details" : "join";
    const btn = form.querySelector("button");
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = "Saving…";
    try {
      const out = await send(data);
      if (!isMore) { joinedEmail = data.email.trim().toLowerCase(); sessionStorage.setItem("joined", joinedEmail); if (window.fbq) fbq("track", "Lead"); }
      form.reset();
      show(msg, isMore ? "Thank you! That really helps us build the right kit." : out.duplicate ? "You're already on the list. We'll be in touch soon." : "You're on the list! Watch your inbox for the week-one preview.");
      if (!isMore) moreMode();
      celebrate(btn);
    } catch (err) {
      show(msg, err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = form.classList.contains("more") ? "Send my answers" : label;
    }
  });

  // Small burst of brand-coloured dots on success.
  function celebrate(el) {
    if (reduceMotion || !el) return;
    const r = el.getBoundingClientRect();
    const colors = ["#c9867a", "#8a9a7b", "#d9a441", "#e9c9bd", "#9e5f55"];
    for (let i = 0; i < 22; i++) {
      const d = document.createElement("span");
      d.className = "burst-dot";
      const a = (Math.PI * 2 * i) / 22, dist = 50 + Math.random() * 60;
      d.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${colors[i % 5]};--dx:${Math.cos(a) * dist}px;--dy:${Math.sin(a) * dist}px`;
      document.body.appendChild(d);
      setTimeout(() => d.remove(), 1000);
    }
  }

  // Sticky "Reserve" button on phones: visible after the hero, hidden near the form.
  const sticky = document.querySelector(".sticky-cta");
  const heroVisible = { hero: true, join: false };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { heroVisible[en.target.dataset.watch] = en.isIntersecting; });
    sticky.classList.toggle("show", !heroVisible.hero && !heroVisible.join);
  });
  const hero = document.querySelector(".hero"); hero.dataset.watch = "hero"; io.observe(hero);
  const join = document.getElementById("join"); join.dataset.watch = "join"; io.observe(join);

  // Fade sections in as they scroll into view.
  const rev = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); rev.unobserve(en.target); } });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el, i) => { el.style.transitionDelay = (i % 3) * 80 + "ms"; rev.observe(el); });
})();
