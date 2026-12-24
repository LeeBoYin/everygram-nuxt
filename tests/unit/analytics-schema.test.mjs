import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ANALYTICS_EVENTS } from '../../utils/constants/analytics-events.ts';
import {
    ANALYTICS_EVENT_DEFINITIONS,
    ANALYTICS_FUNNELS,
    ANALYTICS_MODULE_LABELS,
} from '../../utils/constants/analytics-schema.ts';
import { CONSUMABLE_CATEGORY_KEYS } from '../../utils/constants/consumable-categories.ts';
import { GEAR_CATEGORY_KEYS } from '../../utils/constants/gear-categories.ts';

const names = Object.keys(ANALYTICS_EVENT_DEFINITIONS);

test('all 45 events are listed, each with a module and a label', () => {
    assert.equal(names.length, 45);
    for (const name of names) {
        const { module, label } = ANALYTICS_EVENT_DEFINITIONS[name];
        assert.ok(ANALYTICS_MODULE_LABELS[module], name);
        assert.ok(label, name);
    }
});

test('every event of the app is in the schema', () => {
    for (const name of Object.values(ANALYTICS_EVENTS)) {
        assert.ok(names.includes(name), name);
    }
});

test('every default category is an allowed value', () => {
    const { create_gear, create_consumable } = ANALYTICS_EVENT_DEFINITIONS;
    assert.deepEqual(create_gear.params.gear_category, [
        ...GEAR_CATEGORY_KEYS,
        'custom',
    ]);
    assert.deepEqual(create_consumable.params.consumable_category, [
        ...CONSUMABLE_CATEGORY_KEYS,
        'custom',
    ]);
});

test('no event takes an id, a name or a raw count', () => {
    const params = new Set(
        Object.values(ANALYTICS_EVENT_DEFINITIONS).flatMap((definition) =>
            Object.keys(definition.params ?? {}),
        ),
    );
    for (const removed of [
        'trip_id',
        'user_trip_num',
        'user_gear_num',
        'import_gear_num',
    ]) {
        assert.ok(!params.has(removed), removed);
    }
});

test('the funnels only use known events and params', () => {
    assert.equal(Object.keys(ANALYTICS_FUNNELS).length, 8);
    for (const [key, { steps }] of Object.entries(ANALYTICS_FUNNELS)) {
        for (const { events, params = {} } of steps) {
            for (const name of events) {
                assert.ok(names.includes(name), `${key}: ${name}`);
                for (const [param, value] of Object.entries(params)) {
                    assert.ok(
                        ANALYTICS_EVENT_DEFINITIONS[name].params[
                            param
                        ].includes(value),
                        `${key}: ${name}.${param}`,
                    );
                }
            }
        }
    }
});

test('the schema imports nothing, as it is copied to functions/', () => {
    const source = readFileSync(
        new URL('../../utils/constants/analytics-schema.ts', import.meta.url),
        'utf8',
    );
    // static, dynamic and re-exporting imports
    assert.doesNotMatch(source, /^import\b|\b(import|require)\(|\bfrom ['"]/m);
});
