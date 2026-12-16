import path from "node:path";
/** Static export for GitHub Pages. BASE_PATH is set by the deploy workflow (e.g. /nsbiadhi). */
const basePath = process.env.BASE_PATH || "";
export default {
  output: "export",
  basePath,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
  trailingSlash: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  webpack(config) {
    config.resolve.alias["@"] = path.resolve(process.cwd(), "src");
    return config;
  },
};
