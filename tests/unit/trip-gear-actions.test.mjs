import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextTick, ref } from 'vue';
import useTripGearActions from '../../composables/use-trip-gear-actions.ts';

test('gear selection, creation and moves target the active section', async (t) => {
    const tripId = ref('trip-1');
    const trip = ref({
        gears: { both: { id: 'both' }, base: { id: 'base' } },
        wornGears: { both: { id: 'both' }, worn: { id: 'worn' } },
    });
    const writes = [];
    const moves = [];
    const createOptions = [];
    const opened = [];
    const logs = [];
    const imports = {
        constants: {
            ANALYTICS_EVENTS: { ADD_GEAR_TO_TRIP: 'add_gear_to_trip' },
        },
        analyticsUtils: { log: (...args) => logs.push(args) },
        useUserTripsStore: () => ({
            setGearsToTrip: (...args) => writes.push(args),
            moveGearsInTrip: (...args) => moves.push(args),
        }),
        useUserGearsStore: () => ({}),
        useUserTripPhotosStore: () => ({}),
        useAddToGears: () => ({}),
        useGearPanel: () => ({
            openCreate: (options) => createOptions.push(options),
            openGear: (...args) => opened.push(args),
            toggleGear: (...args) => opened.push(args),
        }),
        useUiUtils: () => ({}),
        useI18n: () => ({ t: (key) => key }),
        useAppToast: () => ({}),
        useStatusChip: () => ({ showStatus: () => {} }),
        useErrorToast: () => ({ errorToast: assert.fail }),
        useGearDeletion: () => ({}),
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
    } = useTripGearActions(trip, tripId, (next) => closePanelThen(next));
    const both = { id: 'both', quantity: 1 };
    for (const [section, other] of [
        ['gears', 'wornGears'],
        ['wornGears', 'gears'],
    ]) {
        const isWorn = section === 'wornGears';
        const candidate = { id: isWorn ? 'base' : 'worn', quantity: 1 };
        gearActions.select(section);
        const selector = selectorProps.value;
        assert.equal(isSelectingGears.value, true);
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
        const completing = onCompleteSelectGears([candidate]);
        assert.deepEqual(writes.pop(), ['trip-1', [candidate], section]);
        // closed without waiting for the write
        assert.equal(isSelectingGears.value, false);
        await completing;
        assert.deepEqual(logs.pop(), [
            'add_gear_to_trip',
            { source: 'library' },
        ]);
        gearActions.create(section);
        assert.deepEqual(createOptions.pop(), { section });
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
});

test('removing a tagged gear asks first, and removes its tags', async (t) => {
    const trip = ref({
        gears: { tagged: {}, both: {}, plain: {} },
        wornGears: { both: {} },
    });
    // Node.js has a `navigator`, but not this
    Object.defineProperty(navigator, 'onLine', { value: true });
    const removed = [];
    const removedWithTags = [];
    const dialogs = [];
    const deleted = [];
    const deletions = [];
    const imports = {
        useUserTripsStore: () => ({
            removeGearsFromTrip: async (...args) => removed.push(args),
        }),
        useUserGearsStore: () => ({
            deleteGear: async (id) => deleted.push(id),
        }),
        useUserTripPhotosStore: () => ({
            countTagsInTrip: (_, { itemId }) => (itemId === 'plain' ? 0 : 2),
            removeItemWithTags: async (...args) => removedWithTags.push(args),
        }),
        useAddToGears: () => ({}),
        useGearPanel: () => ({}),
        useUiUtils: () => ({
            confirmDeleteDialog: (options) => dialogs.push(options),
            confirmRemoveTaggedItem: (options) => dialogs.push(options),
        }),
        useI18n: () => ({ t: (key) => key }),
        useAppToast: () => ({}),
        useStatusChip: () => ({ showStatus: () => {} }),
        useErrorToast: () => ({ errorToast: assert.fail }),
        useGearDeletion: () => ({
            deleteWithUndo: (gear, options) => deletions.push(options),
        }),
    };
    Object.assign(globalThis, imports);
    t.after(() => {
        for (const key of Object.keys(imports)) delete globalThis[key];
    });
    const { gearActions } = useTripGearActions(trip, ref('trip-1'), (next) =>
        next(),
    );
    const tags = (itemId) => ['trip-1', 'gears', { type: 'gear', itemId }];

    // no tags, or still in the other section: as before
    await gearActions.remove({ id: 'plain' }, 'gears');
    await gearActions.remove({ id: 'both' }, 'gears');
    assert.deepEqual(removed, [
        ['trip-1', ['plain'], 'gears'],
        ['trip-1', ['both'], 'gears'],
    ]);
    assert.equal(dialogs.length, 0);

    await gearActions.remove({ id: 'tagged', name: 'Tent' }, 'gears');
    assert.deepEqual(removedWithTags, []);
    const { name, count, onAccept } = dialogs.pop();
    assert.deepEqual([name, count], ['Tent', 2]);
    await onAccept();
    assert.deepEqual(removedWithTags.pop(), tags('tagged'));

    // a gear for this trip only already asked: the message tells about the tags
    await gearActions.remove({ id: 'tagged', isForOneTrip: true }, 'gears');
    const dialog = dialogs.pop();
    assert.equal(
        dialog.message,
        'MESSAGE_CONFIRM_DELETE_TAGGED_GEAR_FROM_TRIP',
    );
    await dialog.onAccept();
    // nothing is removed while it can be undone
    assert.deepEqual([removedWithTags, deleted], [[], []]);
    await deletions.pop().onDelete();
    assert.deepEqual(removedWithTags.pop(), tags('tagged'));
    assert.deepEqual(deleted, ['tagged']);
});
