import { createShikiAdapter } from "@mantine/code-highlight";
import { createHighlighterCore } from "shiki/dist/core.mjs";
import { createOnigurumaEngine } from "shiki/dist/engine-oniguruma.mjs";
import wasm from "shiki/dist/wasm.mjs";

// The dynamically imported module shares one engine across all previews.
const highlighter = createHighlighterCore({
    engine: createOnigurumaEngine(wasm),
    themes: [],
    langs: [],
});

export const adapter = highlighter.then((engine) =>
    createShikiAdapter(async () => engine, {
        resolveLanguage(language) {
            switch (language) {
                case "ts":
                case "typescript":
                    return import("shiki/dist/langs/typescript.mjs");
                case "js":
                case "javascript":
                    return import("shiki/dist/langs/javascript.mjs");
                case "tsx":
                    return import("shiki/dist/langs/tsx.mjs");
                case "json":
                    return import("shiki/dist/langs/json.mjs");
                case "sql":
                    return import("shiki/dist/langs/sql.mjs");
            }
        },
    }),
);
