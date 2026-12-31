import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // v1 has no server. See docs/adr/0001-static-export.md.
  output: "export",
  poweredByHeader: false,
  // Sample content gets its own folder, so it can never end up in out/ and deploy.
  ...(process.env.CASE_STUDIES_DIR && { distDir: "out-sample" }),
};

export default nextConfig;
