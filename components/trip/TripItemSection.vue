<template>
    <SectionPanel>
        <template #header>
            <SectionTitleBar class="px-3 lg:px-4 py-2 lg:py-4 rounded-t-xl" sticky>
                <h2 class="text-xl font-semibold text-color">{{ title }}</h2>
                <slot name="header-actions">
                    <div class="text-lg font-bold">
                        {{ formatWeight(summary.weight) }}
                    </div>
                </slot>
            </SectionTitleBar>
        </template>
        <div
            v-for="{ category, items, weight } in summary.categories"
            :key="category"
            class="flex flex-col gap-4"
        >
            <CategoryHeader :category="category" :weight="weight">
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
}>();

const { formatWeight } = useLangUtils();
</script>
