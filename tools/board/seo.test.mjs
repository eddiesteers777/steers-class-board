// Search tags (Dec 3, 2026): the sitemap, robots.txt and each page's robots/canonical tags must agree, and the landing page's
// title, description, social image and JSON-LD must be valid. No browser needed. node tools/board/seo.test.mjs
import fs from "node:fs"; import path from "node:path"; import assert from "node:assert/strict";
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../.."), ORIGIN = "https://anchorboard.web.app";
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error("FAIL", name); throw e; } };
const tag = (html, re) => (html.match(re) || [])[1];
const noindex = (html) => /<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html);
const canonical = (html) => tag(html, /<link\s+rel="canonical"\s+href="([^"]+)"/i);
const LANDING = ORIGIN + "/site/index.html";

const sm = read("sitemap.xml"), urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const fileOf = (u) => u.slice(ORIGIN.length).replace(/^\//, "") || "index.html";
const disallowed = read("robots.txt").split("\n").filter((l) => /^Disallow:/i.test(l)).map((l) => l.replace(/^Disallow:\s*/i, "").trim()).filter(Boolean);

t("sitemap: every URL is on the site, exists, appears once, has a real lastmod", () => {
    assert.ok(urls.length > 0 && new Set(urls).size === urls.length);
    for (const u of urls) { assert.ok(u.startsWith(ORIGIN + "/"), u); assert.ok(fs.existsSync(path.join(ROOT, fileOf(u))), "file for " + u); }
    const lm = [...sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]); assert.equal(lm.length, urls.length);
    lm.forEach((d) => assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d)), "lastmod " + d));
});
t("sitemap lists only pages that can be indexed: no noindex, canonical to itself, not blocked in robots.txt", () => {
    for (const u of urls) {
        const html = read(fileOf(u));
        assert.ok(!noindex(html), u + " is noindex but listed");
        assert.equal(canonical(html), u, u + " canonical");
        assert.ok(!disallowed.some((d) => ("/" + fileOf(u)).startsWith(d)), u + " is disallowed in robots.txt");
    }
});
t("sitemap never lists the dashboard, the sign-in pages or the /site/ duplicate", () => {
    for (const bad of [ORIGIN + "/", ORIGIN + "/home.html", ORIGIN + "/login.html", ORIGIN + "/site/", ORIGIN + "/site"]) assert.ok(!urls.includes(bad), bad);
});
t("sign-in pages are noindex (login and home)", () => { assert.ok(noindex(read("login.html"))); assert.ok(noindex(read("home.html"))); });
t("robots.txt does not block the pages that carry noindex (Google can only read a noindex it may crawl)", () => {
    for (const p of ["/home.html", "/site/index.html"]) assert.ok(!disallowed.some((d) => p.startsWith(d)), p);
});

t("hosting: only the duplicate host (steers-class-board.web.app) sends noindex; anchorboard.web.app never does", () => {
    const hosting = JSON.parse(read("firebase.json")).hosting, has = (h) => (h.headers || []).some((x) => (x.headers || []).some((y) => /x-robots-tag/i.test(y.key) && /noindex/i.test(y.value)));
    assert.equal(has(hosting.find((h) => h.site === "anchorboard")), false);
    assert.equal(has(hosting.find((h) => h.site === "steers-class-board")), true);
});

const L = read("site/index.html");
t("landing: canonical and og:url are the one absolute URL", () => {
    assert.equal(canonical(L), LANDING); assert.equal(tag(L, /<meta\s+property="og:url"\s+content="([^"]+)"/i), LANDING);
});
t("landing: it is in the sitemap exactly when it is not noindex (the trademark and domain gate)", () => {
    assert.equal(urls.includes(LANDING), !noindex(L), noindex(L) ? "noindex page must not be in the sitemap" : "an indexable landing page belongs in the sitemap");
});
t("landing: title (60 or fewer) and description (160 or fewer) are set for teachers", () => {
    const title = tag(L, /<title>([^<]+)<\/title>/), desc = tag(L, /<meta\s+name="description"\s+content="([^"]+)"/);
    assert.ok(title.length <= 60, title.length + " characters"); assert.ok(desc.length <= 160, desc.length + " characters");
    assert.match(title, /Anchor Board/); assert.match(title + desc, /math/i);
    assert.equal(tag(L, /<meta\s+property="og:title"\s+content="([^"]+)"/), title);
});
t("landing: social image is absolute, exists, and has its size and description", () => {
    const img = tag(L, /<meta\s+property="og:image"\s+content="([^"]+)"/); assert.ok(img.startsWith(ORIGIN + "/"), img);
    assert.ok(fs.existsSync(path.join(ROOT, img.slice(ORIGIN.length + 1))), "image file " + img);
    assert.ok(tag(L, /og:image:width"\s+content="(\d+)"/) && tag(L, /og:image:height"\s+content="(\d+)"/) && tag(L, /og:image:alt"\s+content="([^"]+)"/));
    assert.equal(tag(L, /<meta\s+name="twitter:card"\s+content="([^"]+)"/), "summary_large_image");
});
t("landing: SoftwareApplication JSON-LD parses, is free, and names no person or fake rating", () => {
    const raw = tag(L, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/); const j = JSON.parse(raw);
    assert.equal(j["@type"], "SoftwareApplication"); assert.equal(j.name, "Anchor Board"); assert.equal(j.url, LANDING);
    assert.equal(j.applicationCategory, "EducationalApplication"); assert.equal(j.offers.price, "0"); assert.equal(j.offers.priceCurrency, "USD");
    assert.ok(!("aggregateRating" in j) && !("review" in j) && !("creator" in j) && !("author" in j));
    assert.ok(j.image.startsWith(ORIGIN + "/"));
});
console.log("seo: " + n + " checks passed");
