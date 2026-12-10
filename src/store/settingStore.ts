import { create } from 'zustand'

import { devtools, persist } from 'zustand/middleware'

const defaultSetting = {
    defaultToNotNull: false,

    /** Onboarding bookkeeping: set once the visitor has answered the welcome modal. */
    hasSeenWelcome: false,
    /** Set once the guided tour was finished or skipped. */
    hasSeenTour: false,

    /** Canvas preferences. */
    showMiniMap: false,
    snapToGrid: false,
    autoFitOnLoad: true,
}

export type SettingData = typeof defaultSetting;
type DefaultSetting = keyof typeof defaultSetting;

interface SettingDataState {
    settings: SettingData

    adjustSingleSetting: (terms: DefaultSetting, value: any) => void
}

const useSettingStoreStore = create<SettingDataState>()(
    devtools(
        persist((set) => ({
            settings: defaultSetting,
            adjustSingleSetting: (terms: DefaultSetting, value: any) => {
                set((state) => {
                    return {
                        settings: {
                            ...state.settings,
                            [terms]: value
                        }
                    }

                })
            },

        }), {
            name: 'setting-storage',
            version: 2,
            partialize: (state) => ({ settings: state.settings }),
            // A shallow replace would drop every key added after the visitor last
            // saved their settings, so the stored object is merged over the
            // defaults instead.
            migrate: (persisted) => persisted as { settings: Partial<SettingData> },
            merge: (persisted, current) => {
                const storedSettings = (persisted as { settings?: Partial<SettingData> } | undefined)?.settings ?? {};

                return {
                    ...current,
                    settings: {
                        ...current.settings,
                        ...storedSettings,
                    },
                };
            },
        })
    )
);


export default useSettingStoreStore
