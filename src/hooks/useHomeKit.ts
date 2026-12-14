import { useEffect, useState } from "react";
import homeCss from "../styles/homePage.css?inline";

/**
 * Loads the home page design kit (tasteskill) for the /home route only.
 *
 * The kit is plain CSS + ES modules served from public/assets. It is injected on
 * mount and removed on unmount so the editor route keeps its own styles.
 */

const KIT_STYLES = [
    "/assets/system.css",
    "/assets/ui/cards.css",
    "/assets/ui/base.css",
    "/assets/ui/code/fragment.css",
    "/assets/ui/toggles/fragment.css",
    "/assets/ui/window/fragment.css",
    "/assets/motion/motion.css",
    "/assets/layout/layout.css",
];

const KIT_MODULES = [
    "/assets/system.js",
    "/assets/motion/motion.js",
    "/assets/moments/moments.js",
];

const FONT_HREF =
    "https://fonts.googleapis.com/css2?family=Onest:wght@400..700&family=JetBrains+Mono:wght@400..500&display=swap";

// palette: cool-grey-cobalt, type: onest + jetbrains mono.
// The muted grey is the darkest one that keeps body text at 7:1 on the page ground.
const PALETTE_CSS = `:root {
  --p-bg: #eef0f3;
  --p-surface: #e2e5ea;
  --p-ink: #0b0c0e;
  --p-muted: #434850;
  --p-accent: #1f2de6;
  --p-accent-ink: #ffffff;
  --p-action: #1f2de6;
  --p-action-ink: #ffffff;
  --p-inv-bg: #0b0c0e;
  --p-inv-surface: #17181a;
  --p-inv-ink: #eef0f3;
  --p-inv-muted: #8e8f92;
  --p-inv-accent: #eef0f3;
  --p-inv-accent-ink: #0b0c0e;
  --p-inv-action: #eef0f3;
  --p-inv-action-ink: #0b0c0e;
  --font-display: "Onest", system-ui, sans-serif;
  --font-text: "Onest", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 400;
  --display-tracking: -0.035em;
  --display-tracking-xl: -0.04em;
}`;

const HTML_ATTRS: Array<[string, string]> = [
    ["data-type", "software"],
    ["data-radius", "sharp"],
    ["data-buttons", "solid"],
    ["data-motion", "on"],
    ["data-ground", "sky"],
];

const HTML_CLASSES = ["hp-root", "m-enter", "mo-js"];

const HEAD_METAS: Array<[string, string]> = [
    ["page-type", "software"],
    ["site-kind", "software"],
];

/**
 * Runtime import of a kit module.
 *
 * The kit files live in public/ and must reach the browser untouched, so they
 * are imported through a function the bundler cannot see: a source-level
 * `import(url)` is analysed by Vite, which refuses to serve a /public file as a
 * module and answers with an error overlay.
 */
const importAtRuntime = new Function("url", "return import(url)") as (url: string) => Promise<any>;

function loadModule(url: string): Promise<any> {
    return importAtRuntime(url);
}

// Every kit module starts itself the first time it is imported. Calling init() again on
// that same page would bind the nav toggle twice (one click, two handlers, no change),
// so init() is only called when the module is already loaded: a later visit to the route.
const started = new Set<string>();

export function useHomeKit(): boolean {
    const [ready, setReady] = useState(false);

    useEffect(() => {
        const root = document.documentElement;
        const nodes: Element[] = [];
        const undo: Array<() => void> = [];
        let cancelled = false;

        const setAttr = (name: string, value: string) => {
            const prev = root.getAttribute(name);
            root.setAttribute(name, value);
            undo.push(() => (prev === null ? root.removeAttribute(name) : root.setAttribute(name, prev)));
        };

        const addMeta = (name: string, content: string) => {
            const meta = document.createElement("meta");
            meta.name = name;
            meta.content = content;
            document.head.appendChild(meta);
            nodes.push(meta);
        };

        const addStyle = (css: string, id: string) => {
            const style = document.createElement("style");
            style.id = id;
            style.textContent = css;
            document.head.appendChild(style);
            nodes.push(style);
        };

        const addStylesheet = (href: string, id: string) =>
            new Promise<void>((resolve) => {
                const link = document.createElement("link");
                link.rel = "stylesheet";
                link.href = href;
                link.id = id;
                link.onload = () => resolve();
                link.onerror = () => resolve();
                document.head.appendChild(link);
                nodes.push(link);
            });

        HTML_ATTRS.forEach(([name, value]) => setAttr(name, value));
        HTML_CLASSES.forEach((name) => {
            root.classList.add(name);
            undo.push(() => root.classList.remove(name));
        });
        HEAD_METAS.forEach(([name, content]) => addMeta(name, content));
        addMeta("description", "Draw tables and foreign keys, then export the schema as SQL, Prisma, Drizzle, Knex or Zod. Free forever, MIT licensed.");
        void addStylesheet(FONT_HREF, "hp-fonts");

        const prevTitle = document.title;
        document.title = "DB graphers: schema design in the browser";
        undo.push(() => {
            document.title = prevTitle;
        });

        // Download the behaviours alongside the styles. Running them must wait
        // for the page markup because each module binds its handlers on import.
        for (const url of KIT_MODULES) {
            const link = document.createElement("link");
            link.rel = "modulepreload";
            link.href = url;
            document.head.appendChild(link);
            nodes.push(link);
        }

        const enterTimer = window.setTimeout(() => root.classList.add("m-enter-done"), 700);

        Promise.all(KIT_STYLES.map((href, i) => addStylesheet(href, `hp-kit-${i}`))).then(() => {
            if (cancelled) return;
            // the palette and the page's own rules come last, so they win over the kit's defaults
            addStyle(PALETTE_CSS, "hp-palette");
            addStyle(homeCss, "hp-page-style");
            setReady(true);
        });

        return () => {
            cancelled = true;
            window.clearTimeout(enterTimer);
            root.classList.remove("m-enter-done");
            undo.forEach((fn) => fn());
            nodes.forEach((node) => node.remove());
        };
    }, []);

    useEffect(() => {
        if (!ready) return;
        let cancelled = false;

        (async () => {
            for (const url of KIT_MODULES) {
                if (cancelled) return;
                try {
                    const mod = await loadModule(url);
                    if (cancelled) return;
                    const first = !started.has(url);
                    started.add(url);
                    if (!first && mod?.default && typeof mod.default.init === "function") {
                        mod.default.init();
                    }
                    if (typeof mod?.mountAll === "function") {
                        await mod.mountAll();
                    }
                } catch (err) {
                    console.error("home kit module failed", url, err);
                }
            }
        })();

        return () => {
            cancelled = true;
            loadModule("/assets/moments/moments.js")
                .then((mod) => mod?.unmountAll?.())
                .catch(() => undefined);
        };
    }, [ready]);

    return ready;
}

export default useHomeKit;
