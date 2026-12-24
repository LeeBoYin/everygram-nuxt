<!--
    Header of the user's own trip on desktop. The title, dates and description
    are edited by clicking them. Phones use `TripHeader`.
-->
<template>
    <div class="grid grid-cols-12 gap-4 bg-surface-card rounded-xl">
        <div class="col-span-8 min-w-0 flex flex-col justify-between gap-5 p-5">
            <div class="flex flex-col gap-2">
                <div class="flex items-start gap-4">
                    <h1
                        class="flex-1 min-w-0 -mx-2 text-2xl leading-8 font-semibold text-color"
                    >
                        <UTextarea
                            v-if="isOpen('title')"
                            ref="titleField"
                            v-model="draft.title"
                            class="w-full"
                            :ui="{
                                base: 'px-2 py-1 text-2xl md:text-2xl leading-8 font-semibold',
                            }"
                            :rows="1"
                            autoresize
                            :maxlength="constants.LIMIT.maxNameLength"
                            :aria-label="$t('LABEL_NAME')"
                            :highlight="!!errors.title"
                            :color="errors.title ? 'error' : 'primary'"
                            @update:model-value="clearError('title')"
                            @blur="onBlur('title', $event)"
                            @keydown="onKeydown('title', $event)"
                        />
                        <div
                            v-else
                            ref="titleValue"
                            :class="[EDITABLE_CLASS, 'px-2 py-1']"
                            role="button"
                            tabindex="0"
                            @click="onValueClick('title', $event)"
                            @keydown.enter.self.prevent="edit('title')"
                            @keydown.space.self.prevent="edit('title')"
                        >
                            {{ shownTrip.title }}
                        </div>
                        <small
                            v-if="errors.title"
                            class="block px-2 mt-1 text-sm font-normal text-danger"
                        >
                            {{ errors.title }}
                        </small>
                    </h1>
                    <div
                        class="flex shrink-0 gap-2 [&_button]:h-10 [&_button]:px-3.5"
                    >
                        <slot name="actions" />
                    </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <UPopover
                        v-model:open="isDateOpen"
                        :content="{ align: 'start' }"
                        :ui="{ content: 'p-4 w-96' }"
                    >
                        <button
                            v-if="hasDate"
                            type="button"
                            class="group inline-flex rounded-md cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-primary/12"
                        >
                            <TripDate
                                :trip="shownTrip"
                                class="transition-colors group-hover:bg-eg-brown-200 dark:group-hover:bg-surface-hover"
                            />
                        </button>
                        <UButton
                            v-else
                            :class="ADD_BUTTON_CLASS"
                            color="neutral"
                            variant="ghost"
                            size="sm"
                            icon="i-material-symbols-light-add-rounded"
                            :label="$t('ACTION_ADD_TRIP_DATES')"
                        />
                        <template #content>
                            <TripDateFields
                                v-model:date-mode="draft.dateMode"
                                v-model:start-date="draft.startDate"
                                v-model:end-date="draft.endDate"
                                :min-end-date="minEndDate"
                            />
                            <small
                                v-if="errors.dates"
                                class="block mt-2 text-sm text-danger"
                            >
                                {{ errors.dates }}
                            </small>
                        </template>
                    </UPopover>
                    <UButton
                        v-if="!shownTrip.description && !isOpen('description')"
                        :class="ADD_BUTTON_CLASS"
                        color="neutral"
                        variant="ghost"
                        size="sm"
                        icon="i-material-symbols-light-add-rounded"
                        :label="$t('ACTION_ADD_DESCRIPTION')"
                        @click="edit('description')"
                    />
                </div>
                <div v-if="isOpen('description')" class="-mx-2">
                    <UTextarea
                        ref="descriptionField"
                        v-model="draft.description"
                        class="w-full"
                        :ui="{ base: 'px-2 py-1 leading-8' }"
                        :rows="3"
                        autoresize
                        :maxlength="constants.LIMIT.maxTripDescriptionLength"
                        :aria-label="$t('LABEL_DESCRIPTION')"
                        :highlight="!!errors.description"
                        :color="errors.description ? 'error' : 'primary'"
                        @update:model-value="clearError('description')"
                        @blur="onBlur('description', $event)"
                        @keydown="onKeydown('description', $event)"
                    />
                    <small
                        v-if="errors.description"
                        class="block px-2 mt-1 text-sm text-danger"
                    >
                        {{ errors.description }}
                    </small>
                    <HintInfo
                        :description="$t('INFO_MARKDOWN_SUPPORTED')"
                        size="xs"
                        class="px-2 mt-1"
                    />
                </div>
                <div
                    v-else-if="shownTrip.description"
                    ref="descriptionValue"
                    :class="[
                        EDITABLE_CLASS,
                        '-mx-2 px-2 py-1 [--trip-description-fade:var(--surface-card)] hover:[--trip-description-fade:var(--surface-hover)] focus-visible:[--trip-description-fade:var(--surface-hover)]',
                    ]"
                    tabindex="0"
                    @click="onValueClick('description', $event)"
                    @keydown.enter.self.prevent="edit('description')"
                    @keydown.space.self.prevent="edit('description')"
                >
                    <TripDescription :trip="shownTrip" />
                </div>
            </div>
            <slot name="photos" />
        </div>
        <div class="group/cover col-span-4 relative self-start py-3 pr-3">
            <img
                v-if="trip.bannerImage"
                :src="dataUtils.getTripBannerImageUrl(trip)"
                alt="Trip Banner Image"
                :class="COVER_CLASS"
            />
            <template v-else>
                <img
                    :src="constants.DEFAULT_TRIP_BANNER_IMAGE_PATH"
                    alt="Trip Banner Image"
                    :class="[COVER_CLASS, 'dark:hidden']"
                />
                <img
                    :src="constants.DEFAULT_TRIP_BANNER_IMAGE_DARK_PATH"
                    alt="Trip Banner Image"
                    :class="[COVER_CLASS, 'hidden dark:block']"
                />
            </template>
            <div class="absolute bottom-6 right-6">
                <TripCoverActions :trip="trip" />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{ trip: Trip }>();

const EDITABLE_CLASS =
    'rounded-lg wrap-anywhere cursor-text transition-colors outline-none hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:ring-3 focus-visible:ring-primary/12';
const ADD_BUTTON_CLASS = 'h-7 px-1.5 gap-1 first:-ml-2';
const COVER_CLASS =
    'w-full aspect-video max-h-60 object-cover object-center rounded-lg';

const {
    shownTrip,
    draft,
    errors,
    minEndDate,
    isOpen,
    openField,
    leaveField,
    clearError,
} = useTripAutosave(toRef(props, 'trip'));
const hasDate = computed(() =>
    Boolean(dataUtils.formatTripDate(shownTrip.value)),
);

type TextField = 'title' | 'description';
type TextareaInstance = { textareaRef: HTMLTextAreaElement | null };
const fields = {
    title: useTemplateRef<TextareaInstance>('titleField'),
    description: useTemplateRef<TextareaInstance>('descriptionField'),
};
const values = {
    title: useTemplateRef<HTMLElement>('titleValue'),
    description: useTemplateRef<HTMLElement>('descriptionValue'),
};

const edit = async (field: TextField) => {
    openField(field);
    await nextTick();
    const input = fields[field].value?.textareaRef;
    input?.focus({ preventScroll: true });
    input?.setSelectionRange(input.value.length, input.value.length);
};
const onValueClick = (field: TextField, event: MouseEvent) => {
    // links and "read more" keep working, and text can be selected to copy it
    if ((event.target as HTMLElement).closest('a, button')) return;
    if (getSelection()?.type !== 'Range') edit(field);
};
const onBlur = (field: TextField, event: FocusEvent) => {
    // not when only the window loses the focus
    if (document.activeElement !== event.target) leaveField(field);
};
const onKeydown = async (field: TextField, event: KeyboardEvent) => {
    if (event.isComposing || event.keyCode === 229) return;
    const isDone =
        event.key === 'Escape' || (event.key === 'Enter' && field === 'title');
    if (!isDone) return;
    event.preventDefault();
    event.stopPropagation();
    (event.target as HTMLElement).blur();
    await nextTick();
    if (isOpen(field)) fields[field].value?.textareaRef?.focus();
    else values[field].value?.focus({ preventScroll: true });
};

const isDateOpen = computed({
    get: () => isOpen('dates'),
    set: (open) => (open ? openField('dates') : leaveField('dates')),
});
// one day is all there is to choose
watch(
    () => draft.startDate,
    (date, previous) => {
        if (
            isDateOpen.value &&
            draft.dateMode === 'single' &&
            date &&
            date.getTime() !== previous?.getTime()
        ) {
            isDateOpen.value = false;
        }
    },
);
</script>
