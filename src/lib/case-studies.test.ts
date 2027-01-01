// @vitest-environment node
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { parseCaseStudy, readCaseStudies, SECTIONS } from "./case-studies";

const DETAILS = {
  title: "Paper planes",
  summary: "Folding them.",
  role: "Folder",
  kind: "personal",
  order: "1",
};

function file({
  details = DETAILS as Record<string, string>,
  sections = Object.fromEntries(SECTIONS.map((name) => [name, "Words."])),
} = {}) {
  const front = Object.entries(details).map(([key, value]) => `${key}: ${value}`);
  const body = Object.entries(sections).map(
    ([name, text]) => `## ${name}\n\n${text}\n`,
  );
  return `---\n${front.join("\n")}\n---\n\n${body.join("\n")}`;
}

function sectionsWith(changes: Record<string, string>) {
  return {
    ...Object.fromEntries(SECTIONS.map((name) => [name, "Words."])),
    ...changes,
  };
}

function without(name: string) {
  return Object.fromEntries(
    SECTIONS.filter((section) => section !== name).map((section) => [
      section,
      "Words.",
    ]),
  );
}

describe("a complete case study", () => {
  it("is read with its address, details and sections", () => {
    const study = parseCaseStudy("paper-planes.md", file());

    expect(study).toMatchObject({
      slug: "paper-planes",
      title: "Paper planes",
      kind: "personal",
      draft: false,
      missing: [],
    });
    expect(study.sections).toEqual(
      SECTIONS.map((name) => ({ name, body: "Words." })),
    );
  });

  it("shows its sections in the agreed order, whatever the file's order", () => {
    const reversed = Object.fromEntries(
      [...SECTIONS].reverse().map((name) => [name, "Words."]),
    );
    const study = parseCaseStudy("a.md", file({ sections: reversed }));

    expect(study.sections.map(({ name }) => name)).toEqual([...SECTIONS]);
  });

  it("can have Windows line endings", () => {
    const study = parseCaseStudy("a.md", file().replaceAll("\n", "\r\n"));

    expect(study.sections).toHaveLength(SECTIONS.length);
  });

  it("can show headings inside a code block", () => {
    const code = "````md\n```\n## Not a section\n```\n# Nor this\n````";
    const study = parseCaseStudy(
      "a.md",
      file({ sections: sectionsWith({ Security: code }) }),
    );

    expect(study.sections[4]?.body).toBe(code);
  });
});

describe("an incomplete case study", () => {
  it.each(SECTIONS)("is refused without %s", (name) => {
    expect(() =>
      parseCaseStudy("a.md", file({ sections: without(name) })),
    ).toThrow(`"## ${name}" is missing`);
  });

  it.each([
    ["nothing", ""],
    ["only a comment", "<!-- ask about this -->"],
    ["a TODO", "It was TODO faster."],
    ["a TBD", "TBD"],
  ])("is refused when a section has %s", (_case, text) => {
    expect(() =>
      parseCaseStudy("a.md", file({ sections: sectionsWith({ Result: text }) })),
    ).toThrow('"## Result" is missing, empty or has a TODO');
  });

  it("is refused for a section that isn't in the template", () => {
    const sections = sectionsWith({ Budget: "Words." });

    expect(() => parseCaseStudy("a.md", file({ sections }))).toThrow(
      '"## Budget" is not one of the agreed sections',
    );
  });

  it("is refused for a repeated section or text outside one", () => {
    expect(() => parseCaseStudy("a.md", `${file()}\n## Result\n\nMore.`)).toThrow(
      '"## Result" appears twice',
    );
    expect(() =>
      parseCaseStudy("a.md", file().replace("## Problem", "Lost.\n\n## Problem")),
    ).toThrow('"Lost." comes before the first section');
  });

  it("is refused without its details, or with a kind readers won't know", () => {
    const { role, ...noRole } = DETAILS;
    expect(role).toBeDefined();

    expect(() => parseCaseStudy("a.md", file({ details: noRole }))).toThrow(
      "role",
    );
    expect(() =>
      parseCaseStudy("a.md", file({ details: { ...DETAILS, kind: "award" } })),
    ).toThrow("kind");
    expect(() =>
      parseCaseStudy("a.md", file({ details: { ...DETAILS, client: "X" } })),
    ).toThrow("client");
    expect(() => parseCaseStudy("a.md", "## Problem")).toThrow("---");
  });

  it("is refused for raw HTML, which would vanish from the page", () => {
    const attempt = (text: string) => () =>
      parseCaseStudy("a.md", file({ sections: sectionsWith({ Result: text }) }));

    expect(attempt("<div>Hidden</div>")).toThrow("raw HTML");
    expect(attempt("Use `<div>`, or see <https://example.com>.")).not.toThrow();
  });

  it("names the file when its details aren't valid YAML", () => {
    const source = file({ details: { ...DETAILS, title: "Planes: a: story" } });
    const attempt = () => parseCaseStudy("a.md", `${source}\n## Budget\n`);

    expect(attempt).toThrow("a.md can't be used");
    expect(attempt).toThrow("## Budget");
  });

  it("lists every problem at once", () => {
    const attempt = () =>
      parseCaseStudy("a.md", file({ sections: { Problem: "Words." } }));

    expect(attempt).toThrow("## Constraints");
    expect(attempt).toThrow("## What I learned");
  });
});

describe("a comment", () => {
  const read = (text: string) =>
    parseCaseStudy("a.md", file({ sections: sectionsWith({ Problem: text }) }))
      .sections;

  it("is removed whole, even with a heading or blank line inside", () => {
    const sections = read(
      "Seen.<!-- hidden -->\n\nAlso <!-- secret\n\n## Security\n\nsecret --> seen.",
    );

    expect(sections[0]?.body).toBe("Seen.\n\nAlso \n seen.");
    expect(sections).toHaveLength(SECTIONS.length);
    expect(JSON.stringify(sections)).not.toMatch(/hidden|secret/);
  });

  it("stays when it is shown as code", () => {
    const text = "Write `<!-- note -->`.\n\n```\n<!-- note -->\n```";

    expect(read(text)[0]?.body).toBe(text);
  });

  it("is removed from between code and other comments", () => {
    const text = "A `b` <!-- one -->c<!-- two --> `<!-- d -->` e<!-- three -->";

    expect(read(text)[0]?.body).toBe("A `b` c `<!-- d -->` e");
  });

  it("must be closed", () => {
    expect(() => read("Words. <!-- secret")).toThrow("never closed");
  });
});

describe("a folder of case studies", () => {
  let folder: string;
  const add = (name: string, text: string) =>
    writeFile(path.join(folder, name), text);

  beforeEach(async () => {
    folder = await mkdtemp(path.join(tmpdir(), "case-studies-"));
  });
  afterEach(() => rm(folder, { recursive: true }));

  it("never publishes a draft, finished or not", async () => {
    await add("live.md", file());
    await add("finished.draft.md", file());
    await add("started.draft.md", file({ sections: { Problem: "Words." } }));

    const published = await readCaseStudies(folder, { drafts: false });

    expect(published.map(({ slug }) => slug)).toEqual(["live"]);
  });

  it("shows drafts while writing, and says what is missing", async () => {
    await add("started.draft.md", file({ sections: { Problem: "Words." } }));

    const [draft] = await readCaseStudies(folder, { drafts: true });

    expect(draft).toMatchObject({ slug: "started", draft: true });
    expect(draft?.missing).toEqual(SECTIONS.slice(1));
  });

  it("shows a new draft in place of the published version while writing", async () => {
    await add("live.md", file());
    await add("live.draft.md", file());

    const writing = await readCaseStudies(folder, { drafts: true });
    const published = await readCaseStudies(folder, { drafts: false });

    expect(writing.map(({ draft }) => draft)).toEqual([true]);
    expect(published.map(({ draft }) => draft)).toEqual([false]);
  });

  it("refuses a file it can't account for", async () => {
    for (const name of ["Study.md", "study.DRAFT.md", "study.txt"]) {
      await add(name, file());
      await expect(readCaseStudies(folder, { drafts: false })).rejects.toThrow(
        name,
      );
      await rm(path.join(folder, name));
    }
  });

  it("fails when one published file is incomplete", async () => {
    await add("live.md", file());
    await add("broken.md", file({ sections: without("Security") }));

    await expect(readCaseStudies(folder, { drafts: false })).rejects.toThrow(
      "broken.md",
    );
  });

  it("puts them in the chosen order", async () => {
    await add("a.md", file({ details: { ...DETAILS, order: "2" } }));
    await add("b.md", file());

    const studies = await readCaseStudies(folder, { drafts: false });

    expect(studies.map(({ slug }) => slug)).toEqual(["b", "a"]);
  });
});
