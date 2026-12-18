// Blog list: built-in posts plus any from Notion, loaded on the server.
import BlogList from "./blog-list";
import { getAllPosts, toSummary } from "./_lib/posts";

export const revalidate = 300; // re-check Notion at most every 5 minutes in production

export default async function Blog() {
  const posts = (await getAllPosts()).map(toSummary);
  return <BlogList posts={posts} />;
}
