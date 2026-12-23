import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    getCategoryIds,
    getCategoryPrompt,
} from '../../functions/src/utils/lighterpack-categories.ts';

const CUSTOM_ID = 'c_aB3dE6gH9jK2mN5pQ8rS';

test('the LighterPack import offers the categories of the user', () => {
    const list = [
        { id: 'packs', icon: 'backpack', color: '#7C909B' },
        { id: CUSTOM_ID, name: '雪季 "冰"', icon: 'ac_unit', color: '#3F8580' },
    ];
    assert.deepEqual(getCategoryIds(list), ['packs', CUSTOM_ID, 'others']);
    const prompt = getCategoryPrompt(list);
    assert.ok(prompt.includes('- packs: "Packs"'));
    assert.ok(prompt.includes(`- ${CUSTOM_ID}: "雪季 \\"冰\\""`));
    assert.deepEqual(getCategoryIds([]), ['others']);
});
