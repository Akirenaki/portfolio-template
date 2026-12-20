import { projects } from "./src/data/projects.js";
import { writing } from "./src/data/writing.js";
import { getGitHubPagesBase } from "./scripts/github-pages-base.js";

const siteBase = getGitHubPagesBase(process.env.GITHUB_REPOSITORY);

// Framework-mode build config, sitting alongside vite.config.js.
// appDirectory keeps route modules resolving from src/ instead of the
// framework's default app/, so page/component files didn't need to move.
export default {
  appDirectory: "src",

  // Match vite.config.js. Project-site prerender output is flattened by
  // scripts/prepare-pages-output.mjs after the framework build.
  basename: siteBase ? `${siteBase}/` : "/",

  // ssr:false + a concrete prerender path list means: no runtime Node
  // server, every route below is rendered to a real static HTML file at
  // build time (build/client/work/index.html, etc.), and that's the whole
  // deployment - matches how GitHub Pages already serves this site.
  ssr: false,
  async prerender() {
    return [
      "/",
      "/work",
      "/writing",
      "/about",
      "/contact",
      "/print",
      ...projects.map((project) => `/work/${project.slug}`),
      ...writing.map((w) => `/writing/${w.slug}`),
      // The catch-all route, rendered once. scripts/build-404.mjs copies it to
      // build/client/404.html, the file GitHub Pages serves for any address
      // that matches no page. Not in the sitemap (it is noindex).
      "/404",
    ];
  },
};
