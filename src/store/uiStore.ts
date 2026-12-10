import { create } from 'zustand'

/**
 * Ephemeral UI state: which overlay is open and which table the canvas should
 * fly to.
 *
 * None of this belongs in the schema store (it must not be persisted) and none
 * of it can live in a single component, because the command palette has to be
 * able to open a dialog that another component owns.
 */
interface UiState {
    paletteOpen: boolean
    shortcutsOpen: boolean
    templatesOpen: boolean
    saveSchemeOpen: boolean

    tour: {
        active: boolean
        step: number
    }

    /** Monotonic request the canvas reacts to; `seq` makes repeats re-trigger. */
    focusRequest: { tableName: string, seq: number } | null

    /** Bumped by "New table" so the sidebar form can open itself. */
    createTableSignal: number

    openPalette: () => void
    closePalette: () => void
    togglePalette: () => void

    openShortcuts: () => void
    closeShortcuts: () => void

    openTemplates: () => void
    closeTemplates: () => void

    openSaveScheme: () => void
    closeSaveScheme: () => void

    startTour: () => void
    stopTour: () => void
    nextTourStep: () => void
    prevTourStep: () => void
    setTourStep: (step: number) => void

    requestFocus: (tableName: string) => void
    clearFocusRequest: () => void
    requestCreateTable: () => void
}

const useUiStore = create<UiState>()((set) => ({
    paletteOpen: false,
    shortcutsOpen: false,
    templatesOpen: false,
    saveSchemeOpen: false,
    tour: { active: false, step: 0 },
    focusRequest: null,
    createTableSignal: 0,

    openPalette: () => set(() => ({ paletteOpen: true })),
    closePalette: () => set(() => ({ paletteOpen: false })),
    togglePalette: () => set((state) => ({ paletteOpen: !state.paletteOpen })),

    openShortcuts: () => set(() => ({ shortcutsOpen: true })),
    closeShortcuts: () => set(() => ({ shortcutsOpen: false })),

    openTemplates: () => set(() => ({ templatesOpen: true })),
    closeTemplates: () => set(() => ({ templatesOpen: false })),

    openSaveScheme: () => set(() => ({ saveSchemeOpen: true })),
    closeSaveScheme: () => set(() => ({ saveSchemeOpen: false })),

    startTour: () => set(() => ({ tour: { active: true, step: 0 } })),
    stopTour: () => set((state) => ({ tour: { active: false, step: state.tour.step } })),
    nextTourStep: () => set((state) => ({ tour: { active: state.tour.active, step: state.tour.step + 1 } })),
    prevTourStep: () => set((state) => ({ tour: { active: state.tour.active, step: Math.max(0, state.tour.step - 1) } })),
    setTourStep: (step: number) => set(() => ({ tour: { active: true, step: Math.max(0, step) } })),

    requestFocus: (tableName: string) => set((state) => ({
        focusRequest: { tableName, seq: (state.focusRequest?.seq ?? 0) + 1 }
    })),
    clearFocusRequest: () => set(() => ({ focusRequest: null })),
    requestCreateTable: () => set((state) => ({ createTableSignal: state.createTableSignal + 1 })),
}));

export default useUiStore;
