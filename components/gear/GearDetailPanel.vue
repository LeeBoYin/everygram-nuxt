<!--
    Shows a gear, and edits it in place: `GearPanel` with `?gear=ID`.
    On desktop each field is edited and saved on its own (`useGearAutosave`), on
    mobile all of them after pressing the edit button.
-->
<template>
    <FormPanel
        ref="panel"
        :open="isOpen"
        :title="isEditing ? $t('ACTION_EDIT_GEAR') : (gear?.name ?? '')"
        :hide-title="!isEditing"
        :docked="docked"
        floating-header
        @ready="openFields[0] && focusField(openFields[0])"
        @close="requestClose"
    >
        <template #status>
            <FormStatus v-if="hasSaveError" type="error">
                {{ $t('ERROR_SAVE_GEAR') }}
            </FormStatus>
        </template>

        <template v-if="gear" #actions>
            <!-- on mobile they are on both sides of the title -->
            <template v-if="isEditing">
                <UButton
                    color="neutral"
                    variant="ghost"
                    :label="$t('ACTION_CANCEL')"
                    :disabled="isSaving"
                    @click="cancelEditing"
                />
                <UButton
                    color="secondary"
                    size="md"
                    class="mr-2"
                    :label="$t('ACTION_SAVE')"
                    :loading="isSaving"
                    :disabled="!hasChanges"
                    @click="saveChanges"
                />
            </template>
            <template v-else>
                <GearActionsMenuButton
                    :gear="gear"
                    :actions="menuActions"
                    size="large"
                    :is-flat="!!tripSection"
                    @gear-remove="
                        tripSection && $emit('remove', $event, tripSection)
                    "
                    @gear-archive="onArchiveGear"
                    @gear-unarchive="unarchive"
                    @gear-delete="confirmDeleteGear"
                />
                <!-- like the add button of the pages, in line with the cards -->
                <UButton
                    v-if="!isLargeScreen"
                    color="secondary"
                    size="lg"
                    square
                    class="rounded-full mr-2"
                    icon="i-material-symbols-light-edit-outline-rounded"
                    :aria-label="$t('ACTION_EDIT')"
                    :disabled="isSaving || form.isPreparingPhoto.value"
                    @click="startEditing"
                />
            </template>
        </template>
        <template #mobile-left>
            <UButton
                v-if="isEditing"
                color="neutral"
                variant="ghost"
                :label="$t('ACTION_CANCEL')"
                :disabled="isSaving"
                @click="cancelEditing"
            />
            <!-- same as in the header of a sub page -->
            <UButton
                v-else
                color="neutral"
                variant="ghost"
                size="lg"
                square
                icon="i-material-symbols-light-arrow-back-rounded"
                :aria-label="$t('ACTION_BACK')"
                @click="requestClose"
            />
        </template>
        <template #mobile-right>
            <!-- the text lines up with the fields -->
            <UButton
                color="secondary"
                variant="ghost"
                class="-mr-4 font-semibold"
                :label="$t('ACTION_SAVE')"
                :loading="isSaving"
                :disabled="!hasChanges"
                @click="saveChanges"
            />
        </template>

        <!-- Fields stay enabled while saving, as disabling them closes the
             keyboard. New input is ignored instead. -->
        <div
            v-if="gear"
            ref="formRef"
            :class="{ 'pointer-events-none': isEditing && isSaving }"
            :aria-busy="isSaving"
            v-on="isEditing ? {} : fieldListeners"
            @focusin="steppedField = undefined"
            @input="isTyping = true"
            @focusout="onFocusout"
            @beforeinput.capture="
                isEditing && isSaving && $event.preventDefault()
            "
        >
            <GearDetailPhoto
                :key="`${gear.id}/${form.photoFieldKey.value}`"
                :gear="gear"
                :is-editing="isEditing"
                :editable="isLargeScreen"
                :is-loading="isSaving"
                :is-removed="form.isPhotoRemoved.value"
                class="mb-4"
                @compressing="form.isPreparingPhoto.value = $event"
                @select="onPhotoSelect"
                @remove="onPhotoRemove"
            />

            <div
                v-if="gear.isForOneTrip && !isEditing"
                class="flex items-center justify-between gap-3 mb-2 text-sm text-color-light"
            >
                <span class="flex items-center gap-1.5 min-w-0">
                    <NotInGearsIcon />
                    {{ $t('INFO_NOT_IN_GEARS') }}
                </span>
                <UButton
                    color="secondary"
                    variant="ghost"
                    size="sm"
                    class="shrink-0 -mr-3 font-semibold"
                    :label="$t('ACTION_ADD_TO_GEARS')"
                    @click="gear && addToGears(gear)"
                />
            </div>

            <section
                v-for="group in fieldGroups"
                :key="group.key"
                :class="{ 'mt-8': group.isPrivate }"
            >
                <h3
                    v-if="group.isPrivate"
                    class="flex items-center gap-1.5 mb-2 text-sm text-color-light"
                >
                    <UIcon
                        name="i-material-symbols-light-lock-outline"
                        class="size-4.5 shrink-0 text-color-lighter"
                    />
                    {{ $t('LABEL_ONLY_VISIBLE_TO_YOU') }}
                </h3>
                <div
                    v-for="box in group.boxes"
                    :key="box[0]"
                    :class="CARD_CLASS"
                >
                    <template v-for="field in box" :key="field">
                        <GearFormField
                            v-if="isEditing"
                            :field="field"
                            :form="form"
                            :order="stepOrder"
                            :is-stepped="steppedField === field"
                            :is-inline="isLargeScreen"
                            @step="stepTo"
                            @enter="onEnter(field)"
                        />
                        <GearFormField
                            v-else-if="openFields.includes(field)"
                            :field="field"
                            :form="form"
                            is-inline
                            is-autosaved
                            :is-expanded="expandedField === field"
                            :is-failed="failedFields.includes(field)"
                            @enter="finishField(field)"
                            @finish="finishField(field)"
                        />
                        <GearFieldValue
                            v-else
                            :field="field"
                            :gear="shownGear ?? gearInTrip ?? gear"
                            :editable="isLargeScreen"
                            @edit="openField(field, { isExpanded: true })"
                            :data-panel-title="
                                field === 'name' ? '' : undefined
                            "
                        />
                    </template>
                </div>
                <GearTaggedPhotos
                    v-if="group.isPrivate && !isEditing"
                    :gear-id="gear.id"
                    :trips="usedInTrips"
                    :trip-id="tripId"
                    :class="[CARD_CLASS, 'lg:mt-6']"
                    @close="closeInstead"
                />
                <div
                    v-if="group.isPrivate && !isEditing"
                    :class="[CARD_CLASS, 'lg:mt-6']"
                >
                    <FormField
                        :label="$t('LABEL_USED_IN_TRIPS')"
                        is-inline
                        is-stacked
                    >
                        <p
                            v-if="!usedInTrips.length"
                            class="text-color-lighter"
                        >
                            {{ $t('INFO_GEAR_USED_COUNT', 0) }}
                        </p>
                        <!-- on desktop in a new tab: the list and the gear stay -->
                        <component
                            :is="trip.id === tripId ? 'div' : NuxtLink"
                            v-for="trip in usedInTrips"
                            :key="trip.id"
                            v-bind="
                                trip.id === tripId
                                    ? {}
                                    : {
                                          to: `/trip/${trip.id}`,
                                          target: isLargeScreen
                                              ? '_blank'
                                              : undefined,
                                      }
                            "
                            class="flex items-center gap-3 -mx-3 px-3 py-2 rounded-lg transition-colors"
                            :class="{
                                'hover:bg-eg-brown-200/45 dark:hover:bg-surface-hover':
                                    trip.id !== tripId,
                            }"
                        >
                            <!-- the same shape as on the trip cards of phones -->
                            <span
                                class="w-20 h-14 shrink-0 overflow-hidden rounded-md bg-surface-subtle"
                            >
                                <img
                                    v-if="trip.bannerImage"
                                    :src="
                                        dataUtils.getTripBannerImageUrl(
                                            trip,
                                            'sm',
                                        )
                                    "
                                    alt=""
                                    class="size-full object-cover"
                                />
                                <template v-else>
                                    <img
                                        :src="
                                            constants.DEFAULT_TRIP_BANNER_IMAGE_PATH
                                        "
                                        alt=""
                                        class="size-full object-cover dark:hidden"
                                    />
                                    <img
                                        :src="
                                            constants.DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH
                                        "
                                        alt=""
                                        class="hidden size-full object-cover dark:block"
                                    />
                                </template>
                            </span>
                            <span class="flex-1 min-w-0">
                                <span class="block truncate text-color">
                                    {{ trip.title }}
                                </span>
                                <span
                                    class="block text-sm text-color-light tabular-nums"
                                >
                                    {{ formatTripSummary(trip) }}
                                </span>
                            </span>
                            <span
                                v-if="trip.id === tripId"
                                class="shrink-0 text-sm text-color-lighter"
                            >
                                {{ $t('LABEL_THIS_TRIP') }}
                            </span>
                            <UIcon
                                v-else
                                name="i-material-symbols-light-chevron-right-rounded"
                                class="size-5 shrink-0 text-color-lighter"
                            />
                        </component>
                    </FormField>
                </div>
            </section>
        </div>
        <div v-else class="flex flex-col gap-4">
            <USkeleton
                v-for="height in ['aspect-2/1', 'h-10', 'h-10', 'h-10']"
                :key="height"
                :class="['w-full bg-surface-subtle', height]"
            />
        </div>

        <template v-if="note" #note>
            <p class="flex items-start gap-1.5">
                <UIcon
                    name="i-material-symbols-light-info-outline-rounded"
                    class="size-4.5 mt-px shrink-0 text-color-lighter"
                />
                {{ $t(note) }}
            </p>
        </template>
    </FormPanel>
</template>

<script setup lang="ts">
import { NuxtLink } from '#components';
import type {
    GearChanges,
    GearFormField,
    ShownGear,
} from '~/composables/use-gear-form';

const props = defineProps<{
    /** The trip of the page, if it is one */
    tripId?: string;
    /** On desktop, next to the list of the page instead of on top of it */
    docked?: boolean;
}>();

defineEmits<{
    remove: [gear: Gear, section: TripGearType];
}>();

type DetailField = Exclude<GearFormField, 'photo'>;
const MAIN_FIELDS: DetailField[] = [
    'name',
    'category',
    'weight',
    'brand',
    'description',
];
const PRIVATE_FIELDS: DetailField[] = [
    'price',
    'acquiredDate',
    'purchasedFrom',
    'productUrl',
    'privateNote',
];
const ARCHIVE_FIELDS: DetailField[] = ['archiveReason', 'archiveNote'];
// on mobile every group of fields is a white card
const CARD_CLASS =
    'flow-root lg:block px-4 pt-4 mb-3 rounded-xl bg-surface-card lg:bg-transparent lg:p-0 lg:mb-0';

const { t } = useI18n();
const { isLargeScreen } = useDeviceMeta();
const { gearId, editRequestId, close } = useGearPanel();
const { gearMap, isSyncingGears } = storeToRefs(useUserGearsStore());
const userTripsStore = useUserTripsStore();
const { trips } = storeToRefs(userTripsStore);
const { addToGears } = useAddToGears();
const { showStatus, hideStatus, isInPanel: isStatusInPanel } = useStatusChip();
const { onArchiveGear, unarchiveGear } = useArchiveGear();
const { confirmDeleteGear } = useDeleteGear();
const { offlinePhotoToast } = useAppToast();
const { errorToast } = useErrorToast();
const form = useGearForm();
const updateGear = useUpdateGear();

const panel = useTemplateRef('panel');
const formRef = ref<HTMLElement | null>(null);
const isOpen = computed(() => !!gearId.value);
const isEditing = ref(false);
const isSaving = ref(false);
const hasSaveError = ref(false);

// number fields only pass on what was typed when they lose the focus
const isTyping = ref(false);
const onFocusout = async () => {
    await nextTick();
    isTyping.value = false;
};
const hasChanges = computed(() => form.isDirty.value || isTyping.value);

// on mobile, or when the window got wider while editing
const { stepOrder, steppedField, focusField, stepTo } =
    useFormSteps<GearFormField>(formRef, () => fields.value);
// kept while the panel slides out, when it is gone from the URL or deleted
const gear = shallowRef<Gear>();
watch(
    [() => gearId.value && gearMap.value[gearId.value], gearId],
    ([newGear, id]) => {
        if (newGear) gear.value = newGear;
        else if (id && id !== gear.value?.id) gear.value = undefined;
    },
    { immediate: true },
);
// what was counted since the panel opened, however many gears it showed
let opening = { hasViewed: false, hasEdited: false };
const route = useRoute();
const getOpenSource = () => {
    if (props.tripId) return 'trip';
    return route.path === '/archived-gears' ? 'archived' : 'gears';
};
watch(
    [isOpen, () => gear.value?.id],
    ([open, id], [wasOpen]) => {
        if (open && !wasOpen) {
            opening = { hasViewed: false, hasEdited: false };
        }
        // not before the gear is loaded, or for one which doesn't exist
        if (!open || opening.hasViewed || !id || id !== gearId.value) return;
        opening.hasViewed = true;
        analyticsUtils.log(constants.ANALYTICS_EVENTS.OPEN_GEAR, {
            source: getOpenSource(),
        });
    },
    { immediate: true },
);
// where it is in the trip of the page
const trip = computed(() => trips.value.find(({ id }) => id === props.tripId));
const getTripSection = (id?: string): TripGearType | undefined => {
    if (!id) return undefined;
    if (trip.value?.gears?.[id]) return 'gears';
    return trip.value?.wornGears?.[id] ? 'wornGears' : undefined;
};
const tripSection = computed(() => getTripSection(gear.value?.id));
const tripQuantity = computed(
    () =>
        (tripSection.value &&
            trip.value?.[tripSection.value]?.[gear.value!.id]?.quantity) ||
        1,
);
const gearInTrip = computed<ShownGear | undefined>(
    () =>
        gear.value && {
            ...gear.value,
            ...(tripSection.value && { quantity: tripQuantity.value }),
        },
);
/** Saves the quantity in the trip, and everything else in the gear. */
const saveGear = async (
    savedGear: Gear,
    { quantity, ...gearData }: GearChanges,
    photo: Omit<Parameters<typeof updateGear>[1], 'gearData'> = {},
) => {
    // before anything is saved
    if (photo.photoFile && !navigator.onLine) throw new OfflinePhotoError();
    const { id } = savedGear;
    const section = getTripSection(id);
    // the save may only finish after the panel closed and opened again
    const savedIn = opening;
    if (props.tripId && section && quantity !== undefined) {
        await userTripsStore.setGearsToTrip(
            props.tripId,
            [{ id, quantity }],
            section,
        );
        if (!Object.keys(gearData).length && !Object.keys(photo).length) return;
    }
    await updateGear(savedGear, { gearData, ...photo });
    if (!savedIn.hasEdited) {
        savedIn.hasEdited = true;
        analyticsUtils.log(constants.ANALYTICS_EVENTS.EDIT_GEAR);
    }
};

const {
    shownGear,
    openFields,
    failedFields,
    expandedField,
    listeners: fieldListeners,
    openField,
    finishField,
    flush: flushFields,
    discard: discardFields,
    hasUnsaved: hasUnsavedFields,
    isSaving: isSavingFields,
} = useGearAutosave({
    gear: gearInTrip,
    form,
    formRef,
    getFields: () => fields.value,
    focusField,
    saveGear,
});
watch(
    [gearId, editRequestId, () => gear.value?.id],
    ([id, requestId, loadedId], [previousId]) => {
        if (id && id !== previousId) {
            isEditing.value = false;
            discardFields();
            form.reset(); // also drops a photo that isn't ready yet
            hasSaveError.value = false;
            panel.value?.scrollToTop();
        }
        if (id && requestId === id && loadedId === id) startEditing();
    },
    { immediate: true },
);
// other fields than those of the clicked gear would stay open
watch(isLargeScreen, () => flushFields());
// it belongs to the gear that was open
watch(gearId, () => isStatusInPanel.value && hideStatus());
// deleted, or a link to a gear that doesn't exist
watch(
    () =>
        !!gearId.value && !isSyncingGears.value && !gearMap.value[gearId.value],
    (isMissing) => isMissing && close(),
    { immediate: true },
);
// archiving moves it between the library and the archived gears: it is no
// longer on this page
watch(
    () => [gear.value?.id, !!gear.value?.isArchived] as const,
    ([id, isArchived], [previousId, wasArchived]) => {
        if (props.tripId || !isOpen.value) return;
        if (id === previousId && isArchived !== wasArchived) close();
    },
);

// a box is a card of its own on mobile; on desktop they look like one list
const fieldGroups = computed(() => [
    {
        key: 'main',
        isPrivate: false,
        boxes: [
            tripSection.value
                ? [...MAIN_FIELDS, 'quantity' as const]
                : MAIN_FIELDS,
        ],
    },
    {
        key: 'private',
        isPrivate: true,
        boxes: gear.value?.isArchived
            ? [ARCHIVE_FIELDS, PRIVATE_FIELDS]
            : [PRIVATE_FIELDS],
    },
]);
const fields = computed(() =>
    fieldGroups.value.flatMap(({ boxes }) => boxes.flat()),
);

const note = computed(() => {
    // on desktop, every field can be edited while viewing
    const canEdit = isEditing.value || isLargeScreen.value;
    // a gear of one trip isn't anywhere else
    if (!gear.value || !canEdit || gear.value.isForOneTrip) return undefined;
    return props.tripId
        ? 'INFO_EDIT_GEAR_SYNC_TO_GEARS'
        : 'INFO_EDIT_GEAR_SYNC_TO_TRIPS';
});

watch(
    () => [gear.value?.id, !!tripSection.value] as const,
    ([id, isInTrip], [previousId, wasInTrip]) => {
        // removed from the trip
        if (isOpen.value && id === previousId && wasInTrip && !isInTrip)
            close();
    },
);

const menuActions = computed<GearAction[]>(() => {
    const tripActions: GearAction[] = tripSection.value ? ['remove'] : [];
    if (gear.value?.isArchived) return [...tripActions, 'unarchive', 'delete'];
    // removing it from its only trip deletes it
    if (gear.value?.isForOneTrip) {
        return tripSection.value ? tripActions : ['delete'];
    }
    return [...tripActions, 'archive', 'delete'];
});
const unarchive = async (archivedGear: Gear) => {
    try {
        await unarchiveGear(archivedGear);
        showStatus(
            t('FEEDBACK_GEAR_UNARCHIVED', { gearName: archivedGear.name }),
            { isInPanel: true },
        );
    } catch (error) {
        errorToast('Failed to unarchive gear', error);
    }
};

// short like on the trip cards, so it stays on one line
const { formatDateString } = useLangUtils();
const formatTripSummary = (trip: Trip) => {
    if (!trip.startDate) return '';
    const date = formatDateString(trip.startDate, '/');
    if (trip.dateMode !== 'multi') return date;
    const days = dataUtils.getTripDays(trip);
    return `${date}・${t('INFO_DAYS', { num: days }, days)}`;
};

// latest first
const usedInTrips = computed(() => {
    const id = gear.value?.id;
    if (!id) return [];
    const getTime = (trip: Trip) =>
        trip.startDate
            ? new Date(trip.startDate).getTime()
            : (trip.created?.toMillis() ?? 0);
    return trips.value
        .filter((trip) => trip.gears?.[id] || trip.wornGears?.[id])
        .sort((a, b) => getTime(b) - getTime(a));
});

const startEditing = () => {
    editRequestId.value = undefined;
    if (!gear.value || isEditing.value) return;
    if (isLargeScreen.value) {
        openField('name');
        return;
    }
    discardFields();
    form.reset(gearToFormValues(gearInTrip.value!));
    hasSaveError.value = false;
    isEditing.value = true;
};
const stopEditing = () => {
    form.reset(); // also drops the chosen photo
    hasSaveError.value = false;
    isEditing.value = false;
};

const isFormDirty = () =>
    isOpen.value && isEditing.value && (isSaving.value || form.isDirty.value);
const { confirmLeave } = useUnsavedGuard({
    isActive: () =>
        isOpen.value && (isEditing.value || openFields.value.length > 0),
    isDirty: () => isFormDirty() || (isOpen.value && hasUnsavedFields()),
    // leaving the panel also saves the open field
    beforeCheck: flushFields,
    onDiscard: discardFields,
    isUnloadUnsafe: () =>
        isFormDirty() || hasUnsavedFields() || isSavingFields(),
});
const cancelEditing = () => {
    if (!isSaving.value) confirmLeave(stopEditing);
};
const requestClose = () => closeThen();
const closeThen = (next?: () => void) => {
    if (isEditing.value && isSaving.value) return;
    confirmLeave(async () => {
        await close();
        next?.();
    });
};
defineExpose({ closeThen });
const closeInstead = (event: Event) => {
    event.preventDefault();
    requestClose();
};

// the saved gear arrives a moment after saving it
const waitForUpdate = (savedGear: Gear) =>
    new Promise<void>((resolve) => {
        if (gear.value !== savedGear) return resolve();
        const done = () => {
            stop();
            clearTimeout(timer);
            resolve();
        };
        const timer = setTimeout(done, 1000);
        const stop = watch(gear, done);
    });

const save = async (
    getChanges: () => {
        gearData?: GearChanges;
        photoFile?: Blob | null;
        isPhotoRemoved?: boolean;
    },
) => {
    if (!gear.value || isSaving.value) return false;
    isSaving.value = true;
    hasSaveError.value = false;
    const { id } = gear.value;
    try {
        const savingGear = gear.value;
        await form.waitForPhoto();
        const { gearData = {}, ...photo } = getChanges();
        await saveGear(savingGear, gearData, photo);
        await waitForUpdate(savingGear);
        if (gearId.value === id) {
            showStatus(t('FEEDBACK_SAVED'), { isInPanel: true });
        }
        return true;
    } catch (error) {
        console.error('Failed to update gear', error);
        if (error instanceof OfflinePhotoError) offlinePhotoToast();
        // another gear may be open by now
        else hasSaveError.value = gear.value?.id === id;
        return false;
    } finally {
        isSaving.value = false;
    }
};

const saveChanges = async () => {
    // also commits what was typed in a number field
    (document.activeElement as HTMLElement | null)?.blur?.();
    await nextTick();
    if (isSaving.value || !form.isDirty.value) return;
    if (!(await form.validate())) {
        const field = fields.value.find((name) => form.getErrors(name).length);
        if (field) focusField(field);
        return;
    }
    const id = gear.value?.id;
    const isSaved = await save(() => ({
        gearData: form.getChanges(),
        ...(form.photoFile.value && { photoFile: form.photoFile.value }),
        ...(form.isPhotoRemoved.value && { isPhotoRemoved: true }),
    }));
    if (isSaved && gear.value?.id === id) stopEditing();
};

const onEnter = (field: DetailField) => {
    if (isLargeScreen.value) {
        saveChanges();
    } else if (field === 'name') {
        // on a phone it's easy to hit return by mistake: never save with it
        focusField('category');
    }
};

// a photo chosen while viewing is saved right away
const onPhotoSelect = async (file: Blob) => {
    if (isEditing.value) {
        form.photoFile.value = file;
        form.isPhotoRemoved.value = false;
    } else if (!(await save(() => ({ photoFile: file }))) && !isEditing.value) {
        form.reset(); // back to the placeholder
    }
};
const onPhotoRemove = async () => {
    form.photoFile.value = null;
    form.isPhotoRemoved.value = true;
    if (isEditing.value) return;
    const id = gear.value?.id;
    await save(() => ({ isPhotoRemoved: true }));
    if (gear.value?.id === id) form.isPhotoRemoved.value = false;
};
</script>
