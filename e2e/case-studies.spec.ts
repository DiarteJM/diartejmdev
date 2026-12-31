import { expect, test } from "@playwright/test";
import { SAMPLE_URL } from "./sample";

const STUDY = `${SAMPLE_URL}/case-studies/paper-lantern-planner`;

test("a case study opens at its own address, with every section in order", async ({
  page,
}) => {
  const response = await page.goto(STUDY);

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Sample: the Paper Lantern planner | DiarteJM");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Sample: the Paper Lantern planner",
  );
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "Problem",
    "Constraints",
    "Decisions",
    "How it was verified",
    "Security",
    "How AI was used and checked",
    "Result",
    "What I learned",
  ]);
  await expect(page.getByText("Learning project")).toBeVisible();
});

test("a reader can go from the list to a case study and back", async ({
  page,
}) => {
  await page.goto(`${SAMPLE_URL}/case-studies`);

  await page.getByRole("link", { name: "the Paper Lantern planner" }).click();
  await expect(page).toHaveURL(STUDY);

  await page.getByRole("link", { name: "All case studies" }).click();
  await expect(page).toHaveURL(`${SAMPLE_URL}/case-studies`);
});

test("drafts and comments in the files never reach a build", async ({
  page,
  request,
}) => {
  const draft = await request.get(`${SAMPLE_URL}/case-studies/unfinished-kite`);
  expect(draft.status()).toBe(404);

  await page.goto(`${SAMPLE_URL}/case-studies`);
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(1);

  const html = await (await request.get(STUDY)).text();
  expect(html).not.toContain("must never reach the page");
});

test("sample content is not in the site that gets deployed", async ({
  request,
}) => {
  const study = await request.get("/case-studies/paper-lantern-planner");
  expect(study.status()).toBe(404);

  const list = await request.get("/case-studies");
  expect(list.status()).toBe(200);
  expect(await list.text()).not.toContain("Paper Lantern");
});
