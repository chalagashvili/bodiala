// Preload only the static graph for this page's Astro island. The globe and modals stay lazy.
export function entryHints() {
  return {
    name: "bodiala-entry-hints",
    apply: "build",
    generateBundle(_, bundle) {
      const entries = Object.values(bundle).filter((x) => x.type === "chunk" && x.isEntry);
      const pages = ["HomePage", "ExploreWorkspace", "TourConfigurator", "AdminStudio"];
      if (!entries.some((chunk) => pages.includes(chunk.name))) return;
      const graph = {};
      for (const page of pages) {
        const files = new Set();
        function add(chunk) {
          if (!chunk || chunk.type !== "chunk" || files.has(chunk.fileName)) return;
          files.add(chunk.fileName);
          chunk.imports.forEach((file) => add(bundle[file]));
        }
        add(entries.find((e) => e.name === page));
        add(entries.find((e) => e.name === "client"));
        graph[page] = Array.from(files, (file) => "/" + file);
      }
      this.emitFile({ type: "asset", fileName: "_astro/island-hints.json", source: JSON.stringify(graph) });
    },
  };
}
