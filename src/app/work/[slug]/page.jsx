// A project's own page: the longer write-up for projects that have a `caseStudy` in data/projects.jsx.
import { notFound } from "next/navigation";
import CaseStudyView from "./case-study-view";
import projects from "../../data/projects.jsx";

const withPage = projects.filter((p) => p.slug && p.caseStudy);

export const dynamicParams = false;

export function generateStaticParams() {
  return withPage.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const project = withPage.find((p) => p.slug === slug);
  if (!project) return {};
  return { title: `${project.title} | Han Htoo Zaw`, description: project.caseStudy.intro };
}

export default async function ProjectPage({ params }) {
  const { slug } = await params;
  const project = withPage.find((p) => p.slug === slug);
  if (!project) notFound();
  return <CaseStudyView project={project} />;
}
