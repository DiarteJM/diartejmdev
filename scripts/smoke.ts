import { fileURLToPath } from "node:url";

// Checks the deployed site. See docs/deploying.md for when each mode runs.
//   node scripts/smoke.ts private   a visitor without a login can't get in
//   node scripts/smoke.ts site      the right version works behind the login

const USER_AGENT = "diartejmdev-smoke-test";

// Keep in step with public/_headers.
const BASELINE_HEADERS = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), geolocation=(), microphone=()",
  "x-robots-tag": "noindex",
};

export interface AccessToken {
  id: string;
  secret: string;
}

function get(url: URL, headers: Record<string, string> = {}) {
  return fetch(url, {
    headers: { "User-Agent": USER_AGENT, ...headers },
    // Never follow redirects: the login redirect is what we look for, and the
    // access token must not travel to another address.
    redirect: "manual",
    signal: AbortSignal.timeout(10_000),
  });
}

/**
 * Throws unless a visitor without a login is sent to Cloudflare Access.
 * A 403 is not proof: Cloudflare can refuse a script and still let browsers in.
 */
export async function checkPrivate(siteUrl: string): Promise<void> {
  for (const path of [
    "/",
    "/version.txt",
    "/_next/static/probe.js",
    "/this-page-does-not-exist",
  ]) {
    const response = await get(new URL(path, siteUrl));
    const location = response.headers.get("location");
    const loginHost = location ? new URL(location, siteUrl).hostname : "";

    if (
      response.status !== 302 ||
      !loginHost.endsWith(".cloudflareaccess.com")
    ) {
      throw new Error(
        `${path} is not behind the login (status ${response.status}).`,
      );
    }
  }
}

function accessHeaders(token: AccessToken) {
  return {
    "CF-Access-Client-Id": token.id,
    "CF-Access-Client-Secret": token.secret,
  };
}

/** Returns the commit the live site was built from. */
export async function readVersion(
  siteUrl: string,
  token: AccessToken,
): Promise<string> {
  const response = await get(
    new URL("/version.txt", siteUrl),
    accessHeaders(token),
  );
  const version = (await response.text()).trim();
  if (response.status !== 200 || !/^[0-9a-f]{40,64}$/.test(version)) {
    throw new Error(`version.txt has no version (status ${response.status}).`);
  }
  return version;
}

/** Throws unless the site works for a logged-in visitor. Returns its version. */
export async function checkSite(
  siteUrl: string,
  token: AccessToken,
): Promise<string> {
  const headers = accessHeaders(token);
  const [home, missing, version] = await Promise.all([
    get(new URL("/", siteUrl), headers),
    get(new URL("/this-page-does-not-exist", siteUrl), headers),
    readVersion(siteUrl, token),
  ]);

  if (home.status !== 200) {
    throw new Error(`The home page returned ${home.status}, not 200.`);
  }
  if (!/<h1[^>]*>DiarteJM<\/h1>/.test(await home.text())) {
    throw new Error("The home page is missing its headline.");
  }
  if (missing.status !== 404) {
    throw new Error(`A missing page returned ${missing.status}, not 404.`);
  }
  for (const [page, response] of [
    ["home page", home],
    ["404 page", missing],
  ] as const) {
    for (const [name, expected] of Object.entries(BASELINE_HEADERS)) {
      if (response.headers.get(name) !== expected) {
        throw new Error(`The ${page} is missing the ${name} header.`);
      }
    }
  }
  return version;
}

/** Retries while a new version spreads across Cloudflare's network. */
export async function retry<T>(
  check: () => Promise<T>,
  attempts = 10,
  waitMs = 5_000,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await check();
    } catch (error) {
      if (attempt >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, waitMs));
    }
  }
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. See docs/deploying.md.`);
  return value;
}

async function main(mode: string | undefined): Promise<void> {
  const siteUrl = required("SITE_URL");
  // Checking some other private site would prove nothing about this one.
  if (!/^https:\/\/diartejmdev\.[a-z0-9-]+\.workers\.dev\/?$/.test(siteUrl)) {
    throw new Error("SITE_URL must be the diartejmdev workers.dev address.");
  }

  if (mode === "private") {
    await checkPrivate(siteUrl);
    console.log("A visitor without a login is sent to the login page.");
    return;
  }
  if (mode === "site") {
    const token = {
      id: required("ACCESS_CLIENT_ID"),
      secret: required("ACCESS_CLIENT_SECRET"),
    };
    // A full commit ID, or the 12 characters that Cloudflare versions carry.
    const expected = required("EXPECTED_VERSION");
    if (!/^[0-9a-f]{12,64}$/.test(expected)) {
      throw new Error(`EXPECTED_VERSION is not a commit: ${expected}`);
    }
    const version = await retry(async () => {
      const live = await checkSite(siteUrl, token);
      if (!live.startsWith(expected)) {
        throw new Error(`Version ${live} is live, not ${expected}.`);
      }
      return live;
    });
    console.log(version);
    return;
  }
  throw new Error("Usage: node scripts/smoke.ts private|site");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv[2]).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
