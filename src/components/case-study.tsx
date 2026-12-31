import Link from "next/link";
import Markdown from "react-markdown";
import { KINDS, type CaseStudy } from "@/lib/case-studies";
import styles from "./case-study.module.css";

/** The one template every case study uses. */
export function CaseStudyArticle({ study }: { study: CaseStudy }) {
  return (
    <article className={styles.article}>
      <header className={styles.intro}>
        <p className={styles.kind}>{KINDS[study.kind]}</p>
        <h1>{study.title}</h1>
        <p className={styles.summary}>{study.summary}</p>
        <p className={styles.role}>My role: {study.role}</p>
      </header>
      {study.draft && (
        <p className={styles.draft}>
          Draft, visible only on this computer.{" "}
          {study.missing.length > 0 &&
            `Still to write: ${study.missing.join(", ")}.`}
        </p>
      )}
      {study.sections.map(({ name, body }) => (
        <section key={name}>
          <h2>{name}</h2>
          {/* The parser refuses raw HTML. This is the second lock. */}
          <Markdown skipHtml>{body}</Markdown>
        </section>
      ))}
      <p>
        <Link href="/case-studies">All case studies</Link>
      </p>
    </article>
  );
}
