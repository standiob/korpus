import { marked, type Tokens } from "marked";
import BookeroWidget from "@/components/BookeroWidget";

const TABLE_STYLE =
  "width:max-content;max-width:100%;border-collapse:collapse;font-size:0.95rem;line-height:1.4;";
const TH_STYLE =
  "background:#663300;color:#fff;font-weight:700;text-align:left;padding:0.65rem 1rem;border:1px solid #4d2600;";
const TD_ODD =
  "padding:0.55rem 1rem;border:1px solid rgba(30,25,22,0.2);background:#fff;vertical-align:top;";
const TD_EVEN =
  "padding:0.55rem 1rem;border:1px solid rgba(30,25,22,0.2);background:#f4ead4;vertical-align:top;";

/** Kotwice URL z nagłówków (np. „Dane kontaktowe” → dane-kontaktowe). */
export function headingAnchorId(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

/** Nadaje tabelom widoczne style (inline — odporne na Tailwind preflight). */
function styleTables(html: string): string {
  return html.replace(/<table[\s\S]*?<\/table>/gi, (table) => {
    let out = table
      .replace(/<table\b([^>]*)>/i, `<table$1 style="${TABLE_STYLE}">`)
      .replace(/<th\b([^>]*)>/gi, `<th$1 style="${TH_STYLE}">`);
    out = out.replace(/<tbody\b[^>]*>[\s\S]*?<\/tbody>/gi, (tbody) => {
      let i = 0;
      return tbody.replace(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi, (tr) => {
        const base = i % 2 === 1 ? TD_EVEN : TD_ODD;
        i += 1;
        return tr.replace(/<td\b([^>]*)>/gi, (_m, attrs: string) => `<td${attrs} style="${base}">`);
      });
    });
    return `<div class="table-wrap">${out}</div>`;
  });
}

function renderMarkdown(markdown: string): string {
  const renderer = new marked.Renderer();
  const defaultHeading = renderer.heading.bind(renderer);
  renderer.heading = function (token: Tokens.Heading) {
    const html = defaultHeading(token);
    const id = headingAnchorId(token.text);
    if (!id) return html;
    return html.replace(/^<(h[1-6])/, `<$1 id="${id}"`);
  };
  return String(marked.parse(markdown, { async: false, renderer }));
}

/** Renderuje treść richtext (markdown/HTML) z CMS. */
export default function CmsContent({ markdown }: { markdown: string }) {
  // Treść przeniesiona z WordPressa jest już HTML-em — markdown by ją zniekształcił (np. listy).
  const isHtml = markdown.trimStart().startsWith("<");
  const html = styleTables(isHtml ? markdown : renderMarkdown(markdown));
  return (
    <>
      <div
        className="prose-cms max-w-none"
        // Treść pochodzi wyłącznie od zaufanych redaktorów CMS (i z importu WordPressa)
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {html.includes("wp-bookero") && <BookeroWidget />}
    </>
  );
}
