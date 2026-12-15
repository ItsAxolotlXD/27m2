// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const LOVABLE_ASSETS_TARGET = process.env["LOVABLE_PREVIEW_HOST"]?.trim()
  ? `https://${process.env["LOVABLE_PREVIEW_HOST"].trim()}`
  : "https://id-preview--1e670376-9939-4dbd-a73b-ab4782a777e4.lovable.app";

export default defineConfig({
  nitro: {
    // Vercel needs its Build Output API format; other hosts keep the Node server output.
    preset: process.env["VERCEL"] ? "vercel" : "node-server",
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    plugins: [
      {
        name: "strip-fluent-icons-dev-sourcemap",
        apply: "serve",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            if (!req.url?.includes("/node_modules/@fluentui/react-icons/")) {
              next();
              return;
            }
            const originalEnd = res.end.bind(res);
            res.end = ((chunk?: unknown, encoding?: unknown, cb?: unknown) => {
              if (
                !res.getHeader("content-encoding") &&
                (typeof chunk === "string" || Buffer.isBuffer(chunk))
              ) {
                const text = typeof chunk === "string" ? chunk : chunk.toString("utf8");
                const markerIdx = text.lastIndexOf("\n//# sourceMappingURL=data:");
                if (markerIdx !== -1) {
                  const stripped = text.slice(0, markerIdx);
                  res.setHeader("Content-Length", Buffer.byteLength(stripped, "utf8"));
                  return originalEnd(
                    stripped,
                    "utf8",
                    typeof encoding === "function"
                      ? (encoding as () => void)
                      : (cb as (() => void) | undefined),
                  );
                }
              }
              return originalEnd(chunk as never, encoding as never, cb as never);
            }) as typeof res.end;
            next();
          });
        },
      },
    ],
    optimizeDeps: {
      exclude: ["@fluentui/react-icons"],
      include: ["@griffel/react"],
    },
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
      proxy: {
        "/__l5e": {
          target: LOVABLE_ASSETS_TARGET,
          changeOrigin: true,
        },
      },
    },
  },
});
