import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";

// Every case study answers these, in this order. The names are the "## " headings
// in the files and on the page.
export const SECTIONS = [
  "Problem",
  "Constraints",
  "Decisions",
  "How it was verified",
  "Security",
  "How AI was used and checked",
  "Result",
  "What I learned",
] as const;

type SectionName = (typeof SECTIONS)[number];

/** What readers are told about where the work comes from. */
export const KINDS = {
  client: "Client work, anonymized",
  personal: "Personal project",
  learning: "Learning project",
} as const;

const Details = z.strictObject({
  title: z.string().trim().min(1),
  summary: z.string().trim().min(1),
  role: z.string().trim().min(1),
  kind: z.enum(["client", "personal", "learning"]),
  order: z.int().positive(),
});

export interface CaseStudy extends z.infer<typeof Details> {
  slug: string;
  draft: boolean;
  sections: { name: SectionName; body: string }[];
  /** Sections still to write. Always empty unless this is a draft. */
  missing: SectionName[];
}

const FILE_NAME = /^([a-z0-9]+(?:-[a-z0-9]+)*)(\.draft)?\.md$/;

/** Reads one file. Throws, listing every problem, unless it is fit to publish. */
export function parseCaseStudy(fileName: string, source: string): CaseStudy {
  const [, slug, draftMark] = FILE_NAME.exec(fileName) ?? [];
  if (!slug) {
    throw new Error(
      `${fileName}: name it like my-project.md, or my-project.draft.md for a draft.`,
    );
  }
  const draft = Boolean(draftMark);

  const file = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
  if (!file) {
    throw new Error(`${fileName}: start with details between two --- lines.`);
  }
  const [, front = "", body = ""] = file;
  const { found, problems } = splitSections(body);
  const details = Details.safeParse(readYaml(front, problems));
  if (!details.success) problems.push(z.prettifyError(details.error));

  const missing = SECTIONS.filter((name) => !isWritten(found.get(name)));
  if (!draft) {
    problems.push(
      ...missing.map((name) => `"## ${name}" is missing, empty or has a TODO.`),
    );
  }
  if (!details.success || problems.length > 0) {
    throw new Error([`${fileName} can't be used:`, ...problems].join("\n- "));
  }

  return {
    ...details.data,
    slug,
    draft,
    missing,
    sections: SECTIONS.flatMap((name) => {
      const text = found.get(name);
      return text ? [{ name, body: text }] : [];
    }),
  };
}

function readYaml(text: string, problems: string[]): unknown {
  try {
    return parseYaml(text);
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error));
    return undefined;
  }
}

function isWritten(text = ""): boolean {
  return text !== "" && !/\b(TODO|TBD)\b/.test(text);
}

/**
 * Takes comments out of one line, leaving any shown as `code`. They are private
 * notes, and Markdown would show the rest of one that has a blank line or a
 * heading inside it.
 */
function withoutComments(rest: string, inComment: boolean) {
  let line = "";
  while (rest) {
    if (inComment) {
      const end = rest.indexOf("-->");
      if (end === -1) break;
      rest = rest.slice(end + 3);
      inComment = false;
      continue;
    }
    const open = rest.indexOf("<!--");
    if (open === -1) return { line: line + rest, inComment };

    const ticks = /`+/.exec(rest);
    const close = ticks
      ? rest.indexOf(ticks[0], ticks.index + ticks[0].length)
      : -1;
    if (ticks && ticks.index < open && close !== -1) {
      const end = close + ticks[0].length;
      line += rest.slice(0, end);
      rest = rest.slice(end);
    } else {
      line += rest.slice(0, open);
      rest = rest.slice(open + 4);
      inComment = true;
    }
  }
  return { line, inComment };
}

function splitSections(body: string) {
  const found = new Map<string, string>();
  const problems: string[] = [];
  let current: string | undefined;
  let fence: string | undefined;
  let inComment = false;

  for (const rawLine of body.split(/\r?\n/)) {
    let line = rawLine;
    if (!fence) {
      const wasInComment = inComment;
      ({ line, inComment } = withoutComments(rawLine, inComment));
      if (wasInComment && inComment && !line) continue;
    }
    // A "## " inside a code block is code, not a heading.
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (marker?.startsWith(fence) && line.trim() === marker) fence = undefined;
    } else if (marker) {
      fence = marker;
    } else {
      const heading = /^ {0,3}(#{1,2})[ \t]+(.+?)[ \t]*$/.exec(line);
      if (heading) {
        const [, level, name = ""] = heading;
        const known = SECTIONS.some((section) => section === name);
        if (level === "#" || !known) {
          problems.push(`"${line.trim()}" is not one of the agreed sections.`);
        } else if (found.has(name)) {
          problems.push(`"## ${name}" appears twice.`);
        }
        current = name;
        found.set(name, "");
        continue;
      }
      if (/<\/?[a-z][\w-]*(?=[\s/>]|$)/i.test(line.replace(/`[^`]+`/g, ""))) {
        problems.push(
          `"${line.trim()}" has raw HTML, which is never shown. Use Markdown, or backticks for code.`,
        );
      }
    }
    if (current !== undefined) {
      found.set(current, `${found.get(current)}${line}\n`);
    } else if (line.trim()) {
      problems.push(`"${line.trim()}" comes before the first section.`);
    }
  }
  if (inComment) problems.push("A <!-- comment is never closed.");
  return {
    found: new Map([...found].map(([name, text]) => [name, text.trim()])),
    problems,
  };
}

/** Reads a folder of case studies. Any file it can't account for is an error. */
export async function readCaseStudies(
  folder: string,
  { drafts }: { drafts: boolean },
): Promise<CaseStudy[]> {
  const names = (await readdir(folder)).filter((name) => !name.startsWith("."));
  const studies = await Promise.all(
    names
      // Skipped before reading, so a build never touches a draft.
      .filter((name) => drafts || !name.endsWith(".draft.md"))
      // While writing, a new draft of a published case study stands in for it.
      .filter(
        (name) =>
          !drafts || !names.includes(name.replace(/\.md$/, ".draft.md")),
      )
      .map(async (name) =>
        parseCaseStudy(name, await readFile(path.join(folder, name), "utf8")),
      ),
  );
  return studies.sort(
    (a, b) => a.order - b.order || a.slug.localeCompare(b.slug),
  );
}

/** The case studies to show. Drafts appear in `next dev` and nowhere else. */
export function getCaseStudies(): Promise<CaseStudy[]> {
  return readCaseStudies(
    path.join(
      process.cwd(),
      process.env.CASE_STUDIES_DIR ?? "content/case-studies",
    ),
    { drafts: process.env.NODE_ENV === "development" },
  );
}
