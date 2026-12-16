import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import node from "@astrojs/node";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "server",
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
  security: {
    allowedDomains: [
      { hostname: "localhost" },
      { hostname: "127.0.0.1" },
      { hostname: "bodiala.ge" },
      { hostname: "**.bodiala.ge" },
      { hostname: "bodiala.tarantula.ge" },
      { hostname: "**.tarantula.ge" },
    ],
  },
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      external: ["node:sqlite"],
    },
  },
});
