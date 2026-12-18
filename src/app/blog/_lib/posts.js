// One list of blog posts: the built-in ones from src/app/data/posts.jsx plus
// any from Notion, all in the same shape, newest first.
import "server-only";
import { cache } from "react";
import staticPosts from "../../data/posts.jsx";
import { displayDateToIso } from "./format";
import { getNotionPosts } from "./notion";

function fromStatic(post) {
  return {
    ...post,
    source: "local",
    dateIso: displayDateToIso(post.date),
    blocks: (post.content ?? []).map((text) => ({ type: "paragraph", rich: [{ text }] })),
    content: undefined,
  };
}

export const getAllPosts = cache(async () => {
  const local = staticPosts.map(fromStatic);
  const taken = new Set(local.map((p) => p.slug));

  const fromNotion = (await getNotionPosts()).map((post) => {
    // Keep slugs unique: a Notion post never replaces a built-in one.
    let slug = post.slug;
    if (taken.has(slug)) slug = `${slug}-${post.id.replace(/-/g, "").slice(0, 6)}`;
    taken.add(slug);
    return { ...post, slug };
  });

  return [...local, ...fromNotion].sort((a, b) => (b.dateIso || "").localeCompare(a.dateIso || ""));
});

export async function getPostBySlug(slug) {
  return (await getAllPosts()).find((p) => p.slug === slug) ?? null;
}

/** What the blog list needs (no post bodies). */
export function toSummary({ blocks, ...summary }) {
  return summary;
}
