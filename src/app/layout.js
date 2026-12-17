import "./globals.css";
import IconNavbar from "./components/nav";
import StarParticles from "./particles/starbg";
import CursorSpotlight from "./components/cursor-spotlight";

export const metadata = {
  title: "Han Htoo Zaw, Full-Stack and Cloud Developer",
  description:
    "Portfolio of Han Htoo Zaw, a MERN stack developer moving into cloud engineering and DevOps: projects, interactive 3D web work and blog posts.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ boxSizing: "border-box", fontFamily: "Arial, Helvetica, sans-serif" }}>
        <StarParticles />
        <CursorSpotlight />
        <IconNavbar />
        {children}
      </body>
    </html>
  );
}
