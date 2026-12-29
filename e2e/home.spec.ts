import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the home page always loads and says whose site it is", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  const response = await page.goto("/", { waitUntil: "networkidle" });

  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "DiarteJM" }),
  ).toBeVisible();
  expect(problems).toEqual([]);
});

test("the home page can still be read without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: "DiarteJM" }),
  ).toBeVisible();
  await context.close();
});

test("an unknown address returns a real 404", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");

  expect(response?.status()).toBe(404);
});

test("every page is sent with the baseline security headers", async ({
  request,
}) => {
  for (const path of ["/", "/this-page-does-not-exist"]) {
    const headers = (await request.get(path)).headers();

    expect(headers).toMatchObject({
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "strict-origin-when-cross-origin",
      "permissions-policy": "camera=(), geolocation=(), microphone=()",
      "x-robots-tag": "noindex",
    });
  }
});

test("the home page has no serious accessibility violations", async ({
  page,
}, testInfo) => {
  await page.goto("/");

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
