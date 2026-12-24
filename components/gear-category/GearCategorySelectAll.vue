<!-- The icon and name of a category: selects all its gears -->
<template>
    <button
        type="button"
        role="checkbox"
        :aria-checked="selected"
        :aria-label="`${label} ${gearCategoryToLabel(category)}`"
        :title="label"
        :disabled="disabled"
        class="group relative flex items-center gap-2 lg:gap-3 min-w-0 rounded-lg text-left enabled:cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-secondary after:absolute after:-inset-2"
    >
        <!-- an outline until all its gears are selected -->
        <span
            :class="[
                'shrink-0 grid place-items-center size-[1.4rem] lg:size-[2.2rem] rounded-full border-[1.5px] transition-colors duration-200',
                { 'opacity-50': disabled },
            ]"
            :style="{
                borderColor: color,
                color: selected ? 'white' : color,
                backgroundColor: selected ? color : undefined,
            }"
        >
            <UIcon
                v-if="!selected"
                :name="getCategoryIconName(style.icon)"
                class="col-start-1 row-start-1 size-4 lg:size-5 transition-opacity duration-200 group-enabled:group-hover:opacity-0 group-focus-visible:opacity-0"
            />
            <UIcon
                v-if="!disabled"
                name="i-material-symbols-light-check-rounded"
                :class="[
                    'col-start-1 row-start-1 size-4.5 lg:size-6 transition-opacity duration-200',
                    {
                        'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100':
                            !selected,
                    },
                ]"
            />
        </span>
        <span
            class="min-w-0 truncate text-base lg:text-lg font-semibold text-color"
        >
            {{ gearCategoryToLabel(category) }}
        </span>
    </button>
</template>

<script setup lang="ts">
const props = defineProps<{
    category: GearCategory;
    /** All its gears are selected */
    selected: boolean;
    /** Has no gears that can be selected */
    disabled?: boolean;
}>();

const { t } = useI18n();
const { gearCategoryToLabel } = useLangUtils();
const { getCategoryStyle } = useGearCategoryList();
const style = computed(() => getCategoryStyle(props.category));
const color = computed(() => style.value.color);
const label = computed(() =>
    t(props.selected ? 'ACTION_DESELECT_SHOWN' : 'ACTION_SELECT_ALL'),
);
</script>
