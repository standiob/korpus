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
 *     [--only categories,pages,posts] [--limit 5] [--dry-run [--dump]]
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
  if (DRY && args.includes("--dump")) console.log(JSON.stringify(data, null, 1));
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

const normHost = (h) => h.toLowerCase().replace(/^www\./, "");
const isWpHost = (u) => normHost(u.host) === normHost(WP_HOST);

const isUpload = (u) => {
  try {
    const x = new URL(u, WP);
    return isWpHost(x) && x.pathname.includes("/wp-content/uploads/");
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
    if (best?.u) return unphoton(best.u);
  }
  return unphoton($img.attr("data-full-url") || $img.attr("data-src") || $img.attr("data-lazy-src") || $img.attr("data-lazyload") || $img.attr("src"));
}

/** Adres z CDN Jetpacka (i0–i3.wp.com/korpus.com.pl/...) → oryginał na stronie. */
const unphoton = (u) =>
  u?.replace(/^(https?:)?\/\/i\d\.wp\.com\/([^/?]+)(\/[^?]*)(\?.*)?$/, (_m, _p, host, rest) => `https://${host}${rest}`) ?? u;

const bgUrl = (style) => style?.match(/background(?:-image)?\s*:[^;]*url\(\s*['"]?([^'")]+)['"]?\s*\)/i)?.[1] ?? null;
const sizeless = (u) => u.split("?")[0].replace(/-\d+x\d+(\.\w+)$/, "$1");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * Shortcody, których WordPress nie wyrenderował (np. [vc_cta … btn_title="MAPA" btn_link="url:…"],
 * [nd_options_spacer …]): przyciski zamieniamy na link-przycisk, resztę usuwamy, zostawiając treść.
 */
function convertShortcodes(html) {
  return html.replace(
    /\[(\/?)([a-z][a-z0-9]*_[a-z0-9_]+|contact-form-7|bookero[\w-]*)((?:\s[^\]]*)?)\]/gi,
    (_m, closing, name, rawAttrs) => {
      if (closing) return "";
      const attrsText = rawAttrs.replace(/&#8221;|&#8243;|&#8220;|&quot;|[”″“„]/g, '"');
      const attrs = {};
      for (const [, k, v] of attrsText.matchAll(/([\w-]+)\s*=\s*"([^"]*)"/g)) attrs[k] = v;
      let out = "";
      if (/cta/i.test(name) && attrs.h2) out += `<h2>${esc(attrs.h2)}</h2>`;
      const title = attrs.btn_title || (/btn|button/i.test(name) ? attrs.title : null);
      const rawLink = attrs.btn_link || attrs.link || attrs.url || attrs.href;
      if (title && rawLink) {
        let href = rawLink;
        const m = rawLink.match(/(?:^|\|)url:([^|]*)/);
        if (m) href = m[1];
        try {
          href = decodeURIComponent(href);
        } catch {
          /* zostaw */
        }
        out += `<p><a class="qbutton" href="${esc(href)}">${esc(title)}</a></p>`;
      }
      return out;
    }
  );
}

const GALLERY = [
  ".qode-advanced-image-gallery", ".wpb_gallery", ".gallery", ".wpb_image_grid", ".gallery_holder",
  ".q_image_gallery", ".qode-image-gallery", ".qode_image_gallery_holder", ".qode_image_gallery_no_space", ".tiled-gallery", ".wp-block-gallery",
].join(", ");
const SLIDER = [".q_slider", "sr7-module", ".qode_slider", ".carousel.slide", ".rev_slider_wrapper", "rs-module-wrap", ".q_slider"].join(", ");
const BUTTON = "a.qbutton, a.vc_btn3, a.qode-btn, a.vc_general, .vc_btn3-container a, a.wp-block-button__link";

/** Przekształca znaczniki WPBakery/Bridge na proste klasy nowego serwisu (wp-row, wp-col-N, wp-gallery…). */
function restructure($) {
  const outermost = (sel) => $(sel).filter((_, el) => !$(el).parents(sel).length);

  // Slider (strona główna): pierwszy slajd jako duże zdjęcie z tytułem i przyciskami.
  outermost(SLIDER).each((_, el) => {
    const $s = $(el);
    // Slider Revolution 7: tło tylko w <noscript> albo na liście <image_lists> (pomijamy wersję mobilną).
    let src = $s.find("noscript").first().text().match(/src="([^"]+)"/)?.[1] || null;
    if (!src) {
      const listed = $s.find("image_lists img").toArray().map((n) => $(n).attr("data-src")).filter(Boolean);
      src = listed.find((u) => !/mobile/i.test(u)) || listed[0] || null;
    }
    $s.find("img, [style*='background'], [data-lazyload]").each((_, n) => {
      if (src) return;
      const $n = $(n);
      src = n.tagName === "img" ? bestImageSrc($n) : bgUrl($n.attr("style")) || $n.attr("data-lazyload");
    });
    const $slide = $s.find("sr7-slide").first();
    const title = $slide.find("sr7-txt").first().text().trim();
    const links = [];
    $slide.find("a[href]").each((_, a) => {
      const t = $(a).text().trim();
      if (t && !links.some((l) => l.t === t)) links.push({ t, href: $(a).attr("href") });
    });
    // Przycisk KONTAKT w sliderze nie ma adresu — prowadzi do formularza kontaktowego na stronie głównej.
    if ($slide.find("sr7-txt").toArray().some((n) => /^kontakt$/i.test($(n).text().trim()))) {
      links.push({ t: "KONTAKT", href: "#kontakt" });
    }
    const text = title || links.length
      ? `<div class="wp-hero-text">${title ? `<h2>${esc(title)}</h2>` : ""}${links.length ? `<p>${links.map((l) => `<a class="qbutton" href="${esc(l.href)}">${esc(l.t)}</a>`).join(" ")}</p>` : ""}</div>`
      : "";
    $s.replaceWith(src ? `<div class="wp-hero"><img src="${esc(src.startsWith("//") ? `https:${src}` : src)}" alt="">${text}</div>` : "");
  });

  // Galerie: siatka miniatur z linkiem do pełnego zdjęcia.
  outermost(GALLERY).each((_, el) => {
    const $g = $(el);
    const seen = new Set();
    const items = [];
    $g.find("img").each((_, img) => {
      const $img = $(img);
      const src = bestImageSrc($img);
      if (!src || seen.has(sizeless(src))) return;
      seen.add(sizeless(src));
      const href = $img.closest("a").attr("href");
      const full = href && isUpload(href) && /\.(jpe?g|png|gif|webp)$/i.test(href.split("?")[0]) ? href : src;
      const caption = $img.closest("li, figure, .gallery-item").find("figcaption, .wp-caption-text, .gallery-caption").first().text().trim();
      const link = `<a href="${esc(full)}" target="_blank"><img src="${esc(full)}" alt="${esc($img.attr("alt") || caption)}"></a>`;
      items.push(caption ? `<figure>${link}<figcaption>${esc(caption)}</figcaption></figure>` : link);
    });
    // Karuzela Bridge (zdjęcia w jednym pasku) zostaje karuzelą, reszta to siatka miniatur.
    const kind = $g.is(".qode_image_gallery_holder, .qode_image_gallery_no_space") ? "wp-carousel" : "wp-gallery";
    $g.replaceWith(items.length ? `<div class="${kind}">${items.join("")}</div>` : "");
  });

  // Tła z obrazem w kolumnach (kafelki) → zwykły obraz na początku elementu.
  $("[style*='background']").each((_, el) => {
    const $el = $(el);
    const src = bgUrl($el.attr("style"));
    if (src && isUpload(src) && !$el.find("img").length && $el.closest(".wpb_column").length) {
      $el.prepend(`<img src="${esc(src)}" alt="">`);
    }
  });

  // Lista w liście bez własnej treści (<ol><li style="list-style-type:none"><ol>…) → jedna lista.
  for (const el of $("ol, ul").toArray().reverse()) {
    const $l = $(el);
    const lis = $l.children("li");
    if (lis.length === 1) {
      const kids = lis.contents().filter((_, n) => !(n.type === "text" && !n.data.trim()));
      if (kids.length === 1 && ["ol", "ul"].includes(kids[0].tagName)) $l.replaceWith(kids[0]);
    }
  }
  // Wyrównanie z edytora blokowego (has-text-align-center) → styl.
  $("[class*=has-text-align-]").each((_, el) => {
    const a = ($(el).attr("class") || "").match(/has-text-align-(left|center|right)/)?.[1];
    if (a) $(el).attr("style", `text-align:${a};${$(el).attr("style") || ""}`);
  });
  $("figure").each((_, el) => {
    const a = ($(el).attr("class") || "").match(/\balign(left|right|center)\b/)?.[1];
    el.attribs = a ? { class: `align${a}` } : {};
  });
  // Filmy osadzone blokiem „embed” mają w oryginale pełną szerokość.
  $(".wp-block-embed iframe, .wp-block-embed__wrapper iframe").removeAttr("width").removeAttr("height");

  // Listy numerowane z numerami wpisanymi ręcznie („1. 1.”) — usuwamy ręczne numery.
  $("ol").each((_, ol) => {
    const lis = $(ol).children("li");
    if (lis.length && lis.toArray().every((li) => /^\s*\d+[.)]\s/.test($(li).text()))) {
      lis.each((_, li) => {
        const first = $(li).contents().filter((_, n) => n.type === "text" && n.data.trim()).first()[0];
        if (first && /^\s*\d+[.)]\s/.test(first.data)) first.data = first.data.replace(/^\s*\d+[.)]\s+/, "");
      });
    }
  });

  $(".vc_align_center, .wpb_single_image.vc_align_center").each((_, el) => {
    if (!$(el).attr("data-wp")) $(el).attr("data-wp", "center");
  });
  $(".q_team").attr("data-wp", "team");
  $(".lvca-heading").each((_, el) => {
    const $h = $(el).is("h1,h2,h3,h4,h5,h6") ? $(el) : $(el).find("h1,h2,h3,h4,h5,h6").first();
    $h.attr("data-cls", "wp-section-title");
  });
  $(".lvca-title").filter((_, el) => !$(el).closest(".lvca-heading").length).attr("data-cls", "wp-card-title");
  // Wyrównanie atrybutem align (np. <p align="center">) → styl.
  $("[align]").each((_, el) => {
    const a = $(el).attr("align");
    if (/^(left|center|right)$/i.test(a)) $(el).attr("style", `text-align:${a.toLowerCase()};${$(el).attr("style") || ""}`);
  });
  // Filmy w widżecie WPBakery wypełniają kolumnę (jak w oryginale), nie mają stałej szerokości.
  $(".wpb_video_widget iframe, .fluid-width-video-wrapper iframe").removeAttr("width").removeAttr("height");

  // Zespół (Bridge q_team): imię i funkcja w osobnych wierszach.
  $(".q_team_name, .q_team_title_holder h4").each((_, el) => {
    el.tagName = "h4";
  });
  $(".q_team_position, .q_team_title_holder > span:not(.q_team_name)").each((_, el) => {
    el.tagName = "p";
  });

  $(BUTTON).each((_, el) => {
    $(el).attr("data-wp", "button");
  });
  // Siatki Livemesh (kafelki, karty) i siatki wpisów WPBakery → wiersz z kolumnami.
  $("[class*=lvca-grid-desktop-]").each((_, el) => {
    const n = Number(($(el).attr("class") || "").match(/lvca-grid-desktop-(\d+)/)?.[1]) || 3;
    $(el).attr("data-wp", "row");
    $(el).find(".lvca-grid-item").attr("data-wp", `col-${Math.max(1, Math.round(12 / n))}`);
  });
  // Lista najnowszych wpisów Bridge (latest_post_holder three_columns) → siatka.
  $(".latest_post_holder").each((_, el) => {
    const cls = $(el).attr("class") || "";
    const n = { two_columns: 2, three_columns: 3, four_columns: 4 }[cls.match(/(two|three|four)_columns/)?.[0]] || 3;
    const $ul = $(el).children("ul").first();
    $ul.children("li").each((_, li) => {
      li.tagName = "div";
      $(li).attr("data-wp", `col-${12 / n}`);
    });
    $ul.each((_, u) => {
      u.tagName = "div";
      $(u).attr("data-wp", "posts");
    });
  });
  $("[class*=vc_col-sm-], [class*=vc_col-md-], [class*=vc_col-lg-]").each((_, el) => {
    const $p = $(el).parent();
    if (!$p.attr("data-wp")) $p.attr("data-wp", "row");
  });
  $(".wpb_column, .vc_column_container, [class*=vc_col-sm-], [class*=vc_col-md-], [class*=vc_col-lg-]").each((_, el) => {
    if ($(el).attr("data-wp")) return;
    const cls = $(el).attr("class") || "";
    const n = cls.match(/vc_col-sm-(\d+)/)?.[1] || cls.match(/vc_col-(?:xs|md|lg)-(\d+)/)?.[1] || "12";
    $(el).attr("data-wp", `col-${n}`);
  });
  $(".vc_row, .wpb_row").each((_, el) => {
    if (!$(el).attr("data-wp")?.startsWith("col-")) $(el).attr("data-wp", "row");
  });

  // Kontenery bez znaczenia rozpakowujemy (od najgłębszych); blok z gołym tekstem staje się akapitem.
  const BLOCKS = "div, section, article, header, footer, aside, main, nav";
  for (const el of $(BLOCKS).toArray().reverse()) {
    const $el = $(el);
    const mark = $el.attr("data-wp");
    const cls = $el.attr("class") || "";
    if (mark === "row") el.attribs = { class: "wp-row" };
    else if (mark === "posts") el.attribs = { class: "wp-row wp-posts" };
    else if (mark?.startsWith("col-")) {
      el.attribs = { class: `wp-col wp-col-${mark.slice(4)}${$el.is(".lvca-grid-item") ? " wp-center" : ""}` };
    }
    else if (/\bwp-(bookero|contact)\b/.test(cls)) continue;
    else if (/\bwp-(gallery|carousel|hero-text|hero)\b/.test(cls)) el.attribs = { class: cls.match(/wp-(gallery|carousel|hero-text|hero)/)[0] };
    else if (mark === "center" || mark === "team") el.attribs = { class: `wp-${mark}` };
    else {
      const hasText = el.children.some((c) => c.type === "text" && c.data.trim());
      if (hasText) {
        el.tagName = "p";
        el.attribs = {};
      } else {
        $el.replaceWith($el.contents());
      }
    }
  }
  $("a[data-wp=button]").each((_, el) => {
    const outline = /style-outline|qbutton.*white|outline/.test($(el).attr("class") || "");
    $(el).removeAttr("data-wp").attr("class", outline ? "wp-button wp-button-outline" : "wp-button");
  });
  $("[data-cls]").each((_, el) => {
    $(el).attr("class", $(el).attr("data-cls")).removeAttr("data-cls");
  });
  // Przyciski ze shortcodów
  $("a.qbutton").attr("class", "wp-button");
}

/** Po sanitizacji: puste kontenery precz, wiersz z jedną kolumną rozpakowany. */
function tidy(html) {
  const $ = cheerio.load(html, null, false);
  const hasMedia = ($el) => $el.find("img, iframe, video").length > 0;
  let changed = true;
  while (changed) {
    changed = false;
    // Puste elementy precz — z wyjątkiem tych, w których (także głębiej) jest obraz, ramka lub wideo.
    $("div, p, span, strong, em, i, b, a, h1, h2, h3, h4, h5, h6, figure").each((_, el) => {
      const $el = $(el);
      if (!$el.text().trim() && !hasMedia($el) && !$el.is(".wp-bookero, .wp-contact") && !$el.find(".wp-bookero, .wp-contact").length) {
        $el.remove();
        changed = true;
      }
    });
  }
  for (const el of $("div.wp-row").toArray().reverse()) {
    const $row = $(el);
    const cols = $row.children("div.wp-col");
    if (cols.length <= 1) {
      cols.each((_, c) => $(c).replaceWith($(c).contents()));
      $row.replaceWith($row.contents());
    }
  }
  $("div.wp-col").each((_, el) => {
    const $c = $(el);
    if (!$c.parent().is("div.wp-row")) $c.replaceWith($c.contents());
  });
  return $.html();
}

async function cleanContent(html) {
  const $ = cheerio.load(convertShortcodes(html), null, false);
  $("noscript").filter((_, el) => !$(el).closest(SLIDER).length).remove();
  $(".post_info, h2.entry_title, .date, .post_image")
    .filter((_, el) => !$(el).closest(".latest_post_holder, .vc_grid").length)
    .remove();
  $("[class*=vc_hidden-lg][class*=vc_hidden-md][class*=vc_hidden-sm][class*=vc_hidden-xs]").remove();
  // Widżet rezerwacji Bookero (np. wiata) zostaje (D-09): zapamiętujemy jego id i typ, a skrypt
  // ładuje na stronie komponent BookeroWidget.
  $("script").each((_, el) => {
    const code = $(el).html() || "";
    if (!/bookero_config/.test(code)) return;
    const id = code.match(/\bid\s*:\s*['"]([\w-]+)['"]/)?.[1];
    const type = code.match(/\btype\s*:\s*['"]([\w-]+)['"]/)?.[1] || "calendar";
    // custom_config wybiera usługę albo kategorię (np. wiata, konkretna impreza) — bez niego widżet
    // pokazuje domyślną usługę konta.
    let custom = "";
    const cc = code.match(/custom_config\s*:\s*(\{[^{}]*\})/)?.[1];
    if (cc) {
      try {
        custom = JSON.stringify(JSON.parse(cc.replace(/'/g, '"').replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":').replace(/,\s*}/, "}")));
      } catch {
        console.warn(`  ! nie udało się odczytać custom_config Bookero: ${cc}`);
      }
    }
    const src = code.match(/['"]((?:https?:)?\/\/[\w.-]*bookero\.pl\/[^'"]+\.js)['"]/)?.[1] || "";
    if (id && !$("[data-bookero-id]").length) {
      $(el).replaceWith(
        `<div class="wp-bookero" data-bookero-id="${esc(id)}" data-bookero-type="${esc(type)}" data-bookero-src="${esc(src)}" data-bookero-custom="${esc(custom)}"></div>`
      );
    }
  });
  $("[id^=bookero]").filter((_, el) => !$(el).is(".wp-bookero")).remove();
  // Miejsce formularza Contact Form 7 → znacznik, w który strona wstawia własny formularz kontaktowy.
  $(".wpcf7").first().replaceWith('<div class="wp-contact"></div>');
  $("script, style, .vc_empty_space, .bookero, form, .wpcf7, .vc_grid-load-more, .vc_grid-pagination").remove();
  $("iframe").each((_, el) => {
    const $el = $(el);
    const real = $el.attr("data-src-cmplz") || $el.attr("data-src");
    if (real) $el.attr("src", real);
  });
  restructure($);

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
  // Wideo z biblioteki WP
  for (const el of $("video, video source").toArray()) {
    const $v = $(el);
    for (const attr of ["src", "poster"]) {
      const v = $v.attr(attr);
      if (v && isUpload(v)) {
        const m = await importMedia(new URL(v, WP).href);
        if (m) $v.attr(attr, publicMediaUrl(m.url));
      }
    }
    if (el.tagName === "video") $v.attr("controls", "");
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
        if (isWpHost(u) && /^https?:$/.test(u.protocol)) {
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
      "tbody", "tfoot", "tr", "th", "td", "iframe", "span", "sup", "sub", "div", "video", "source",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height", "style"],
      h1: ["style"], h2: ["style"], h3: ["style"], h4: ["style"], h5: ["style"], h6: ["style"], p: ["style"],
      iframe: ["src", "width", "height", "allowfullscreen", "title"],
      video: ["src", "poster", "controls", "width", "height"],
      source: ["src", "type"],
      div: ["data-bookero-id", "data-bookero-type", "data-bookero-src", "data-bookero-custom"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan"],
    },
    allowedClasses: {
      div: ["wp-row", "wp-posts", "wp-col", /^wp-col-\d+$/, "wp-gallery", "wp-carousel", "wp-hero", "wp-hero-text", "wp-center", "wp-team", "wp-bookero", "wp-contact"],
      h1: ["wp-section-title", "wp-card-title"], h2: ["wp-section-title", "wp-card-title"],
      h3: ["wp-section-title", "wp-card-title"], h4: ["wp-section-title", "wp-card-title"],
      figure: ["alignleft", "alignright", "aligncenter"],
      a: ["wp-button", "wp-button-outline"],
      img: ["alignleft", "alignright", "aligncenter"],
    },
    // Kolor i wyrównanie nagłówków ustawiane w WPBakery (np. pomarańczowe, wyśrodkowane).
    allowedStyles: {
      "*": {
        color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i],
        "text-align": [/^(left|right|center|justify)$/],
        "max-width": [/^\d+(px|%)$/],
      },
    },
    allowedSchemesByTag: { iframe: ["https"] },
  });

  // Treść renderujemy jako HTML; spłaszczamy białe znaki między tagami.
  return tidy(clean)
    .replace(/ /g, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n")
    .replace(/>\s+</g, "><")
    .replace(/(<\/(p|h[1-6]|ul|ol|table|figure|blockquote|iframe|div)>)/g, "$1\n")
    .trim();
}

const textLength = (html) => cheerio.load(`<div>${html}</div>`)("div").text().replace(/\s+/g, " ").trim().length;
const isThin = (html) => textLength(html) < 40 && !/<(img|iframe|video)/.test(html);

/** Treść strony WP oraz zdjęcie z nagłówka Bridge (pasek tytułu z tłem). */
async function extract(link, selectors) {
  const res = await fetch(link);
  if (!res.ok) throw new Error(`HTTP ${res.status} ${link}`);
  const $ = cheerio.load(await res.text());
  const hasPostImage = $(".blog_single .post_image img").length > 0;
  const hasTitle = $(".title_outer").length > 0;
  const $title = $(".title_outer .title").first();
  let titleImage = $title.find(".image img").attr("src") || bgUrl($title.attr("style")) || null;
  if (titleImage && !isUpload(titleImage)) titleImage = null;
  for (const s of selectors) {
    const el = $(s).first();
    if (!el.length) continue;
    // Slider strony głównej leży nad kontenerem treści (.content_inner > .q_slider).
    const slider = $(".q_slider").first();
    const before = slider.length && !el.find(slider).length && !el.is(slider) ? $.html(slider) : "";
    return { html: before + (el.html() ?? ""), titleImage, hasPostImage, hasTitle };
  }
  return { html: "", titleImage, hasPostImage, hasTitle };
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
  const pages = (await wpJsonAll("pages", "id,slug,link,title,featured_media,status,content")).slice(0, LIMIT);
  const front = await fetch(`${WP}/wp-json/`).then((r) => r.json()).catch(() => ({}));
  for (const p of pages) {
    let pagePath = decodeURIComponent(new URL(p.link).pathname).replace(/^\/+|\/+$/g, "");
    if (!pagePath || p.link.replace(/\/$/, "") === (front.home || WP).replace(/\/$/, "")) {
      pagePath = "strona-glowna";
    }
    // Te adresy obsługuje nowy serwis (lista zapisów, blog) — treść zachowujemy jako szkic.
    const handledByApp = ["zapisy", "blog"].includes(pagePath);
    try {
      const { html, titleImage, hasTitle } = await extract(p.link, [".full_width_inner", ".container_inner.default_template_holder", ".content_inner", ".entry-content"]);
      let content = await cleanContent(html);
      if (isThin(content) && p.content?.rendered) content = await cleanContent(p.content.rendered);
      // Okładka strony = zdjęcie z paska tytułu Bridge (bez niego strona ma zwykły pasek tytułu).
      const fm = titleImage ? { url: new URL(titleImage, WP).href, alt: "" } : null;
      const cover = fm ? await importMedia(fm.url, fm.alt) : null;
      await upsert(
        "pages",
        { "[path][$eq]": pagePath },
        { title: decode(p.title.rendered), path: pagePath, content, cover: cover?.id ?? null, showTitle: hasTitle },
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
  const posts = (await wpJsonAll("posts", "id,slug,link,date_gmt,title,categories,featured_media,content")).slice(0, LIMIT);
  for (const p of posts) {
    try {
      const { html, hasPostImage } = await extract(p.link, [".blog_single .post_text_inner", ".post_text_inner", ".post_content_holder", ".entry-content"]);
      let content = await cleanContent(html);
      // Wpis złożony tylko z shortcodów: bierzemy treść z REST API.
      if (isThin(content) && p.content?.rendered) content = await cleanContent(p.content.rendered);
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
          // Bridge pokazuje obraz wyróżniający nad wpisem; pusty szablon WPBakery — nie.
          showCover: hasPostImage,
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
