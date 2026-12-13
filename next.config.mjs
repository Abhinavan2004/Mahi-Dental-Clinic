import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const preview = process.env.MAHI_STATIC_PREVIEW === "1";
export default {
  ...(preview ? { output: "export", images: { unoptimized: true } } : {}),
  env: { NEXT_PUBLIC_STATIC_PREVIEW: preview ? "1" : "0" },
  distDir: process.env.MAHI_DEV ? ".next-dev" : ".next",
  devIndicators: false,
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: { cpus: 2 },
};

initOpenNextCloudflareForDev();
