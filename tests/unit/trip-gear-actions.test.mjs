import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextTick, ref } from 'vue';
import useTripGearActions from '../../composables/use-trip-gear-actions.ts';
import { WEARABLE_GEAR_CATEGORY_KEYS } from '../../utils/constants/gear-categories.ts';

test('gear selection, creation, quantity edits and moves target the active section', async (t) => {
    const tripId = ref('trip-1');
    const trip = ref({
        gears: { both: { id: 'both' }, base: { id: 'base' } },
        wornGears: { both: { id: 'both' }, worn: { id: 'worn' } },
    });
    const editingGearWithQuantity = ref(null);
    const writes = [];
    const moves = [];
    const createOptions = [];
    const opened = [];
    const imports = {
        constants: { WEARABLE_GEAR_CATEGORY_KEYS },
        useUserTripsStore: () => ({
            setGearsToTrip: (...args) => writes.push(args),
            moveGearsInTrip: (...args) => moves.push(args),
        }),
        useUserGearsStore: () => ({}),
        useAddToGears: () => ({}),
        useGearPanel: () => ({
            openCreate: (options) => createOptions.push(options),
            openGear: (...args) => opened.push(args),
            toggleGear: (...args) => opened.push(args),
        }),
        useEditQuantity: () => ({
            editingGearWithQuantity,
            onEditQuantity: (gear) => {
                editingGearWithQuantity.value = gear;
            },
        }),
        useUiUtils: () => ({}),
        useI18n: () => ({ t: (key) => key }),
        useAppToast: () => ({ successToast: () => {} }),
        useErrorToast: () => ({ errorToast: assert.fail }),
    };
    Object.assign(globalThis, imports);
    t.after(() => {
        for (const key of Object.keys(imports)) delete globalThis[key];
    });

    let closePanelThen = (next) => next();
    const {
        gearActions,
        selectorProps,
        isSelectingGears,
        onCompleteSelectGears,
        onCompleteEditQuantity,
    } = useTripGearActions(trip, tripId, (next) => closePanelThen(next));
    const both = { id: 'both', quantity: 1 };
    for (const [section, other] of [
        ['gears', 'wornGears'],
        ['wornGears', 'gears'],
    ]) {
        const isWorn = section === 'wornGears';
        const candidate = { id: isWorn ? 'base' : 'worn', quantity: 1 };
        const categories = isWorn ? WEARABLE_GEAR_CATEGORY_KEYS : undefined;
        gearActions.select(section);
        const selector = selectorProps.value;
        assert.equal(isSelectingGears.value, true);
        assert.deepEqual(selector.categories, categories);
        assert.equal(selector.getIsDisabled(both), true);
        assert.equal(selector.getGearHint(both), 'INFO_ADDED');
        assert.equal(selector.getIsDisabled(candidate), false);
        assert.equal(
            selector.getGearHint(candidate),
            isWorn ? 'INFO_IN_BASE' : 'INFO_IN_WORN',
        );
        assert.equal(selector.getGearHint({ id: 'new' }), '');
        trip.value[section].new = { id: 'new', quantity: 1 };
        assert.equal(selector.getIsDisabled({ id: 'new' }), true);
        delete trip.value[section].new;
        onCompleteSelectGears([candidate]);
        assert.deepEqual(writes.pop(), ['trip-1', [candidate], section]);
        assert.equal(isSelectingGears.value, false);
        gearActions.create(section);
        assert.deepEqual(createOptions.pop(), { section });
        gearActions.editQuantity(both, section);
        onCompleteEditQuantity(4);
        assert.deepEqual(writes.pop(), [
            'trip-1',
            [{ id: 'both', quantity: 4 }],
            section,
        ]);
        await gearActions.move(both, section);
        assert.deepEqual(moves.pop(), ['trip-1', ['both'], section, other]);
    }

    // viewing and editing use the same panel, which asks by itself
    gearActions.open(both);
    gearActions.edit(both);
    assert.deepEqual(opened, [[both], [both, { edit: true }]]);

    gearActions.select('wornGears');
    tripId.value = 'trip-2';
    await nextTick();
    assert.equal(isSelectingGears.value, false);

    // the gear panel stays open: unsaved content was kept
    closePanelThen = () => {};
    gearActions.select('gears');
    assert.equal(isSelectingGears.value, false);
    editingGearWithQuantity.value = null;
    gearActions.editQuantity(both, 'gears');
    assert.equal(editingGearWithQuantity.value, null);
});
