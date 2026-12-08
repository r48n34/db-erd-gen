import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Dedicated Vitest config.
// It is intentionally separate from `vite.config.ts` so that the dev/build only
// plugins (code-inspector, sitemap) are not started for the test runner.
export default defineConfig({
    plugins: [react()],
    test: {
        include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
        environment: "node",
        setupFiles: ["./test/setup.ts"],
        globals: false,
        restoreMocks: true,
        coverage: {
            provider: "v8",
            reporter: ["text", "html"],
            include: [
                "src/utilis/**",
                "src/store/**",
                "src/interface/**",
                "src/data/**",
                "src/i18n.ts",
                "src/i18n/**",
            ],
        },
    },
});
