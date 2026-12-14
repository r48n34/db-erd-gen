import "@mantine/code-highlight/styles.css";
import { useEffect, useState } from "react";
import {
    CodeHighlightAdapterProvider,
    CodeHighlightTabs,
    plainTextAdapter,
    type CodeHighlightTabsProps,
} from "@mantine/code-highlight";

export default function CodePreview(props: CodeHighlightTabsProps) {
    const [adapter, setAdapter] = useState(plainTextAdapter);

    useEffect(() => {
        // Keep copy, tabs and downloads usable even if the engine fails to load.
        import("../../utilis/highlighter")
            .then((module) => module.adapter)
            .then(setAdapter)
            .catch(() => setAdapter(plainTextAdapter));
    }, []);

    return (
        <CodeHighlightAdapterProvider adapter={adapter}>
            <CodeHighlightTabs {...props} />
        </CodeHighlightAdapterProvider>
    );
}
