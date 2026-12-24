import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@xenova/transformers"],
  // Read at run time (native binding, policy pages), so the tracer does not see them.
  outputFileTracingIncludes: {
    "/api/chat": ["node_modules/onnxruntime-node/bin/napi-v3/linux/x64/*", "content/knowledge/*.md"],
  },
  // onnxruntime ships binaries for every platform; the server only needs Linux x64.
  outputFileTracingExcludes: {
    "/api/chat": [
      "node_modules/onnxruntime-node/bin/napi-v3/{darwin,win32}/**",
      "node_modules/onnxruntime-node/bin/napi-v3/linux/arm64/**",
    ],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
