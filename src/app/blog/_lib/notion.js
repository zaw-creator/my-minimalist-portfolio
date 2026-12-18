// Reads blog posts from Notion on the server. The integration key is only read
// here (NOTION_TOKEN) and is never logged, returned or sent to the browser:
// `server-only` makes the build fail if a client component ever imports this.
//
// NOTION_BLOG_ID holds one or more comma-separated Notion IDs (or links):
//   - a database: every row is a post. If the database has a "Published"
//     checkbox (or a "Status" whose value is "Published"), only those rows show.
//   - a page: that page itself is a post.
// Optional database properties: Date, Location, Category, Excerpt, Slug,
// Read time, Featured. Missing ones fall back to sensible defaults.
import "server-only";
import { unstable_rethrow } from "next/navigation";
import { excerptFrom, formatDate, readTimeFor, safeUrl, slugify } from "./format";

const API = "https://api.notion.com/v1";
const NOTION_VERSION = "2025-09-03";
const CACHE_MS = 60_000; // also keeps us well under Notion's ~3 requests/second limit
const MAX_DEPTH = 3; // nested children (list items, toggles, callouts)
const MAX_BLOCK_REQUESTS = 40; // per post, so a huge page can't run away

function config() {
  const token = process.env.NOTION_TOKEN;
  const ids = String(process.env.NOTION_BLOG_ID ?? "")
    .split(",")
    .map(toNotionId)
    .filter(Boolean);
  return token && ids.length ? { token, ids } : null;
}

/** Accepts a raw ID (with or without dashes) or a Notion link; returns the dashed UUID. */
function toNotionId(value) {
  const hex = String(value).replace(/-/g, "").match(/[0-9a-f]{32}(?![0-9a-f])/i)?.[0];
  return hex ? `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`.toLowerCase() : null;
}

function logFailure(what, detail) {
  // Fixed text plus a status code or error type only; never headers, bodies or the key.
  console.error(`[notion] ${what} failed:`, detail);
}

class NotionError extends Error {
  constructor(status) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

async function notion(token, path, { method = "GET", body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Notion-Version": NOTION_VERSION,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    // No cache option on purpose: `cache: "no-store"` would make the blog pages
    // dynamic. The pages' `revalidate` (ISR) decides how often Notion is read.
  });
  if (!res.ok) throw new NotionError(res.status);
  return res.json();
}

// ---- rich text and blocks → a small, safe JSON shape the client renders ----

function toRich(richText = []) {
  return richText
    .map((r) => ({
      text: r.plain_text ?? "",
      bold: !!r.annotations?.bold,
      italic: !!r.annotations?.italic,
      strike: !!r.annotations?.strikethrough,
      underline: !!r.annotations?.underline,
      code: !!r.annotations?.code,
      href: r.href ? safeUrl(r.href) : null,
    }))
    .filter((r) => r.text);
}

const TEXT_TYPES = new Set([
  "paragraph", "heading_1", "heading_2", "heading_3", "bulleted_list_item",
  "numbered_list_item", "to_do", "quote", "callout", "toggle", "code",
]);

function toBlock(block) {
  const type = block.type;
  const data = block[type] ?? {};
  if (TEXT_TYPES.has(type)) {
    const out = { type, rich: toRich(data.rich_text) };
    if (type === "to_do") out.checked = !!data.checked;
    if (type === "code") out.language = String(data.language ?? "").slice(0, 30);
    if (type === "callout" && data.icon?.type === "emoji") out.icon = data.icon.emoji;
    return out;
  }
  if (type === "divider") return { type };
  if (type === "image") {
    const src = safeUrl(data.type === "external" ? data.external?.url : data.file?.url, { images: true });
    return src ? { type, src, caption: toRich(data.caption) } : null;
  }
  if (["bookmark", "embed", "video", "link_preview", "pdf", "file"].includes(type)) {
    const url = safeUrl(data.url ?? data.external?.url);
    return url ? { type: "link", url, caption: toRich(data.caption) } : null;
  }
  return null; // tables, child pages, synced blocks etc. aren't shown
}

async function getBlocks(token, id, depth = 0, budget = { left: MAX_BLOCK_REQUESTS }) {
  const blocks = [];
  let cursor;
  do {
    if (budget.left-- <= 0) break;
    const page = await notion(token, `/blocks/${id}/children?page_size=100${cursor ? `&start_cursor=${cursor}` : ""}`);
    for (const raw of page.results ?? []) {
      const block = toBlock(raw);
      if (!block) continue;
      if (raw.has_children && depth < MAX_DEPTH && block.type !== "code") {
        block.children = await getBlocks(token, raw.id, depth + 1, budget);
      }
      blocks.push(block);
    }
    cursor = page.has_more ? page.next_cursor : null;
  } while (cursor);
  return blocks;
}

// ---- page properties ----

function findProp(properties = {}, names, types) {
  const wanted = names.map((n) => n.toLowerCase());
  for (const [name, prop] of Object.entries(properties)) {
    if (wanted.includes(name.toLowerCase().trim()) && (!types || types.includes(prop.type))) return prop;
  }
  return null;
}

function propText(prop) {
  if (!prop) return "";
  switch (prop.type) {
    case "title":
    case "rich_text":
      return prop[prop.type].map((r) => r.plain_text).join("").trim();
    case "select":
    case "status":
      return prop[prop.type]?.name ?? "";
    case "multi_select":
      return prop.multi_select.map((o) => o.name).join(", ");
    case "number":
      return prop.number == null ? "" : String(prop.number);
    case "place":
      return prop.place?.name ?? prop.place?.address ?? "";
    default:
      return "";
  }
}

function isPublished(properties) {
  const box = findProp(properties, ["Published", "Public"], ["checkbox"]);
  if (box) return box.checkbox === true;
  const status = findProp(properties, ["Status"], ["status", "select"]);
  if (status) return propText(status).toLowerCase() === "published";
  return true; // no publishing property: every row is shown
}

async function toPost(token, page) {
  const props = page.properties ?? {};
  const title = propText(Object.values(props).find((p) => p.type === "title")) || "Untitled";
  const dateProp = findProp(props, ["Date", "Published on", "Written", "Written on"], ["date"]);
  const dateIso = (dateProp?.date?.start ?? page.created_time ?? "").slice(0, 10);
  const readProp = findProp(props, ["Read time", "Reading time"], ["rich_text", "number", "select"]);
  const readText = propText(readProp);

  const blocks = await getBlocks(token, page.id);
  return {
    source: "notion",
    id: page.id,
    slug: slugify(propText(findProp(props, ["Slug", "URL slug"], ["rich_text"]))) || slugify(title) || page.id.replace(/-/g, ""),
    featured: findProp(props, ["Featured"], ["checkbox"])?.checkbox === true,
    category: propText(findProp(props, ["Category", "Tag", "Tags", "Topic"], ["select", "multi_select", "rich_text"])) || "Notes",
    tagColor: "#9aa0a6",
    date: formatDate(dateIso),
    dateIso,
    location: propText(findProp(props, ["Location", "Place", "Where", "Written in"], ["rich_text", "select", "multi_select", "place"])),
    readTime: readText ? (/^\d+$/.test(readText) ? `${readText} min read` : readText) : readTimeFor(blocks),
    title,
    excerpt: propText(findProp(props, ["Excerpt", "Summary", "Description", "Subtitle"], ["rich_text"])) || excerptFrom(blocks),
    blocks,
  };
}

/** Rows of a database (2025-09-03 API: database → data sources → query). */
async function postsFromDatabase(token, database) {
  const posts = [];
  for (const source of database.data_sources ?? []) {
    let cursor;
    do {
      const result = await notion(token, `/data_sources/${source.id}/query`, {
        method: "POST",
        body: { page_size: 100, ...(cursor ? { start_cursor: cursor } : {}) },
      });
      for (const page of result.results ?? []) {
        if (page.object !== "page" || page.in_trash || page.archived || !isPublished(page.properties)) continue;
        posts.push(await toPost(token, page));
      }
      cursor = result.has_more ? result.next_cursor : null;
    } while (cursor);
  }
  return posts;
}

async function postsForId(token, id) {
  // Try it as a database first; anything else (404/400) means it may be a page.
  try {
    return await postsFromDatabase(token, await notion(token, `/databases/${id}`));
  } catch (err) {
    if (!(err instanceof NotionError) || ![400, 404].includes(err.status)) throw err;
  }
  const page = await notion(token, `/pages/${id}`);
  if (page.in_trash || page.archived || !isPublished(page.properties)) return [];
  return [await toPost(token, page)];
}

let cache = null; // { at, promise }

/**
 * All published Notion posts; [] only when Notion isn't configured.
 * If Notion can't be read this throws, so a build fails loudly and an ISR
 * re-render keeps serving the last good page instead of an empty list or a 404.
 */
export function getNotionPosts() {
  const cfg = config();
  if (!cfg) return Promise.resolve([]);
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.promise;

  const promise = (async () => {
    const posts = [];
    for (const id of cfg.ids) {
      try {
        posts.push(...(await postsForId(cfg.token, id)));
      } catch (err) {
        unstable_rethrow(err); // Next's own signals (dynamic usage, notFound…) aren't Notion failures
        // 401 = bad key; 404 = wrong ID or not shared with the integration.
        logFailure(`reading ${id.slice(0, 8)}…`, err instanceof NotionError ? err.message : err.name);
        throw err;
      }
    }
    return posts;
  })();
  cache = { at: Date.now(), promise };
  // Don't keep a failure cached: the next request should try Notion again.
  promise.catch(() => {
    if (cache?.promise === promise) cache = null;
  });
  return promise;
}
