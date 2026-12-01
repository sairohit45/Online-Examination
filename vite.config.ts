import { defineConfig, type PluginOption } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // lovable-tagger is only available in the Lovable platform environment
  let componentTagger: (() => unknown) | null = null;
  if (mode === "development") {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      componentTagger = require("lovable-tagger").componentTagger;
    } catch {
      // Not available outside Lovable platform — skip silently
    }
  }

  return {
    server: {
      host: "::",
      port: 5173,
    },
    build: {
      outDir: "dist",
      sourcemap: false,
      minify: "terser",
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return undefined;
            if (
              id.includes("jspdf") ||
              id.includes("xlsx") ||
              id.includes("mammoth") ||
              id.includes("html2canvas")
            ) {
              return "vendor-docs";
            }
            if (id.includes("recharts") || id.includes("d3-")) {
              return "vendor-charts";
            }
            if (id.includes("@monaco-editor") || id.includes("monaco-editor")) {
              return "vendor-monaco";
            }
            if (id.includes("three")) {
              return "vendor-three";
            }
            if (id.includes("@mui") || id.includes("@emotion")) {
              return "vendor-mui";
            }
            if (
              id.includes("react-router") ||
              /[\\/]node_modules[\\/]react(-dom)?[\\/]/.test(id)
            ) {
              return "vendor-react";
            }
            return undefined;
          },
        },
      },
    },
    plugins: ([
      react(),
      mode === "development" && componentTagger ? componentTagger() : null,
    ].filter(Boolean) as PluginOption[]),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
