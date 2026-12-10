import { useCallback, useEffect, useMemo, useState } from "react";
import { Portal } from "@mantine/core";
import { useViewportSize } from "@mantine/hooks";
import { Button, Group, Paper, Text } from "@mantine/core";

import useUiStore from "../../store/uiStore";
import useSettingStoreStore from "../../store/settingStore";
import { tourSteps } from "./tourSteps";

interface Rect {
    top: number
    left: number
    width: number
    height: number
}

const CARD_WIDTH = 320;
const VIEWPORT_MARGIN = 12;
const CARD_OFFSET = 12;

function elementRect(selector: string): Rect | null {
    const element = document.querySelector(selector);

    if (!element) {
        return null;
    }

    const box = element.getBoundingClientRect();

    // A target that is hidden by a responsive breakpoint has no box and must be
    // skipped rather than highlighted at 0x0.
    if (box.width === 0 || box.height === 0) {
        return null;
    }

    return { top: box.top, left: box.left, width: box.width, height: box.height };
}

/**
 * Guided tour of the editor surfaces.
 *
 * The overlay is a single element carrying a huge box shadow, which darkens the
 * page without having to punch a hole with four rectangles. Steps whose target
 * is missing (a hidden breakpoint) are skipped forward, and the tour is finished
 * when nothing is left to show.
 */
function Tour() {

    const active = useUiStore((state) => state.tour.active);
    const step = useUiStore((state) => state.tour.step);

    const setTourStep = useUiStore((state) => state.setTourStep);
    const stopTour = useUiStore((state) => state.stopTour);

    const adjustSingleSetting = useSettingStoreStore((state) => state.adjustSingleSetting);

    const { width: viewportWidth, height: viewportHeight } = useViewportSize();

    const [rect, setRect] = useState<Rect | null>(null);

    const finish = useCallback(() => {
        adjustSingleSetting("hasSeenTour", true);
        stopTour();
    }, [adjustSingleSetting, stopTour]);

    // Resolve the current step to a visible target, skipping forward when the
    // element is not on screen. Running until nothing is left finishes the tour.
    useEffect(() => {
        if (!active) {
            return;
        }

        const nextIndex = tourSteps.findIndex((candidate, index) =>
            index >= step && elementRect(candidate.target) !== null
        );

        if (nextIndex === -1) {
            finish();
            return;
        }

        if (nextIndex !== step) {
            setTourStep(nextIndex);
        }
    }, [active, step, setTourStep, finish]);

    const currentStep = active ? tourSteps[step] : undefined;

    const measure = useCallback(() => {
        if (!currentStep) {
            return;
        }

        const next = elementRect(currentStep.target);

        // The target disappeared between two frames (a panel closed, the window
        // shrank): keep the last known rect so the card does not jump to 0x0.
        if (next) {
            setRect(next);
        }
    }, [currentStep]);

    useEffect(() => {
        if (!active) {
            setRect(null);
            return;
        }

        measure();

        window.addEventListener("resize", measure);
        window.addEventListener("scroll", measure, true);

        return () => {
            window.removeEventListener("resize", measure);
            window.removeEventListener("scroll", measure, true);
        };
    }, [active, measure, viewportWidth, viewportHeight]);

    // Keyboard navigation: Esc exits, arrows move between steps.
    useEffect(() => {
        if (!active) {
            return;
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                event.preventDefault();
                finish();
                return;
            }

            if (event.key === "ArrowRight") {
                event.preventDefault();
                setTourStep(step + 1);
                return;
            }

            if (event.key === "ArrowLeft") {
                event.preventDefault();
                setTourStep(step - 1);
            }
        };

        window.addEventListener("keydown", onKeyDown);

        return () => window.removeEventListener("keydown", onKeyDown);
    }, [active, step, finish, setTourStep]);

    const cardPosition = useMemo(() => {
        if (!rect) {
            return {
                top: Math.max(VIEWPORT_MARGIN, (viewportHeight - 220) / 2),
                left: Math.max(VIEWPORT_MARGIN, (viewportWidth - CARD_WIDTH) / 2),
            };
        }

        const below = rect.top + rect.height + CARD_OFFSET;
        const above = rect.top - CARD_OFFSET - 200;
        const spaceBelow = viewportHeight - (rect.top + rect.height);

        const top = spaceBelow > 220
            ? below
            : Math.max(VIEWPORT_MARGIN, above);

        const left = Math.min(
            Math.max(VIEWPORT_MARGIN, rect.left),
            Math.max(VIEWPORT_MARGIN, viewportWidth - CARD_WIDTH - VIEWPORT_MARGIN)
        );

        return { top, left };
    }, [rect, viewportWidth, viewportHeight]);

    if (!active || !currentStep) {
        return null;
    }

    const isLast = step >= tourSteps.length - 1;

    return (
        <Portal>
            {rect && (
                <div
                    aria-hidden
                    style={{
                        position: "fixed",
                        top: rect.top,
                        left: rect.left,
                        width: rect.width,
                        height: rect.height,
                        borderRadius: 8,
                        boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.55)",
                        pointerEvents: "none",
                        zIndex: 400,
                        transition: "all 120ms ease-out",
                    }}
                />
            )}

            <Paper
                role="dialog"
                aria-modal="true"
                aria-label={currentStep.title}
                withBorder
                shadow="md"
                radius="md"
                p="md"
                style={{
                    position: "fixed",
                    top: cardPosition.top,
                    left: cardPosition.left,
                    width: CARD_WIDTH,
                    zIndex: 401,
                }}
            >
                <Text size="xs" c="dimmed" mb={4}>
                    Step {step + 1} of {tourSteps.length}
                </Text>

                <Text fw={600} size="sm">
                    {currentStep.title}
                </Text>

                <Text size="xs" c="dimmed" mt={6} mb="md">
                    {currentStep.body}
                </Text>

                <Group justify="space-between" wrap="nowrap">
                    <Button variant="subtle" color="gray" size="compact-xs" onClick={finish}>
                        Skip
                    </Button>

                    <Group gap={6} wrap="nowrap">
                        <Button
                            variant="default"
                            size="compact-xs"
                            onClick={() => setTourStep(Math.max(0, step - 1))}
                            disabled={step === 0}
                        >
                            Back
                        </Button>

                        <Button
                            size="compact-xs"
                            onClick={() => (isLast ? finish() : setTourStep(step + 1))}
                        >
                            {isLast ? "Done" : "Next"}
                        </Button>
                    </Group>
                </Group>
            </Paper>
        </Portal>
    );
}

export default Tour;
