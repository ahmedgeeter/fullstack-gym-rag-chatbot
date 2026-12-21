import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@xenova/transformers"],
  // Loaded by the native binding at run time, so the tracer does not see it.
  outputFileTracingIncludes: {
    "/api/chat": ["node_modules/onnxruntime-node/bin/napi-v3/linux/x64/*"],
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
