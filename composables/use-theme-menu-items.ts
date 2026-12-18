export type ThemePreference = 'system' | 'light' | 'dark';

const THEME_PREFERENCES: ThemePreference[] = ['system', 'light', 'dark'];

export default function ({ close }: { close?: () => void } = {}) {
    const colorMode = useColorMode();
    const i18n = useI18n();

    const themeToLabel = (preference: string) => {
        if (preference === 'light') return i18n.t('LABEL_THEME_LIGHT');
        if (preference === 'dark') return i18n.t('LABEL_THEME_DARK');
        return i18n.t('LABEL_THEME_SYSTEM');
    };

    const themeToIcon = (preference: string) => {
        if (preference === 'light') {
            return 'i-material-symbols-light-light-mode-outline-rounded';
        }
        if (preference === 'dark') {
            return 'i-material-symbols-light-dark-mode-outline-rounded';
        }
        return 'i-material-symbols-light-desktop-windows-outline-rounded';
    };

    const currentThemePreference = computed<ThemePreference>(() => {
        const pref = colorMode.preference;
        if (pref === 'light' || pref === 'dark' || pref === 'system') {
            return pref;
        }
        return 'system';
    });

    const currentThemeLabel = computed(() =>
        themeToLabel(currentThemePreference.value),
    );

    const currentThemeIcon = computed(() =>
        themeToIcon(currentThemePreference.value),
    );

    const setTheme = (preference: ThemePreference) => {
        colorMode.preference = preference;
    };

    const themeMenuItems = computed(() =>
        THEME_PREFERENCES.map((preference) => ({
            label: themeToLabel(preference),
            icon: themeToIcon(preference),
            command: () => {
                setTheme(preference);
                close?.();
            },
        })),
    );

    return {
        currentThemePreference,
        currentThemeLabel,
        currentThemeIcon,
        setTheme,
        themeMenuItems,
    };
}
