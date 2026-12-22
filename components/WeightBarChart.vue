<template>
    <div class="weight-bar-chart flex flex-col gap-4">
        <!-- labels -->
        <div v-if="showLabel" class="flex flex-col gap-1 text-sm">
            <div v-for="(item, index) in sortedItems" :key="item.label">
                <div
                    :class="[
                        'flex gap-2 items-center py-1',
                        { 'cursor-pointer': item.subItems },
                    ]"
                    @click="itemsToggle[index] = !itemsToggle[index]"
                >
                    <div
                        class="weight-bar-chart__bar"
                        :style="{
                            backgroundColor: item.color,
                            width: getBarWidth(item.weight),
                            outline: item.addBorder
                                ? '1px solid var(--surface-border-strong)'
                                : '',
                        }"
                    ></div>
                    <div class="min-w-0 flex items-center gap-0.5">
                        <span class="truncate">{{ item.label }}</span>
                        <UIcon
                            v-if="item.subItems"
                            :name="
                                itemsToggle[index]
                                    ? 'i-material-symbols-light-keyboard-arrow-up-rounded'
                                    : 'i-material-symbols-light-keyboard-arrow-down-rounded'
                            "
                            class="size-4 text-color-light shrink-0"
                        />
                    </div>
                    <DashedLine />
                    <div class="whitespace-nowrap">
                        {{ formatWeight(item.weight) }}
                    </div>
                    <div
                        class="w-8 text-color-light text-right whitespace-nowrap"
                    >
                        {{
                            _round(
                                (totalWeight ? item.weight / totalWeight : 0) *
                                    100,
                            )
                        }}%
                    </div>
                </div>
                <!-- sub items -->
                <div
                    v-if="item.subItems && itemsToggle[index]"
                    class="flex flex-col gap-1 mt-1 ml-4 text-color-light"
                >
                    <div
                        v-for="subItem in item.subItems"
                        class="flex gap-2 items-center py-1"
                        :key="subItem.label"
                    >
                        <div>{{ subItem.label }}</div>
                        <DashedLine />
                        <div>{{ formatWeight(subItem.weight) }}</div>
                        <div class="w-8 text-color-light text-right">
                            {{
                                _round(
                                    (totalWeight
                                        ? subItem.weight / totalWeight
                                        : 0) * 100,
                                )
                            }}%
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { round as _round } from 'lodash-es';
const props = defineProps<{
    items: WeightBarChartItem[];
    showLabel?: boolean;
}>();

const { formatWeight } = useLangUtils();

const totalWeight = computed(() =>
    props.items.reduce((acc, item) => acc + item.weight, 0),
);
const sortedItems = computed(() =>
    [...props.items].sort((a, b) => b.weight - a.weight),
);
const itemsToggle = ref<Record<number, boolean>>(
    props.items.reduce(
        (acc, item, index) => {
            acc[index] = false;
            return acc;
        },
        {} as Record<number, boolean>,
    ),
);
const maxItemWeight = computed(() =>
    Math.max(...props.items.map((item) => item.weight), 0),
);
const getBarWidth = (weight: number) => {
    if (
        props.items.length <= 1 ||
        totalWeight.value === 0 ||
        maxItemWeight.value === 0
    ) {
        return '';
    }
    // bars shrink with the card so long labels still fit on one line
    return `calc(clamp(40px, 100cqw - 220px, 140px) * ${weight / maxItemWeight.value})`;
};
</script>

<style lang="scss">
.weight-bar-chart {
    container-type: inline-size;
    &__section {
        flex: 1 1 auto;
        transition: all 0.3s;
        &:first-child {
            border-top-left-radius: 4px;
            border-bottom-left-radius: 4px;
        }
        &:last-child {
            border-top-right-radius: 4px;
            border-bottom-right-radius: 4px;
        }
        &:hover {
            transition: 0.2s;
            transform: scaleY(1.2);
        }
    }
    &__bar {
        max-width: 140px;
        min-width: 6px;
        height: 12px;
        border-radius: 2px;
        flex-shrink: 0;
        transition: all 0.3s;
    }
}
</style>
