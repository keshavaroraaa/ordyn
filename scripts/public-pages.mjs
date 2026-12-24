import { readFile, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

// Serve public information without requiring JS. Keep private routes on the empty SPA shell.
const vite = await createServer({
  root: "client",
  configFile: false,
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const dir = "client/dist";
  const shell = await readFile(dir + "/index.html", "utf8");
  await writeFile(dir + "/app.html", shell);
  for (const [page, path, file] of [
    ["Landing", "/", "index"],
    ["Privacy", "/privacy", "privacy"],
  ]) {
    const { default: Page } = await vite.ssrLoadModule("/src/pages/" + page + ".jsx");
    const html = renderToStaticMarkup(
      createElement(MemoryRouter, { initialEntries: [path] }, createElement(Page)),
    );
    const output = shell.replace('<div id="root"></div>', () => '<div id="root">' + html + '</div>');
    if (!output.includes(path === "/" ? 'href="/privacy"' : "Ordyn privacy policy"))
      throw new Error("Missing public content on " + path);
    await writeFile(dir + "/" + file + ".html", output);
  }
} finally {
  await vite.close();
}
