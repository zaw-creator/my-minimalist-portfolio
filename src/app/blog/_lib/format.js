// Small formatting helpers shared by the built-in posts and Notion posts.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-07-20" or an ISO timestamp → "Jul 20, 2026" (calendar date as written, no time-zone shift). */
export function formatDate(value) {
  const m = String(value ?? "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return "";
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

/** "Jul 20, 2026" → "2026-07-20" (for sorting the built-in posts). */
export function displayDateToIso(value) {
  const m = String(value ?? "").match(/^([A-Z][a-z]{2}) (\d{1,2}), (\d{4})$/);
  const month = m ? MONTHS.indexOf(m[1]) : -1;
  if (month < 0) return "";
  return `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
}

export function slugify(text) {
  return String(text ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Plain text of a block list (headings, lists and paragraphs), for word counts and excerpts. */
export function blocksText(blocks = []) {
  return blocks
    .map((b) => [(b.rich ?? []).map((r) => r.text).join(""), blocksText(b.children)].join(" "))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function readTimeFor(blocks) {
  const words = blocksText(blocks).split(" ").filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 220))} min read`;
}

export function excerptFrom(blocks, max = 180) {
  const first = blocks.find((b) => b.type === "paragraph" && (b.rich ?? []).some((r) => r.text.trim()));
  const text = first ? first.rich.map((r) => r.text).join("").trim() : "";
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text;
}

/** Only allow web and mail links / https images coming from content. */
export function safeUrl(value, { images = false } = {}) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:") return url.href;
    if (!images && (url.protocol === "http:" || url.protocol === "mailto:")) return url.href;
  } catch {
    /* not a URL */
  }
  return null;
}
