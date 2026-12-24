<!-- Buttons to filter gears by one or more categories -->
<template>
    <div class="flex items-start gap-2">
        <div
            ref="list"
            role="group"
            :aria-label="$t('LABEL_CATEGORY')"
            :class="[
                'flex-1 min-w-0 flex lg:flex-wrap gap-2 max-lg:-ml-4 max-lg:pl-4 py-0.5 overflow-x-auto lg:overflow-visible overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
                // up to the edge of the screen on a phone
                { 'max-lg:-mr-4 max-lg:pr-4': !selected.length },
            ]"
            :style="{ maskImage }"
        >
            <button
                v-for="category in options"
                :key="category"
                type="button"
                :aria-pressed="selected.includes(category)"
                :class="[
                    'shrink-0 inline-flex items-center gap-1.5 h-9 pl-1.5 pr-3 rounded-full border text-sm whitespace-nowrap text-color cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary',
                    selected.includes(category)
                        ? 'font-medium'
                        : 'border-surface-border hover:bg-surface-hover',
                ]"
                :style="
                    selected.includes(category)
                        ? getSelectedStyle(category)
                        : undefined
                "
                @click="$emit('toggle', category)"
            >
                <GearCategoryAvatar :category="category" size="small" />
                {{ gearCategoryToLabel(category) }}
            </button>
        </div>
        <UButton
            color="neutral"
            variant="ghost"
            size="sm"
            :class="[
                'shrink-0 h-10 -mr-2.5',
                // keeps its space, or the buttons would move to other lines
                { 'max-lg:hidden lg:invisible': !selected.length },
            ]"
            :label="$t('ACTION_CLEAR_SELECTED', { num: selected.length })"
            @click="$emit('clear')"
        />
    </div>
</template>

<script setup lang="ts">
defineProps<{
    options: GearCategory[];
    selected: GearCategory[];
}>();
defineEmits<{
    toggle: [category: GearCategory];
    clear: [];
}>();

const { gearCategoryToLabel } = useLangUtils();
const { getSelectedStyle } = useGearCategoryList();

// a remembered category can be out of sight on a phone
const list = useTemplateRef<HTMLElement>('list');
onMounted(() => {
    const first = list.value?.querySelector<HTMLElement>(
        '[aria-pressed="true"]',
    );
    if (!first || !list.value) return;
    const { left } = list.value.getBoundingClientRect();
    list.value.scrollLeft += first.getBoundingClientRect().left - left - 16;
});

// fades out where there is more to scroll to
const { hasMoreLeft, hasMoreRight } = useHasMoreSideways(() => list.value);
const maskImage = computed(() => {
    if (!hasMoreLeft.value && !hasMoreRight.value) return undefined;
    const left = hasMoreLeft.value ? 'transparent, black 3rem' : 'black';
    const right = hasMoreRight.value
        ? 'black calc(100% - 3rem), transparent'
        : 'black';
    return `linear-gradient(to right, ${left}, ${right})`;
});
</script>
