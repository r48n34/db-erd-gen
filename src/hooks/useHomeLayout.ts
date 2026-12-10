import { useEffect, useState } from "react";

export type HomeLayout = "desktop" | "laptop" | "tablet" | "phone";

function readLayout(): HomeLayout {
    const width = window.innerWidth;
    if (width >= 1440) return "desktop";
    if (width >= 1024) return "laptop";
    if (width >= 640) return "tablet";
    return "phone";
}

/** The breakpoint the home page pictures are drawn for. Read once, then on resize. */
export function useHomeLayout(): HomeLayout {
    const [layout, setLayout] = useState<HomeLayout>(readLayout);

    useEffect(() => {
        const onResize = () => setLayout(readLayout());
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, []);

    return layout;
}

export default useHomeLayout;
