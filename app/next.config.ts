import type { NextConfig } from "next";
import { resolve } from "node:path";

const root = resolve(__dirname);

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: root,
  turbopack: { root },
  poweredByHeader: false
};

export default nextConfig;
