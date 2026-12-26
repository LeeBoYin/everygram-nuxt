<template>
    <SectionPanel>
        <template #header>
            <SectionTitleBar
                class="px-3 lg:px-4 py-2 lg:py-4 rounded-t-xl"
                sticky
            >
                <h2
                    :class="[
                        'font-semibold text-color',
                        compactTitle ? 'text-base' : 'text-xl',
                    ]"
                >
                    {{ title }}
                </h2>
                <slot name="header-actions">
                    <div
                        :class="[
                            'font-bold',
                            compactTitle ? 'text-base' : 'text-lg',
                        ]"
                    >
                        {{ formatWeight(summary.weight) }}
                    </div>
                </slot>
            </SectionTitleBar>
        </template>
        <!-- the last row of the whole card has no line under it -->
        <div
            v-for="{ category, items, weight } in summary.categories"
            :key="category"
            class="flex flex-col gap-4 last:[&_tr:last-child]:border-b-0"
        >
            <CategoryHeader :kind="kind" :category="category" :weight="weight">
                <template #actions>
                    <slot name="category-actions" :category="category" />
                </template>
            </CategoryHeader>
            <div class="lg:pl-12">
                <slot
                    name="category-body"
                    :category="category"
                    :items="items"
                />
            </div>
        </div>
        <div v-if="!summary.categories.length">
            <slot name="empty-state" />
        </div>
    </SectionPanel>
</template>

<script setup lang="ts" generic="T extends GearWithQuantity | Consumable">
import type { TripSection } from '~/composables/use-trip-sections';

defineProps<{
    title: string;
    summary: TripSection<T>;
    /** Gears if left out */
    kind?: CategoryKind;
    compactTitle?: boolean;
}>();

const { formatWeight } = useLangUtils();
</script>
