import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { SAMPLE_URL } from "./sample";

// What every page must get right. Add each new page here.
const PAGES = [
  { name: "home page", path: "/" },
  { name: "404 page", path: "/this-page-does-not-exist" },
  { name: "empty case study list", path: "/case-studies" },
  { name: "case study list", path: `${SAMPLE_URL}/case-studies` },
  {
    name: "case study page",
    path: `${SAMPLE_URL}/case-studies/paper-lantern-planner`,
  },
];

for (const { name, path } of PAGES) {
  test(`the ${name} has no serious accessibility violations`, async ({
    page,
  }, testInfo) => {
    await page.goto(path);

    const { violations } = await new AxeBuilder({ page }).analyze();
    const blocking = violations.filter(
      ({ impact }) => impact === "serious" || impact === "critical",
    );
    for (const { id, impact, help } of violations) {
      testInfo.annotations.push({
        type: "accessibility",
        description: `${impact}: ${id}, ${help}`,
      });
    }

    expect(blocking.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
  });

  test(`the ${name} fits phone, tablet and desktop widths`, async ({
    page,
  }) => {
    for (const width of [320, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);

      const contentWidth = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(contentWidth, `at ${width}px`).toBeLessThanOrEqual(width);
    }
  });

  test(`every link on the ${name} can be reached and seen by keyboard`, async ({
    page,
  }) => {
    await page.goto(path);
    const links = page.getByRole("link");

    for (const link of await links.all()) {
      await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
      await expect(link).toBeInViewport({ ratio: 1 });
      await expect(link).not.toHaveCSS("outline-style", "none");
    }
  });

  test(`the ${name} loads everything from this site`, async ({
    page,
    baseURL,
  }) => {
    const elsewhere: string[] = [];
    const site = new URL(path, baseURL).origin;
    page.on("request", (request) => {
      if (new URL(request.url()).origin !== site) {
        elsewhere.push(request.url());
      }
    });

    await page.goto(path, { waitUntil: "networkidle" });

    expect(elsewhere).toEqual([]);
  });

  test(`the ${name} has no inline styles`, async ({ request }) => {
    // The content security policy planned for launch blocks them.
    const html = await (await request.get(path)).text();

    expect(html).not.toMatch(/<style|\sstyle=/i);
  });
}

test("the skip link moves the keyboard past the header", async ({ page }) => {
  await page.goto("/");

  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to main content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(page.getByRole("main").getByRole("link").first()).toBeFocused();
});

test("a lost visitor can get from the 404 page to the home page", async ({
  page,
}) => {
  await page.goto("/this-page-does-not-exist");
  await expect(page).toHaveTitle("Page not found | DiarteJM");

  await page.getByRole("link", { name: "Go to the home page" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: "DiarteJM" }),
  ).toBeVisible();
});
