import type { AppMenuItem } from '../shared/types/ui';

export function groupMenuItems(items: readonly AppMenuItem[]) {
    const normal: AppMenuItem[] = [];
    const separated: AppMenuItem[] = [];
    const danger: AppMenuItem[] = [];

    for (const item of items) {
        if (item.color === 'error') {
            danger.push(item);
        } else if (item.separated) {
            separated.push(item);
        } else {
            normal.push(item);
        }
    }

    return [
        { key: 'normal', items: normal },
        { key: 'separated', items: separated },
        { key: 'danger', items: danger },
    ].filter((group) => group.items.length > 0);
}
