import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupMenuItems } from '../../utils/group-menu-items.ts';

test('groups menu actions in display order and preserves order within groups', () => {
    const actions = Object.freeze([
        { label: 'Delete', color: 'error', separated: true },
        { label: 'Remove', separated: true },
        { label: 'Edit', command: () => {} },
        { label: 'Discard', color: 'error' },
        { label: 'Clear', separated: true },
        { label: 'Copy', command: () => {} },
    ]);

    const groups = groupMenuItems(actions);

    assert.deepEqual(groups, [
        { key: 'normal', items: [actions[2], actions[5]] },
        { key: 'separated', items: [actions[1], actions[4]] },
        { key: 'danger', items: [actions[0], actions[3]] },
    ]);
    assert.equal(groups[0].items[0], actions[2]);
});

test('omits empty groups so menus have no leading or trailing separator', () => {
    const action = { label: 'Delete', color: 'error' };

    assert.deepEqual(groupMenuItems([action]), [
        { key: 'danger', items: [action] },
    ]);
    assert.deepEqual(groupMenuItems([]), []);
});
