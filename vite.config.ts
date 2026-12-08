import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import Sitemap from "vite-plugin-sitemap";
import { codeInspectorPlugin } from "code-inspector-plugin";

// https://vitejs.dev/config/
export default defineConfig(({ command }) => {
    if (command === "serve") { // dev
        return {
            plugins: [
                codeInspectorPlugin({
                    bundler: "vite",
                    hotKeys: ["altKey"],
                }),
                react(),
            ],
            build: {
                sourcemap: false,
            },
        };
    } else {
        // command === 'build'
        return {
            plugins: [
                react(),
                Sitemap(),
            ],
            build: {
                sourcemap: false,
                // Vite 8 uses Rolldown + Oxc: `esbuild.drop` is no longer honoured.
                // Dropping console/debugger calls is now done by the Oxc minifier.
                rolldownOptions: {
                    output: {
                        minify: {
                            compress: {
                                dropConsole: true,
                                dropDebugger: true,
                            },
                        },
                    },
                },
            },
            server: {
                port: 5174,
                strictPort: true,
                host: true,
                origin: "http://0.0.0.0:5174",
            },
        };
    }
});
