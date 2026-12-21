import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;

// `next dev` is not a Worker. This loads the local D1 binding from wrangler.toml
// so server code can read env.DB. Skip it for `next build`, which has no request.
if (process.env.NODE_ENV === "development") {
  void import("@opennextjs/cloudflare").then(({ initOpenNextCloudflareForDev }) =>
    initOpenNextCloudflareForDev({ remoteBindings: false }),
  );
}
