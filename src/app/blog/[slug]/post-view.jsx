"use client";
import Link from "next/link";
import { Box, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FadeIn from "../../components/fade-in";

const BODY = { color: "#cfd3d8", fontSize: "1.02rem", lineHeight: 1.85 };
const MONO = "Reddit Mono, monospace";

/** Notion-style rich text (bold, italic, code, links) in the site's monochrome. */
function RichText({ rich = [] }) {
  return rich.map((r, i) => {
    let node = r.text;
    if (r.code) {
      node = (
        <Box component="code" sx={{ fontFamily: MONO, fontSize: "0.9em", background: "rgba(255,255,255,0.07)", borderRadius: "5px", padding: "1px 6px", color: "#e4e6e8" }}>
          {node}
        </Box>
      );
    }
    if (r.bold) node = <strong style={{ color: "#ffffff", fontWeight: 650 }}>{node}</strong>;
    if (r.italic) node = <em>{node}</em>;
    if (r.strike) node = <s>{node}</s>;
    if (r.underline) node = <u>{node}</u>;
    if (r.href) {
      node = (
        <Box component="a" href={r.href} target="_blank" rel="noopener noreferrer" sx={{ color: "#ffffff", textDecorationColor: "rgba(255,255,255,0.35)", textUnderlineOffset: "3px", "&:hover": { textDecorationColor: "#ffffff" } }}>
          {node}
        </Box>
      );
    }
    return <span key={i}>{node}</span>;
  });
}

const HEADINGS = {
  heading_1: { component: "h2", fontSize: "1.55rem", mt: 2 },
  heading_2: { component: "h3", fontSize: "1.3rem", mt: 1.5 },
  heading_3: { component: "h4", fontSize: "1.1rem", mt: 1 },
};

function Block({ block }) {
  const { type } = block;
  const children = block.children?.length ? <Blocks blocks={block.children} nested /> : null;

  if (HEADINGS[type]) {
    const h = HEADINGS[type];
    return (
      <Typography component={h.component} sx={{ color: "white", fontWeight: 700, lineHeight: 1.35, fontSize: h.fontSize, mt: h.mt }}>
        <RichText rich={block.rich} />
      </Typography>
    );
  }
  if (type === "paragraph") {
    if (!block.rich.length && !children) return null; // empty Notion lines
    return (
      <>
        <Typography sx={BODY}><RichText rich={block.rich} /></Typography>
        {children}
      </>
    );
  }
  if (type === "quote") {
    return (
      <Box component="blockquote" sx={{ ...BODY, m: 0, pl: "18px", borderLeft: "2px solid rgba(255,255,255,0.25)", color: "#b9bec4", fontStyle: "italic" }}>
        <RichText rich={block.rich} />
        {children}
      </Box>
    );
  }
  if (type === "callout") {
    return (
      <Box sx={{ ...BODY, display: "flex", gap: "12px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "10px", padding: "14px 18px", fontSize: "0.96rem" }}>
        {block.icon && <span aria-hidden="true">{block.icon}</span>}
        <Box sx={{ minWidth: 0 }}>
          <RichText rich={block.rich} />
          {children}
        </Box>
      </Box>
    );
  }
  if (type === "toggle") {
    return (
      <Box component="details" sx={BODY}>
        <Box component="summary" sx={{ cursor: "pointer", color: "#e4e6e8" }}><RichText rich={block.rich} /></Box>
        <Box sx={{ pl: "18px", mt: 1 }}>{children}</Box>
      </Box>
    );
  }
  if (type === "code") {
    return (
      <Box component="pre" sx={{ m: 0, overflowX: "auto", background: "#0b0e12", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "10px", padding: "16px 18px", fontFamily: MONO, fontSize: "0.86rem", lineHeight: 1.65, color: "#d6d9dd" }}>
        <code>{block.rich.map((r) => r.text).join("")}</code>
      </Box>
    );
  }
  if (type === "divider") {
    return <Box component="hr" sx={{ border: 0, borderTop: "1px solid rgba(255,255,255,0.1)", my: 1, width: "100%" }} />;
  }
  if (type === "image") {
    return (
      <Box component="figure" sx={{ m: 0 }}>
        {/* Notion-hosted image links expire, so they're rendered as-is rather than through next/image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={block.src} alt={block.caption.map((r) => r.text).join("") || ""} loading="lazy" style={{ width: "100%", height: "auto", borderRadius: 10, display: "block" }} />
        {block.caption.length > 0 && (
          <Typography component="figcaption" sx={{ color: "#888", fontSize: "0.85rem", mt: 1, textAlign: "center" }}>
            <RichText rich={block.caption} />
          </Typography>
        )}
      </Box>
    );
  }
  if (type === "link") {
    const label = block.caption.map((r) => r.text).join("") || new URL(block.url).host + new URL(block.url).pathname;
    return (
      <Box component="a" href={block.url} target="_blank" rel="noopener noreferrer" sx={{ display: "block", color: "#cfd3d8", textDecoration: "none", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", padding: "12px 16px", fontFamily: MONO, fontSize: "0.85rem", overflowWrap: "anywhere", "&:hover": { borderColor: "rgba(255,255,255,0.3)" } }}>
        {label} ↗
      </Box>
    );
  }
  return null;
}

function ListItem({ block }) {
  return (
    <Box component="li" sx={{ ...BODY, pl: "4px", "&::marker": { color: "#888" } }}>
      {block.type === "to_do" && (
        <Box component="span" aria-label={block.checked ? "Done" : "Not done"} sx={{ fontFamily: MONO, color: "#888", mr: 1 }}>
          {block.checked ? "[x]" : "[ ]"}
        </Box>
      )}
      <RichText rich={block.rich} />
      {block.children?.length > 0 && <Box sx={{ mt: 1 }}><Blocks blocks={block.children} nested /></Box>}
    </Box>
  );
}

const LIST_TYPES = { bulleted_list_item: "ul", numbered_list_item: "ol", to_do: "ul" };

/** Renders blocks, grouping consecutive list items of the same kind into one <ul>/<ol>. */
function Blocks({ blocks, nested = false }) {
  const out = [];
  let i = 0;
  while (i < blocks.length) {
    const type = blocks[i].type;
    const listTag = LIST_TYPES[type];
    if (!listTag) {
      out.push(<Block key={i} block={blocks[i]} />);
      i++;
      continue;
    }
    const start = i;
    while (i < blocks.length && blocks[i].type === type) i++;
    const isTodo = type === "to_do";
    out.push(
      <Box key={start} component={listTag} sx={{ m: 0, pl: isTodo ? "4px" : "24px", listStyle: isTodo ? "none" : undefined, display: "flex", flexDirection: "column", gap: "8px" }}>
        {blocks.slice(start, i).map((item, j) => <ListItem key={j} block={item} />)}
      </Box>
    );
  }
  return <Box sx={{ display: "flex", flexDirection: "column", gap: nested ? "12px" : "22px" }}>{out}</Box>;
}

export default function PostView({ post }) {
  return (
    <Box sx={{ maxWidth: 860, margin: "0 auto", padding: { xs: "32px 12px 80px", sm: "40px 24px 100px" } }}>
      <FadeIn>
        <Link href="/blog" style={{ textDecoration: "none" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: "6px", color: "#888", fontSize: "0.9rem", mb: 3, width: "fit-content" }}>
            <ArrowBackIcon sx={{ fontSize: "1rem" }} />
            Back to blog
          </Box>
        </Link>

        {/* Reading panel: the site's card gray (#12161c), nearly opaque so the starfield doesn't run through the text */}
        <Box
          component="article"
          sx={{
            background: "rgba(18, 22, 28, 0.94)",
            backdropFilter: "blur(4px)",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: "14px",
            boxShadow: "0 12px 36px rgba(0,0,0,0.45)",
            padding: { xs: "28px 20px 36px", sm: "44px 48px 52px" },
            overflowWrap: "break-word",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap", mb: 2 }}>
            <Typography sx={{ fontSize: "0.78rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: post.tagColor }}>
              {post.category}
            </Typography>
            <Typography sx={{ fontSize: "0.8rem", color: "#888", fontFamily: MONO }}>
              {[post.date, post.location, post.readTime].filter(Boolean).join(" · ")}
            </Typography>
          </Box>

          <Typography component="h1" sx={{ fontSize: "clamp(1.8rem, 5vw, 2.6rem)", fontWeight: 700, color: "white", lineHeight: 1.25, mb: 3 }}>
            {post.title}
          </Typography>

          {post.excerpt && post.source !== "notion" && (
            <Typography sx={{ color: "#9aa0a6", fontSize: "1.05rem", lineHeight: 1.75, mb: 5 }}>
              {post.excerpt}
            </Typography>
          )}

          {post.blocks?.length ? (
            <Blocks blocks={post.blocks} />
          ) : (
            <Box sx={{ background: "#12161c", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "14px", padding: "28px", textAlign: "center", color: "#888", fontSize: "0.95rem" }}>
              Full write-up coming soon.
            </Box>
          )}
        </Box>
      </FadeIn>
    </Box>
  );
}
