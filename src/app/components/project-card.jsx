"use client";
import { useState } from "react";
import Link from "next/link";
import { Box, Typography } from "@mui/material";
import GitHubIcon from "@mui/icons-material/GitHub";
import LaunchIcon from "@mui/icons-material/Launch";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import TAG_COLORS, { DEFAULT_TAG } from "../data/tag-colors";

// Monochrome placeholder gradient — no per-category hue, white/black/grey only.
const DEFAULT_GRADIENT = "linear-gradient(145deg, #161b22, #21262d)";

export default function ProjectCard({ project }) {
  const [hovered, setHovered] = useState(false);
  const gradient = DEFAULT_GRADIENT;

  return (
    <Box
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      sx={{
        margin: "20px auto",
        maxWidth: 860,
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        backgroundColor: "#161B22",
        color: "white",
        borderRadius: "12px",
        textAlign: "left",
        position: "relative",
        overflow: "hidden",
        transition: "box-shadow 0.3s ease",
        boxShadow: hovered
          ? "0 0 0 1px rgba(255,255,255,0.4), 0 12px 40px rgba(255,255,255,0.1)"
          : "0 0 0 1px rgba(255,255,255,0.06)",
      }}
    >
      {/* Top gradient bar */}
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          height: "2px",
          width: hovered ? "100%" : "0%",
          background: "linear-gradient(90deg, rgba(255,255,255,0.15), #ffffff, rgba(255,255,255,0.15))",
          transition: "width 0.45s ease",
          zIndex: 1,
        }}
      />

      {/* Left — image */}
      <Box
        sx={{
          width: { xs: "100%", sm: "260px" },
          minHeight: { xs: "160px", sm: "auto" },
          flexShrink: 0,
          background: gradient,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {project.image ? (
          <img
            src={project.image}
            alt={project.title}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1, opacity: 0.25 }}>
            <ImageOutlinedIcon sx={{ fontSize: 40, color: "white" }} />
            <Typography sx={{ fontSize: "0.7rem", color: "white", letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Preview
            </Typography>
          </Box>
        )}
      </Box>

      {/* Right — content */}
      <Box sx={{ padding: "20px 24px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
        {/* Title + icons */}
        <Box>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
            <Typography variant="h6" sx={{ fontWeight: 600 }}>{project.title}</Typography>
            <Box sx={{ display: "flex", gap: "12px" }}>
              {project.repo && (
                <a href={project.repo} target="_blank" rel="noopener noreferrer"
                  style={{ color: "white", opacity: 0.6, transition: "opacity 0.2s" }}
                  onMouseEnter={e => e.currentTarget.style.opacity = 1}
                  onMouseLeave={e => e.currentTarget.style.opacity = 0.6}>
                  <GitHubIcon fontSize="small" />
                </a>
              )}
              {project.liveDemo && (
                <a href={project.liveDemo} target="_blank" rel="noopener noreferrer"
                  style={{ color: "white", opacity: 0.6, transition: "opacity 0.2s" }}
                  onMouseEnter={e => e.currentTarget.style.opacity = 1}
                  onMouseLeave={e => e.currentTarget.style.opacity = 0.6}>
                  <LaunchIcon fontSize="small" />
                </a>
              )}
            </Box>
          </Box>

          {/* Description */}
          <Typography variant="body2" sx={{ lineHeight: 1.65, mb: 2, color: "#aaa" }}>
            {project.description}
          </Typography>

          {/* Link to the project's own page, when it has one */}
          {project.slug && project.caseStudy && (
            <Link href={`/work/${project.slug}`} style={{ textDecoration: "none" }}>
              <Box
                component="span"
                sx={{
                  display: "inline-block",
                  mb: 2,
                  color: "#ffffff",
                  fontSize: "0.85rem",
                  borderBottom: "1px solid rgba(255,255,255,0.3)",
                  transition: "border-color 0.2s",
                  "&:hover": { borderColor: "#ffffff" },
                }}
              >
                See how it works →
              </Box>
            </Link>
          )}
        </Box>

        {/* Colored tech tags */}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
          {project.technologies.map((skill, idx) => {
            const style = TAG_COLORS[skill] || DEFAULT_TAG;
            return (
              <Box
                key={idx}
                sx={{
                  backgroundColor: style.bg,
                  border: `1px solid ${style.color}40`,
                  borderRadius: "6px",
                  padding: "4px 10px",
                  fontSize: "0.75rem",
                  color: style.color,
                  fontFamily: "monospace",
                  letterSpacing: "0.02em",
                }}
              >
                {skill}
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
}
