const CATEGORY_NON_OUTLINE_ICONS = new Set([
    'restaurant',
    'more_horiz',
    'atr',
]);

export function getCategoryIconName(icon: string): string {
    const normalized = icon.replace(/_/g, '-');
    return CATEGORY_NON_OUTLINE_ICONS.has(icon)
        ? `i-material-symbols-light-${normalized}`
        : `i-material-symbols-light-${normalized}-outline`;
}
