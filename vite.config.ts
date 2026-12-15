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
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            if (id.includes("@mui/") || id.includes("@emotion/")) return "mui-vendor";
            if (id.includes("recharts") || id.includes("d3-")) return "charts-vendor";
            if (id.includes("three") || id.includes("vanta")) return "three-vendor";
            if (id.includes("framer-motion") || id.includes("gsap")) return "motion-vendor";
            if (id.includes("@monaco-editor") || id.includes("monaco-editor")) return "monaco-vendor";
            if (id.includes("jspdf") || id.includes("xlsx") || id.includes("mammoth")) return "docs-vendor";
            if (id.includes("react-dom") || id.includes("react-router")) return "react-vendor";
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
