/**
 * Import treści z WordPressa (korpus.com.pl) do Strapi nowego serwisu.
 *
 * Co przenosi: kategorie (z hierarchią), strony (pod tymi samymi ścieżkami), wpisy blogowe
 * (adres /blog/rrrr/mm/dd/slug, data, kategorie, obraz wyróżniający) oraz wszystkie obrazy
 * i pliki z /wp-content/uploads użyte w treści — pobierane i wgrywane do biblioteki mediów Strapi.
 *
 * Treść bierzemy z wyrenderowanej strony (WPBakery zamienia shortcody na HTML), czyścimy z
 * klas motywu Bridge, skryptów (np. widżet Bookero) i pustych odstępów.
 *
 * Skrypt jest idempotentny: istniejące strony (po ścieżce), wpisy (po slugu i dacie)
 * i kategorie (po slugu) są aktualizowane, a pobrane media zapamiętywane w .media-map.json.
 *
 * Uruchomienie (z maszyny, która widzi korpus.com.pl i Strapi):
 *   npm install
 *   STRAPI_URL=https://cms.korpus.com.pl STRAPI_TOKEN=... node import.mjs [--wp https://korpus.com.pl]
 *     [--only categories,pages,posts] [--limit 5] [--dry-run]
 */
import fs from "node:fs";
import path from "node:path";
import * as cheerio from "cheerio";
import sanitizeHtml from "sanitize-html";

const args = process.argv.slice(2);
const arg = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : def;
};
const WP = (arg("wp", process.env.WP_URL || "https://korpus.com.pl")).replace(/\/$/, "");
const STRAPI = (process.env.STRAPI_URL || "http://localhost:1337").replace(/\/$/, "");
const TOKEN = process.env.STRAPI_TOKEN;
const ONLY = (arg("only", "categories,pages,posts")).split(",");
const LIMIT = Number(arg("limit", "0")) || Infinity;
const DRY = args.includes("--dry-run");
const WP_HOST = new URL(WP).host;
const MAP_FILE = path.join(import.meta.dirname, ".media-map.json");

if (!TOKEN && !DRY) {
  console.error("Ustaw STRAPI_TOKEN (token API typu Full access z panelu Strapi).");
  process.exit(1);
}

const mediaMap = fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, "utf8")) : {};
const saveMap = () => fs.writeFileSync(MAP_FILE, JSON.stringify(mediaMap, null, 1));
const stats = { categories: 0, pages: 0, posts: 0, media: 0, mediaFailed: 0 };

// ---------- WordPress ----------

async function wpJsonAll(endpoint, fields) {
  const out = [];
  for (let page = 1; ; page++) {
    const sep = endpoint.includes("?") ? "&" : "?";
    const res = await fetch(`${WP}/wp-json/wp/v2/${endpoint}${sep}per_page=100&page=${page}&_fields=${fields}`);
    if (res.status === 400) break; // poza zakresem stron
    if (!res.ok) throw new Error(`WP ${endpoint} HTTP ${res.status}`);
    const data = await res.json();
    out.push(...data);
    const totalPages = Number(res.headers.get("x-wp-totalpages") || 1);
    if (page >= totalPages) break;
  }
  return out;
}

async function wpMediaUrl(id) {
  if (!id) return null;
  const res = await fetch(`${WP}/wp-json/wp/v2/media/${id}?_fields=source_url,alt_text`);
  if (!res.ok) return null;
  const m = await res.json();
  return { url: m.source_url, alt: m.alt_text || "" };
}

const decode = (s) => cheerio.load(`<p>${s ?? ""}</p>`)("p").text().trim();

// ---------- Strapi ----------

async function strapi(method, pathAndQuery, body) {
  if (DRY && method !== "GET") return { data: { documentId: "dry-run", id: 0 } };
  const res = await fetch(`${STRAPI}/api${pathAndQuery}`, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Strapi ${method} ${pathAndQuery} → ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

async function findOne(collection, filters) {
  const q = Object.entries(filters)
    .map(([k, v]) => `filters${k}=${encodeURIComponent(v)}`)
    .join("&");
  const res = await strapi("GET", `/${collection}?${q}&status=draft&pagination[pageSize]=1`);
  return res?.data?.[0] ?? null;
}

async function upsert(collection, filters, data, publish = true) {
  const existing = DRY ? null : await findOne(collection, filters);
  const status = publish ? "?status=published" : "";
  if (existing) {
    return (await strapi("PUT", `/${collection}/${existing.documentId}${status}`, { data })).data;
  }
  return (await strapi("POST", `/${collection}${status}`, { data })).data;
}

/** Pobiera plik z WP i wgrywa do biblioteki mediów Strapi. Zwraca { id, url } albo null. */
async function importMedia(srcUrl, alt = "") {
  if (!srcUrl) return null;
  const key = srcUrl.split("?")[0];
  if (mediaMap[key]) return mediaMap[key];
  if (DRY) return { id: 0, url: key };
  try {
    const res = await fetch(key);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const form = new FormData();
    const name = decodeURIComponent(key.split("/").pop());
    form.append("files", blob, name);
    form.append("fileInfo", JSON.stringify({ name, alternativeText: alt || null }));
    const up = await fetch(`${STRAPI}/api/upload`, {
      method: "POST",
      headers: { Authorization: `Bearer ${TOKEN}` },
      body: form,
    });
    if (!up.ok) throw new Error(`upload HTTP ${up.status} ${(await up.text()).slice(0, 200)}`);
    const [file] = await up.json();
    mediaMap[key] = { id: file.id, url: file.url };
    saveMap();
    stats.media++;
    return mediaMap[key];
  } catch (e) {
    stats.mediaFailed++;
    console.warn(`  ! media ${key}: ${e.message}`);
    return null;
  }
}

/** Adres pliku w Strapi jako absolutny URL publicznego CMS (dla treści HTML). */
const publicMediaUrl = (url) =>
  url.startsWith("http") ? url : `${process.env.STRAPI_MEDIA_URL || STRAPI}${url}`;

// ---------- Czyszczenie HTML ----------

const isUpload = (u) => {
  try {
    const x = new URL(u, WP);
    return x.host === WP_HOST && x.pathname.includes("/wp-content/uploads/");
  } catch {
    return false;
  }
};

/** Największy wariant z srcset albo oryginał bez sufiksu -1024x768. */
function bestImageSrc($img) {
  const srcset = $img.attr("srcset") || $img.attr("data-srcset");
  if (srcset) {
    const best = srcset
      .split(",")
      .map((s) => s.trim().split(/\s+/))
      .map(([u, w]) => ({ u, w: parseInt(w, 10) || 0 }))
      .sort((a, b) => b.w - a.w)[0];
    if (best?.u) return best.u;
  }
  return $img.attr("data-src") || $img.attr("data-lazy-src") || $img.attr("src");
}

async function cleanContent(html) {
  const $ = cheerio.load(html, null, false);
  $("script, style, noscript, .vc_empty_space, .post_info, h2.entry_title, .date, .post_image, [id^=bookero]").remove();
  $("iframe").each((_, el) => {
    const $el = $(el);
    const real = $el.attr("data-src-cmplz") || $el.attr("data-src");
    if (real) $el.attr("src", real);
  });

  // Obrazy: pobierz do Strapi i podmień adresy
  for (const el of $("img").toArray()) {
    const $img = $(el);
    const src = bestImageSrc($img);
    if (src && isUpload(src)) {
      const m = await importMedia(new URL(src, WP).href, $img.attr("alt") || "");
      if (m) $img.attr("src", publicMediaUrl(m.url));
    } else if (src) {
      $img.attr("src", src);
    }
    $img.removeAttr("srcset").removeAttr("sizes").removeAttr("data-src").removeAttr("loading");
  }
  // Linki: pliki z uploads → Strapi, wewnętrzne → ścieżki względne
  for (const el of $("a[href]").toArray()) {
    const $a = $(el);
    const href = $a.attr("href");
    if (isUpload(href)) {
      const m = await importMedia(new URL(href, WP).href);
      if (m) $a.attr("href", publicMediaUrl(m.url));
    } else {
      try {
        const u = new URL(href, WP);
        if (u.host === WP_HOST) {
          $a.attr("href", (u.pathname.replace(/\/+$/, "") || "/") + u.search + u.hash);
        }
      } catch {
        /* zostaw */
      }
    }
  }

  const clean = sanitizeHtml($.html(), {
    allowedTags: [
      "h1", "h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "strong", "b", "em", "i", "u", "s",
      "blockquote", "ul", "ol", "li", "a", "img", "figure", "figcaption", "table", "thead",
      "tbody", "tfoot", "tr", "th", "td", "iframe", "span", "sup", "sub",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height"],
      iframe: ["src", "width", "height", "allowfullscreen", "title"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan"],
    },
    allowedIframeHostnames: ["www.youtube.com", "youtube.com", "www.youtube-nocookie.com", "www.google.com", "player.vimeo.com", "www.facebook.com"],
    exclusiveFilter: (frame) =>
      ["p", "span", "strong", "em", "i", "b", "h2", "h3", "h4"].includes(frame.tag) &&
      !frame.text.trim() &&
      !frame.mediaChildren?.length &&
      !/<(img|iframe|br)/.test(frame.text),
  });

  // Markdown traktuje wcięcia 4+ spacji jako kod — spłaszczamy białe znaki między tagami.
  return clean
    .replace(/ /g, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n")
    .replace(/>\s+</g, "><")
    .replace(/(<\/(p|h[1-6]|ul|ol|table|figure|blockquote|iframe)>)/g, "$1\n\n")
    .trim();
}

async function extract(link, selectors) {
  const res = await fetch(link);
  if (!res.ok) throw new Error(`HTTP ${res.status} ${link}`);
  const $ = cheerio.load(await res.text());
  for (const s of selectors) {
    const el = $(s).first();
    if (el.length) return el.html() ?? "";
  }
  return "";
}

const excerptFrom = (html, max = 280) => {
  const text = cheerio.load(`<div>${html}</div>`)("div").text().replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text;
};

// ---------- Import ----------

const categoryIdByWp = new Map();

async function importCategories() {
  const cats = await wpJsonAll("categories", "id,name,slug,parent,description");
  // Rodzice przed dziećmi
  const sorted = [];
  const visit = (c) => {
    if (sorted.includes(c)) return;
    const parent = cats.find((p) => p.id === c.parent);
    if (parent) visit(parent);
    sorted.push(c);
  };
  cats.forEach(visit);
  for (const c of sorted) {
    const data = {
      name: decode(c.name),
      slug: decodeURIComponent(c.slug),
      description: c.description || null,
      parent: c.parent ? categoryIdByWp.get(c.parent) ?? null : null,
    };
    const saved = await upsert("categories", { "[slug][$eq]": data.slug }, data, false);
    categoryIdByWp.set(c.id, saved.documentId);
    stats.categories++;
    console.log(`kategoria: ${data.name}`);
  }
}

async function ensureCategoryMap() {
  if (categoryIdByWp.size) return;
  const cats = await wpJsonAll("categories", "id,slug");
  for (const c of cats) {
    const found = await findOne("categories", { "[slug][$eq]": decodeURIComponent(c.slug) });
    if (found) categoryIdByWp.set(c.id, found.documentId);
  }
}

async function importPages() {
  const pages = (await wpJsonAll("pages", "id,slug,link,title,featured_media,status")).slice(0, LIMIT);
  const front = await fetch(`${WP}/wp-json/`).then((r) => r.json()).catch(() => ({}));
  for (const p of pages) {
    let pagePath = decodeURIComponent(new URL(p.link).pathname).replace(/^\/+|\/+$/g, "");
    if (!pagePath || p.link.replace(/\/$/, "") === (front.home || WP).replace(/\/$/, "")) {
      pagePath = "strona-glowna";
    }
    // Te adresy obsługuje nowy serwis (lista zapisów, blog) — treść zachowujemy jako szkic.
    const handledByApp = ["zapisy", "blog"].includes(pagePath);
    try {
      const raw = await extract(p.link, [".full_width_inner", ".container_inner.default_template_holder", ".content_inner"]);
      const content = await cleanContent(raw);
      const fm = await wpMediaUrl(p.featured_media);
      const cover = fm ? await importMedia(fm.url, fm.alt) : null;
      await upsert(
        "pages",
        { "[path][$eq]": pagePath },
        { title: decode(p.title.rendered), path: pagePath, content, cover: cover?.id ?? null },
        !handledByApp
      );
      stats.pages++;
      console.log(`strona: /${pagePath}${handledByApp ? " (szkic — adres obsługuje aplikacja)" : ""}`);
    } catch (e) {
      console.warn(`  ! strona ${p.link}: ${e.message}`);
    }
  }
}

async function importPosts() {
  await ensureCategoryMap();
  const posts = (await wpJsonAll("posts", "id,slug,link,date_gmt,title,categories,featured_media")).slice(0, LIMIT);
  for (const p of posts) {
    try {
      const raw = await extract(p.link, [".blog_single .post_text_inner", ".post_text_inner", ".post_content_holder"]);
      const content = await cleanContent(raw);
      const fm = await wpMediaUrl(p.featured_media);
      const cover = fm ? await importMedia(fm.url, fm.alt) : null;
      const slug = decodeURIComponent(p.slug);
      const date = `${p.date_gmt}Z`;
      await upsert(
        "posts",
        { "[slug][$eq]": slug, "[date][$eq]": new Date(date).toISOString() },
        {
          title: decode(p.title.rendered),
          slug,
          date,
          excerpt: excerptFrom(content),
          content,
          cover: cover?.id ?? null,
          categories: p.categories.map((id) => categoryIdByWp.get(id)).filter(Boolean),
        }
      );
      stats.posts++;
      console.log(`wpis: ${new URL(p.link).pathname}`);
    } catch (e) {
      console.warn(`  ! wpis ${p.link}: ${e.message}`);
    }
  }
}

console.log(`Import z ${WP} do ${STRAPI}${DRY ? " (dry-run)" : ""}`);
if (ONLY.includes("categories")) await importCategories();
if (ONLY.includes("pages")) await importPages();
if (ONLY.includes("posts")) await importPosts();
console.log("Gotowe:", stats);
