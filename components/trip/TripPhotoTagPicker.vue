<!--
    Chooses what a new tag is about: an item of the trip, or another gear, which
    is added to the trip as well. On a large screen it is next to the new tag, so
    the photo can still be seen.
-->
<template>
    <component
        :is="isLargeScreen ? UPopover : BottomSheet"
        :key="isLargeScreen ? openCount : 'sheet'"
        v-bind="
            isLargeScreen
                ? {
                      open,
                      reference: pendingTag,
                      content: {
                          side: 'right',
                          align: 'start',
                          sideOffset: 16,
                          collisionPadding: 16,
                          'aria-label': title,
                      },
                      ui: { content: 'w-88' },
                  }
                : {
                      isOpen: open,
                      class: isKeyboardOpen && 'photo-tag-picker--keyboard',
                  }
        "
        @update:open="(value: boolean) => !value && $emit('close')"
        @close="$emit('close')"
    >
        <template #[slotName]>
            <div
                class="flex flex-col"
                :class="
                    isLargeScreen
                        ? 'max-h-[min(28rem,var(--reka-popover-content-available-height))]'
                        : [
                              '-mx-5',
                              isKeyboardOpen
                                  ? 'h-[calc(var(--visual-viewport-height)-3rem)]'
                                  : 'h-[calc(var(--visual-viewport-height,100dvh)*0.75)]',
                          ]
                "
            >
                <h2
                    v-if="!isLargeScreen"
                    class="px-4 pb-3 text-lg font-semibold text-color"
                >
                    {{ title }}
                </h2>

                <!-- step 2: where to add it -->
                <div v-if="addingGear" class="flex flex-col gap-2.5 p-4">
                    <p class="text-base text-color-light mb-1.5">
                        {{
                            $t('INFO_TAG_ADDS_GEAR_TO_TRIP', {
                                gearName: addingGear.name,
                            })
                        }}
                    </p>
                    <UButton
                        v-for="(section, order) in sectionChoices"
                        :key="section"
                        :color="order ? 'neutral' : 'secondary'"
                        :variant="order ? 'outline' : 'solid'"
                        size="lg"
                        class="justify-center"
                        :label="
                            $t(
                                section === 'gears'
                                    ? 'LABEL_BASE_GEARS'
                                    : 'LABEL_WORN_GEARS',
                            )
                        "
                        @click="
                            $emit(
                                'select',
                                { type: 'gear', itemId: addingGear.id },
                                section,
                            )
                        "
                    />
                    <UButton
                        color="neutral"
                        variant="ghost"
                        size="lg"
                        class="justify-center"
                        :label="$t('ACTION_BACK')"
                        @click="addingGear = undefined"
                    />
                </div>

                <template v-else>
                    <div
                        class="px-4 pb-3 lg:p-3 border-b border-surface-border"
                    >
                        <SearchTextInput
                            v-model="search"
                            :autofocus="isLargeScreen"
                        />
                    </div>
                    <div class="flex-1 min-h-0 overflow-y-auto pb-4">
                        <section v-for="group in groups" :key="group.key">
                            <h3
                                class="sticky top-0 z-10 px-4 py-2 bg-surface-overlay text-sm font-semibold text-color-light"
                            >
                                {{ group.title }}
                            </h3>
                            <button
                                v-for="item in group.items"
                                :key="item.key"
                                type="button"
                                :disabled="item.isTagged"
                                class="flex items-center gap-3 w-full px-4 py-2 text-left cursor-pointer disabled:cursor-not-allowed outline-none enabled:hover:bg-eg-brown-50 dark:enabled:hover:bg-surface-hover focus-visible:bg-eg-brown-50 dark:focus-visible:bg-surface-hover transition-colors"
                                @click="onSelect(item)"
                            >
                                <GearPhoto
                                    v-if="item.gear"
                                    :gear="item.gear"
                                    :clickable="false"
                                    class="shrink-0"
                                    :class="{ 'opacity-55': item.isTagged }"
                                />
                                <span
                                    v-else
                                    class="grid place-items-center size-12 shrink-0"
                                    :class="{ 'opacity-55': item.isTagged }"
                                >
                                    <ConsumableCategoryAvatar
                                        :category="item.consumable?.category"
                                        size="medium"
                                    />
                                </span>
                                <span
                                    class="flex-1 min-w-0"
                                    :class="{ 'opacity-55': item.isTagged }"
                                >
                                    <span
                                        v-if="item.brand"
                                        class="block truncate text-sm text-color-light"
                                    >
                                        {{ item.brand }}
                                    </span>
                                    <span
                                        class="block truncate text-base text-color"
                                    >
                                        {{ item.name }}
                                    </span>
                                </span>
                                <span
                                    class="shrink-0 text-color-light tabular-nums"
                                    :class="
                                        item.isTagged ? 'text-sm' : 'text-base'
                                    "
                                >
                                    {{
                                        item.isTagged
                                            ? $t('LABEL_TAGGED')
                                            : formatWeight(item.weight)
                                    }}
                                </span>
                            </button>
                        </section>
                        <p
                            v-if="!groups.length"
                            class="p-6 text-center text-base text-color-light"
                        >
                            {{
                                $t(
                                    search
                                        ? 'INFO_NO_TAG_RESULTS'
                                        : 'INFO_NO_GEARS_TO_SELECT',
                                )
                            }}
                        </p>
                    </div>
                </template>
            </div>
        </template>
    </component>
</template>

<script setup lang="ts">
import { BottomSheet, UPopover } from '#components';
import { partition as _partition, sortBy as _sortBy } from 'lodash-es';
import { isTagOf } from '~/utils/photo-tags';
import { toSearchText } from '~/utils/search-text';

type Item = {
    key: string;
    name: string;
    brand: string;
    weight: number;
    gear?: Gear;
    consumable?: Consumable;
    isInTrip: boolean;
    /** An item is only tagged once per photo */
    isTagged: boolean;
};

const props = defineProps<{
    open: boolean;
    trip: Trip;
    /** The tags the photo already has */
    tags?: Pick<TripPhotoTag, 'type' | 'itemId'>[];
}>();
const emit = defineEmits<{
    close: [];
    /** `section`: the gear isn't in the trip yet, and has to be added there */
    select: [
        item: Pick<TripPhotoTag, 'type' | 'itemId'>,
        section?: TripGearType,
    ];
}>();

const { t } = useI18n();
const { isLargeScreen } = useDeviceMeta();
const { isKeyboardOpen } = useKeyboardViewport();
const { formatBrand, formatWeight } = useLangUtils();
const { gearMap, visibleGears } = storeToRefs(useUserGearsStore());

const title = computed(() => t('ACTION_SELECT_GEAR_TO_TAG'));
const slotName = computed(() => (isLargeScreen.value ? 'content' : 'default'));
// The place of the new tag, see `PhotoSlide`. It is gone before this has closed.
let lastRect = new DOMRect();
const pendingTag = {
    getBoundingClientRect: () => {
        const element = document.querySelector('[data-photo-tag-pending]');
        if (element) lastRect = element.getBoundingClientRect();
        return lastRect;
    },
};
const search = ref('');
const addingGear = ref<Gear>();
// a click elsewhere on the photo closes it and opens it there: a new popover, as
// the old one is still fading out in its place
const openCount = ref(0);
watch(
    () => props.open,
    (open) => {
        if (!open) return;
        openCount.value++;
        search.value = '';
        addingGear.value = undefined;
    },
);

const isTagged = (type: TripPhotoTag['type'], itemId: string) =>
    !!props.tags?.some((tag) => isTagOf(tag, { type, itemId }));
const toGearItem = (gear: Gear, isInTrip: boolean): Item => ({
    key: `gear-${gear.id}`,
    name: gear.name,
    brand: gear.brand ? formatBrand(gear.brand) : '',
    weight: +gear.weight || 0,
    gear,
    isInTrip,
    isTagged: isTagged('gear', gear.id),
});
// in the order of the user's categories, uncategorized ones last
const { categoryKeys } = useGearCategoryList();
const sortGears = (gears: Gear[]) =>
    _sortBy(
        gears,
        ({ category }) => {
            const index = categoryKeys.value.indexOf(category);
            return index < 0 ? categoryKeys.value.length : index;
        },
        ({ weight }) => -weight,
    );
const groups = computed(() => {
    const { gears, wornGears, consumables } = props.trip;
    const inTrip = { ...gears, ...wornGears };
    const keyword = toSearchText(search.value.trim());
    return [
        {
            key: 'in-trip',
            title: t('LABEL_IN_THIS_TRIP'),
            items: [
                ...sortGears(
                    Object.keys(inTrip).flatMap(
                        (id) => gearMap.value[id] ?? [],
                    ),
                ).map((gear) => toGearItem(gear, true)),
                ...Object.values(consumables ?? {}).map((consumable): Item => ({
                    key: `consumable-${consumable.id}`,
                    name: consumable.name,
                    brand: '',
                    weight: +consumable.weight || 0,
                    consumable,
                    isInTrip: true,
                    isTagged: isTagged('consumable', consumable.id),
                })),
            ],
        },
        {
            key: 'others',
            title: t('LABEL_NOT_IN_THIS_TRIP'),
            items: sortGears(
                visibleGears.value.filter(({ id }) => !inTrip[id]),
            ).map((gear) => toGearItem(gear, false)),
        },
    ]
        .map((group) => ({
            ...group,
            // what can still be tagged comes first
            items: _partition(
                group.items.filter(({ name, brand }) =>
                    toSearchText(`${brand} ${name}`).includes(keyword),
                ),
                (item) => !item.isTagged,
            ).flat(),
        }))
        .filter(({ items }) => items.length);
});

// clothes and accessories are usually worn: suggested first (other wearable
// ones, e.g. electronics, are usually in the pack)
const sectionChoices = computed<TripGearType[]>(() =>
    addingGear.value &&
    ['clothing', 'accessories'].includes(addingGear.value.category)
        ? ['wornGears', 'gears']
        : ['gears', 'wornGears'],
);

const onSelect = ({ gear, consumable, isInTrip }: Item) => {
    if (gear && !isInTrip) {
        addingGear.value = gear;
    } else {
        emit('select', {
            type: gear ? 'gear' : 'consumable',
            itemId: (gear ?? consumable)!.id,
        });
    }
};
</script>

<style>
/* The keyboard covers the page without making it smaller: above it instead */
.photo-tag-picker--keyboard {
    bottom: calc(
        100dvh - var(--visual-viewport-offset-top, 0px) -
            var(--visual-viewport-height, 100dvh)
    ) !important;
    padding-bottom: 0 !important;
}
</style>
