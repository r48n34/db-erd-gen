// @vitest-environment jsdom
import { Blob } from "node:buffer";
import { afterEach, expect, test, vi } from "vitest";
import { cleanup, waitFor } from "@testing-library/react";
import CodePreview from "../../src/components/common/CodePreview";
import { renderWithProviders } from "./testUtils";

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

test("renders plain code immediately and highlights each language on demand", async () => {
    // jsdom lacks Blob.stream(), used by Shiki to decompress its WASM engine.
    vi.stubGlobal("Blob", Blob);
    const preview = (language: string, code: string) => <CodePreview code={[{ fileName: "example", language, code }]} />;
    const { container, rerender } = renderWithProviders(preview("sql", "SELECT 1"));
    expect(container.querySelector("code")?.textContent).toBe("SELECT 1");
    for (const [language, code] of [
        ["sql", "SELECT 1"],
        ["ts", "type Post = string"],
        ["js", "const posts = []"],
        ["json", '{"posts": 1}'],
        ["tsx", "const page = <div />"],
    ]) {
        rerender(preview(language, code));
        await waitFor(
            () => {
                expect(container.querySelector("code")?.textContent).toBe(code);
                expect(container.querySelector("code span[style]")).toBeTruthy();
            },
            { timeout: 3000 },
        );
    }
});
