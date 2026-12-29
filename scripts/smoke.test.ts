// @vitest-environment node
import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { checkPrivate, checkSite, readVersion, retry } from "./smoke";

const token = { id: "test-id", secret: "test-secret" };
const version = "a".repeat(64);
let server: Server | undefined;

async function serve(listener: RequestListener): Promise<string> {
  const started = createServer(listener);
  server = started;
  await new Promise<void>((resolve) => started.listen(0, "127.0.0.1", resolve));
  return `http://127.0.0.1:${(started.address() as AddressInfo).port}`;
}

afterEach(() => {
  server?.closeAllConnections();
  server?.close();
  server = undefined;
});

const login: RequestListener = (_request, response) => {
  response.writeHead(302, {
    location: "https://example.cloudflareaccess.com/cdn-cgi/access/login",
  });
  response.end();
};

const baseline = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), geolocation=(), microphone=()",
  "x-robots-tag": "noindex",
};

function site(
  overrides: { headline?: string; home?: object; missing?: object } = {},
) {
  const listener: RequestListener = (request, response) => {
    if (
      request.headers["cf-access-client-id"] !== token.id ||
      request.headers["cf-access-client-secret"] !== token.secret
    ) {
      return login(request, response);
    }
    if (request.url === "/version.txt") return response.end(`${version}\n`);
    if (request.url !== "/") {
      response.writeHead(404, { ...baseline, ...overrides.missing });
      return response.end();
    }
    response.writeHead(200, { ...baseline, ...overrides.home });
    response.end(`<h1>${overrides.headline ?? "DiarteJM"}</h1>`);
  };
  return listener;
}

describe("the privacy check", () => {
  it("passes when a visitor is sent to the login page", async () => {
    await expect(checkPrivate(await serve(login))).resolves.toBeUndefined();
  });

  it("fails when the site is public", async () => {
    const url = await serve((_request, response) => response.end("hello"));
    await expect(checkPrivate(url)).rejects.toThrow("not behind the login");
  });

  it("fails when only the home page is private", async () => {
    const url = await serve((request, response) =>
      request.url === "/" ? login(request, response) : response.end("hello"),
    );
    await expect(checkPrivate(url)).rejects.toThrow("/version.txt");
  });

  it("fails when only the page files are public", async () => {
    const url = await serve((request, response) =>
      request.url?.startsWith("/_next/")
        ? response.end("code")
        : login(request, response),
    );
    await expect(checkPrivate(url)).rejects.toThrow("/_next/");
  });

  it("does not accept a refusal or another redirect as proof", async () => {
    const refused = await serve((_request, response) => {
      response.writeHead(403);
      response.end();
    });
    await expect(checkPrivate(refused)).rejects.toThrow("status 403");
    server?.close();

    const lookalike = await serve((_request, response) => {
      response.writeHead(302, {
        location: "https://cloudflareaccess.com.example.com/",
      });
      response.end();
    });
    await expect(checkPrivate(lookalike)).rejects.toThrow("status 302");
  });
});

describe("the site check", () => {
  it("returns the live version when everything works", async () => {
    await expect(checkSite(await serve(site()), token)).resolves.toBe(version);
  });

  it("fails when the access token is refused", async () => {
    const url = await serve(site());
    await expect(checkSite(url, { ...token, id: "wrong" })).rejects.toThrow(
      "302",
    );
  });

  it("fails when the headline or a security header is missing", async () => {
    const headline = await serve(site({ headline: "Hello World" }));
    await expect(checkSite(headline, token)).rejects.toThrow("headline");
    server?.close();

    const home = await serve(site({ home: { "x-robots-tag": "all" } }));
    await expect(checkSite(home, token)).rejects.toThrow("home page is missing");
    server?.close();

    const missing = await serve(site({ missing: { "referrer-policy": "" } }));
    await expect(checkSite(missing, token)).rejects.toThrow(
      "404 page is missing the referrer-policy",
    );
  });

  it("rejects a version file that isn't a commit", async () => {
    const url = await serve((_request, response) => response.end("<html>"));
    await expect(readVersion(url, token)).rejects.toThrow("no version");
  });
});

describe("retry", () => {
  it("waits for a slow rollout, then gives up", async () => {
    let calls = 0;
    const failUntil = (success: number) => async () => {
      calls += 1;
      if (calls < success) throw new Error("not yet");
      return calls;
    };
    await expect(retry(failUntil(3), 3, 1)).resolves.toBe(3);
    calls = 0;
    await expect(retry(failUntil(4), 3, 1)).rejects.toThrow("not yet");
  });
});
