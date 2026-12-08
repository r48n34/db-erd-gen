// Minimal browser API shims so that store / util modules can be unit tested
// inside the Node test environment without pulling in a full DOM implementation.

class MemoryStorage implements Storage {
    private store = new Map<string, string>();

    get length(): number {
        return this.store.size;
    }

    clear(): void {
        this.store.clear();
    }

    getItem(key: string): string | null {
        return this.store.has(key) ? (this.store.get(key) as string) : null;
    }

    key(index: number): string | null {
        return Array.from(this.store.keys())[index] ?? null;
    }

    removeItem(key: string): void {
        this.store.delete(key);
    }

    setItem(key: string, value: string): void {
        this.store.set(key, String(value));
    }
}

const globalScope = globalThis as unknown as Record<string, unknown>;

if (typeof globalScope.localStorage === "undefined") {
    globalScope.localStorage = new MemoryStorage();
}

if (typeof globalScope.sessionStorage === "undefined") {
    globalScope.sessionStorage = new MemoryStorage();
}

// zustand's `persist` middleware resolves its storage through
// `createJSONStorage(() => window.localStorage)` at store creation time, so a
// `window` object has to exist before any store module is imported. Without it
// `createJSONStorage` swallows the ReferenceError and every store falls back to
// a non persisting setter.
if (typeof globalScope.window === "undefined") {
    globalScope.window = globalScope;
}

// Keep every test file isolated from the persisted state of the previous one.
(globalScope.localStorage as Storage).clear();
(globalScope.sessionStorage as Storage).clear();

// ---------------------------------------------------------------------------
// jsdom polyfills needed by Mantine and xyflow when a test file opts into the
// `jsdom` environment through a `@vitest-environment jsdom` docblock.
// ---------------------------------------------------------------------------

type MediaQueryListLike = {
    matches: boolean
    media: string
    onchange: null
    addListener: (listener: () => void) => void
    removeListener: (listener: () => void) => void
    addEventListener: (type: string, listener: () => void) => void
    removeEventListener: (type: string, listener: () => void) => void
    dispatchEvent: () => boolean
}

if (typeof globalScope.matchMedia === "undefined") {
    globalScope.matchMedia = (query: string): MediaQueryListLike => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => { },
        removeListener: () => { },
        addEventListener: () => { },
        removeEventListener: () => { },
        dispatchEvent: () => false,
    })
}

class NoopObserver {
    observe(): void { }
    unobserve(): void { }
    disconnect(): void { }
    takeRecords(): unknown[] { return [] }
}

if (typeof globalScope.ResizeObserver === "undefined") {
    globalScope.ResizeObserver = NoopObserver
}

if (typeof globalScope.IntersectionObserver === "undefined") {
    globalScope.IntersectionObserver = NoopObserver
}

// Mantine's `Autosize` textarea subscribes to font loading events through
// `document.fonts`, which jsdom does not implement.
if (typeof globalScope.document !== "undefined" && !(globalScope.document as Document & { fonts?: unknown }).fonts) {
    const noopFontFaceSet = {
        addEventListener: () => { },
        removeEventListener: () => { },
        ready: Promise.resolve(),
        load: () => Promise.resolve([]),
        check: () => true,
    };

    Object.defineProperty(globalScope.document, "fonts", {
        value: noopFontFaceSet,
        configurable: true,
        writable: true,
    });
}

if (typeof globalScope.DOMMatrixReadOnly === "undefined") {
    globalScope.DOMMatrixReadOnly = class {
        m22 = 1
        constructor(_transform?: string) { }
    }
}
