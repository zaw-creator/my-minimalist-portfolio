// Full blog post: a built-in post or one from Notion, loaded on the server.
import { notFound } from "next/navigation";
import PostView from "./post-view";
import { getAllPosts, getPostBySlug } from "../_lib/posts";

export const revalidate = 300; // re-check Notion at most every 5 minutes in production

export async function generateStaticParams() {
  return (await getAllPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }) {
  const post = await getPostBySlug((await params).slug);
  if (!post) return {};
  return { title: `${post.title} | Han Htoo Zaw`, description: post.excerpt || undefined };
}

export default async function BlogPost({ params }) {
  const post = await getPostBySlug((await params).slug);
  if (!post) notFound();
  return <PostView post={post} />;
}
