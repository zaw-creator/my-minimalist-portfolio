"use client";
import Link from "next/link";
import { Box, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FadeIn from "../../components/fade-in";
import TAG_COLORS, { DEFAULT_TAG } from "../../data/tag-colors";

// Same reading styles as the blog post page, so the two kinds of page match.
const BODY = { color: "#cfd3d8", fontSize: "1.02rem", lineHeight: 1.85 };
const MONO = "Reddit Mono, monospace";

function Figure({ src, alt, caption, narrow, light }) {
  return (
    <Box component="figure" sx={{ m: 0, mx: narrow ? "auto" : 0, maxWidth: narrow ? 320 : "100%", width: "100%" }}>
      {/* Plain <img>, as on the work cards: these are already sized for the web */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        style={{
          width: "100%",
          height: "auto",
          display: "block",
          borderRadius: 10,
          border: "1px solid rgba(255,255,255,0.08)",
          // the results chart is on white; give it a little room so it doesn't touch the frame
          ...(light ? { background: "#ffffff", padding: "10px" } : null),
          boxSizing: "border-box",
        }}
      />
      {caption && (
        <Typography component="figcaption" sx={{ color: "#888", fontSize: "0.85rem", mt: 1, textAlign: "center", lineHeight: 1.6 }}>
          {caption}
        </Typography>
      )}
    </Box>
  );
}

function Figures({ figures }) {
  if (!figures?.length) return null;
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      {figures.map((f) => <Figure key={f.src} {...f} />)}
    </Box>
  );
}

function SectionHeading({ children }) {
  return (
    <Typography component="h2" sx={{ color: "white", fontWeight: 700, lineHeight: 1.35, fontSize: "1.45rem", mt: 2 }}>
      {children}
    </Typography>
  );
}

/** Numbered walkthrough: big monospace numbers down the left, text and screenshots on the right. */
function Steps({ steps }) {
  return (
    <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "36px" }}>
      {steps.map((step, i) => (
        <Box component="li" key={step.title} sx={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <Box sx={{ display: "flex", gap: "16px", alignItems: "baseline" }}>
            <Typography sx={{ fontFamily: MONO, color: "#666", fontSize: "1rem", flexShrink: 0, minWidth: "2.5ch", whiteSpace: "nowrap" }} aria-hidden="true">
              {String(i + 1).padStart(2, "0")}
            </Typography>
            <Box>
              <Typography component="h3" sx={{ color: "white", fontWeight: 650, fontSize: "1.1rem", mb: 0.5 }}>
                {step.title}
              </Typography>
              <Typography sx={BODY}>{step.text}</Typography>
            </Box>
          </Box>
          <Figures figures={step.figures} />
        </Box>
      ))}
    </Box>
  );
}

/** A quotation with its source, in the blog's blockquote style. */
function Quote({ label, text, by }) {
  return (
    <Box component="figure" sx={{ m: 0, pl: "18px", borderLeft: "2px solid rgba(255,255,255,0.25)" }}>
      <Typography sx={{ color: "#888", fontSize: "0.75rem", letterSpacing: "0.08em", textTransform: "uppercase", mb: 1 }}>{label}</Typography>
      <Typography component="blockquote" sx={{ ...BODY, m: 0, color: "#b9bec4", fontStyle: "italic" }}>“{text}”</Typography>
      <Typography component="figcaption" sx={{ color: "#888", fontSize: "0.85rem", mt: 1.5, lineHeight: 1.6 }}>— {by}</Typography>
    </Box>
  );
}

function Section({ section }) {
  return (
    <Box component="section" sx={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <SectionHeading>{section.heading}</SectionHeading>
      {section.paragraphs?.map((text, i) => <Typography key={i} sx={BODY}>{text}</Typography>)}
      {section.quote && <Quote {...section.quote} />}
      {section.steps && <Steps steps={section.steps} />}
      {section.bullets && (
        <Box component="ul" sx={{ m: 0, pl: "24px", display: "flex", flexDirection: "column", gap: "10px" }}>
          {section.bullets.map((text, i) => (
            <Box component="li" key={i} sx={{ ...BODY, pl: "4px", "&::marker": { color: "#888" } }}>{text}</Box>
          ))}
        </Box>
      )}
      <Figures figures={section.figures} />
    </Box>
  );
}

export default function CaseStudyView({ project }) {
  const { caseStudy: cs } = project;

  return (
    <Box sx={{ maxWidth: 860, margin: "0 auto", padding: { xs: "32px 12px 80px", sm: "40px 24px 100px" } }}>
      <FadeIn>
        <Link href="/work" style={{ textDecoration: "none" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: "6px", color: "#888", fontSize: "0.9rem", mb: 3, width: "fit-content" }}>
            <ArrowBackIcon sx={{ fontSize: "1rem" }} />
            Back to work
          </Box>
        </Link>

        {/* Reading panel, as on blog posts: nearly opaque so the starfield doesn't run through the text */}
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
            display: "flex",
            flexDirection: "column",
            gap: "28px",
          }}
        >
          <Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap", mb: 2 }}>
              <Typography sx={{ fontSize: "0.78rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", color: "#ffffff" }}>
                {project.categories.join(" · ")}
              </Typography>
              <Typography sx={{ fontSize: "0.8rem", color: "#888", fontFamily: MONO }}>
                {cs.meta.join(" · ")}
              </Typography>
            </Box>

            <Typography component="h1" sx={{ fontSize: "clamp(1.7rem, 5vw, 2.4rem)", fontWeight: 700, color: "white", lineHeight: 1.25, mb: 3 }}>
              {project.title}
            </Typography>

            <Typography sx={{ color: "#9aa0a6", fontSize: "1.05rem", lineHeight: 1.75 }}>
              {cs.intro}
            </Typography>
          </Box>

          {/* Who did what */}
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: "12px" }}>
            {cs.team.map(({ who, did }) => (
              <Box key={who} sx={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "10px", padding: "14px 18px" }}>
                <Typography sx={{ color: "#888", fontSize: "0.75rem", letterSpacing: "0.08em", textTransform: "uppercase", mb: 0.5 }}>{who}</Typography>
                <Typography sx={{ color: "#e4e6e8", fontSize: "0.98rem" }}>{did}</Typography>
              </Box>
            ))}
          </Box>

          {cs.sections.map((section) => <Section key={section.heading} section={section} />)}

          {/* Tech used, in the same tag style as the work cards */}
          <Box sx={{ borderTop: "1px solid rgba(255,255,255,0.1)", pt: 3 }}>
            <Typography sx={{ color: "#888", fontSize: "0.75rem", letterSpacing: "0.08em", textTransform: "uppercase", mb: 1.5 }}>Built with</Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {project.technologies.map((skill) => {
                const style = TAG_COLORS[skill] || DEFAULT_TAG;
                return (
                  <Box key={skill} sx={{ backgroundColor: style.bg, border: `1px solid ${style.color}40`, borderRadius: "6px", padding: "4px 10px", fontSize: "0.75rem", color: style.color, fontFamily: MONO, letterSpacing: "0.02em" }}>
                    {skill}
                  </Box>
                );
              })}
            </Box>
          </Box>
        </Box>
      </FadeIn>
    </Box>
  );
}
