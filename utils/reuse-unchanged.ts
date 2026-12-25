import { isEqual as _isEqual } from 'lodash-es';

/**
 * Keeps the objects of `previous` that did not change, so only what shows a
 * changed one renders again. Gives `previous` itself if nothing changed.
 */
export const reuseUnchanged = <T>(
    previous: Record<string, T>,
    next: Record<string, T>,
): Record<string, T> => {
    const previousIds = Object.keys(previous);
    const nextIds = Object.keys(next);
    let isSame =
        previousIds.length === nextIds.length &&
        nextIds.every((id, index) => id === previousIds[index]);
    const result: Record<string, T> = {};
    for (const id of nextIds) {
        const before = previous[id];
        if (before !== undefined && _isEqual(before, next[id])) {
            result[id] = before;
        } else {
            result[id] = next[id]!;
            isSame = false;
        }
    }
    return isSame ? previous : result;
};
