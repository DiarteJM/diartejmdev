import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseStudyArticle } from "@/components/case-study";
import { getCaseStudies, KINDS } from "@/lib/case-studies";

interface Props {
  params: Promise<{ slug?: string[] }>;
}

// One route for the list and every case study. A static export fails when a route
// has no pages, and the list keeps this one valid before anything is published.
export async function generateStaticParams() {
  const studies = await getCaseStudies();
  return [{ slug: [] }, ...studies.map(({ slug }) => ({ slug: [slug] }))];
}

async function findStudy([slug, ...rest]: string[]) {
  const studies = await getCaseStudies();
  const study = studies.find((candidate) => candidate.slug === slug);
  if (!study || rest.length > 0) notFound();
  return study;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!slug?.length) {
    return {
      title: "Case studies",
      description: "How I approached real problems, and how I checked the work.",
    };
  }
  const { title, summary } = await findStudy(slug);
  return { title, description: summary };
}

export default async function CaseStudiesPage({ params }: Props) {
  const { slug } = await params;
  if (slug?.length) return <CaseStudyArticle study={await findStudy(slug)} />;

  const studies = await getCaseStudies();
  return (
    <>
      <h1>Case studies</h1>
      {studies.length === 0 && <p>The first case study is on its way.</p>}
      {studies.map((study) => (
        <section key={study.slug}>
          <h2>
            <Link href={`/case-studies/${study.slug}`}>{study.title}</Link>
          </h2>
          <p>
            {study.draft ? "Draft. " : ""}
            {KINDS[study.kind]}
          </p>
          <p>{study.summary}</p>
        </section>
      ))}
    </>
  );
}
