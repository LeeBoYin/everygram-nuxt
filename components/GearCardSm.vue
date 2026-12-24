<!-- A small gear card to select: brand, name and weight next to the photo -->
<template>
    <div
        role="checkbox"
        :tabindex="disabled ? undefined : 0"
        :aria-checked="disabled || selected"
        :aria-disabled="disabled || undefined"
        :class="[
            'gear-card-sm group relative flex items-center gap-3 h-full p-2 rounded-xl border select-none scroll-my-4 transition duration-200 ease-out outline-none focus-visible:ring-2 focus-visible:ring-secondary',
            disabled
                ? 'border-dashed bg-surface-card/50'
                : 'cursor-pointer bg-surface-card',
            'border-surface-border',
            { 'hover:border-surface-border-strong': !disabled },
        ]"
        :style="isTicked ? getSelectedStyle(gear.category) : undefined"
        @click="toggle"
        @keydown.space.prevent="toggle"
        @keydown.enter.prevent="toggle"
    >
        <GearPhoto
            :gear="gear"
            size="sm"
            :clickable="false"
            :class="[
                'shrink-0',
                { 'opacity-50': disabled, 'bg-surface-card!': isTicked },
            ]"
        />
        <!-- three lines are as high as the photo -->
        <div class="flex-1 min-w-0 pr-6">
            <div
                v-if="gear.brand"
                :class="[
                    'text-sm leading-4.5 text-color-light truncate',
                    { 'opacity-50': disabled },
                ]"
            >
                {{ formatBrand(gear.brand) }}
            </div>
            <div
                :class="[
                    'text-base leading-5.5 text-color truncate',
                    isTicked ? 'font-medium' : 'font-normal',
                    { 'opacity-50': disabled },
                ]"
            >
                {{ gear.name }}
            </div>
            <div class="mt-0.5 flex items-center gap-2">
                <GearWeightTag
                    :weight="gear.weight"
                    size="xs"
                    class="shrink-0"
                />
                <span
                    v-if="hint"
                    class="text-sm leading-4 text-color-light truncate"
                >
                    {{ hint }}
                </span>
            </div>
        </div>
        <span
            v-if="!disabled"
            aria-hidden="true"
            :class="[
                'absolute top-2 right-2 flex items-center justify-center size-5 rounded-full transition duration-200',
                isTicked
                    ? 'text-white'
                    : 'bg-surface-border text-color-light opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100',
            ]"
            :style="isTicked ? { backgroundColor: color } : undefined"
        >
            <UIcon
                name="i-material-symbols-light-check-rounded"
                class="size-4"
            />
        </span>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    gear: Gear;
    selected: boolean;
    /** Can't be selected, e.g. as it is already in the trip */
    disabled?: boolean;
    hint?: string;
}>();
const emit = defineEmits<{
    toggle: [];
}>();

const { formatBrand } = useLangUtils();
const { getCategoryStyle, getSelectedStyle } = useGearCategoryList();
const isTicked = computed(() => props.selected && !props.disabled);
const color = computed(() => getCategoryStyle(props.gear.category).color);
const toggle = () => {
    if (!props.disabled) emit('toggle');
};
</script>
