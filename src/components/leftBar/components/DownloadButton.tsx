import { useReactFlow, getNodesBounds, getViewportForBounds } from "@xyflow/react";
import { notifyError } from "../../../utilis/notificationUtilis";
import { ActionIcon, Tooltip } from "@mantine/core";
import { IconCamera } from "@tabler/icons-react";

function downloadImage(dataUrl: string) {
    const a = document.createElement("a");

    a.setAttribute("download", "reactflow.png");
    a.setAttribute("href", dataUrl);
    a.click();
}

function DownloadButton() {
    const { getNodes } = useReactFlow();

    const onClick = async () => {
        const viewport = document.querySelector<HTMLElement>(".react-flow__viewport");
        if (!viewport) return;

        const imageWidth = 1024;
        const imageHeight = 768;

        const nodesBounds = getNodesBounds(getNodes());
        const transform = getViewportForBounds(nodesBounds, imageWidth, imageHeight, 0, 2);

        try {
            const { toPng } = await import("html-to-image");
            const dataUrl = await toPng(viewport, {
                backgroundColor: "#1a365d",
                width: imageWidth,
                height: imageHeight,
                style: {
                    width: `${imageWidth}px`,
                    height: `${imageHeight}px`,
                    transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})`,
                },
            });
            downloadImage(dataUrl);
        } catch {
            notifyError("Image export failed", "Please try downloading the diagram again.");
        }
    };

    return (
        <>
            <Tooltip label="Download Image">
                <ActionIcon size={"md"} radius={"lg"} variant="light" onClick={onClick} title="Download Image">
                    <IconCamera size={16} />
                </ActionIcon>
            </Tooltip>
        </>
    );
}

export default DownloadButton;
