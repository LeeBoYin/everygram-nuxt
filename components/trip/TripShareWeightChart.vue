<template>
    <div
        class="bg-surface-card rounded-2xl p-4 sm:p-5 flex flex-col gap-4"
    >
        <!-- Header & Mode Switcher -->
        <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
                <h2 class="text-base font-semibold text-color">
                    {{ $t('LABEL_WEIGHT_DISTRIBUTION') }}
                </h2>
                <span
                    v-if="chartMode === 'treemap' && activeTile"
                    class="inline-flex items-center px-1.5 py-0.5 rounded-md text-xs font-medium bg-surface-subtle text-color-light border border-surface-border truncate tabular-nums"
                >
                    {{ activeTile.label }} ·
                    {{ formatWeight(activeTile.weight) }} ({{
                        activeTile.percent
                    }}%)
                </span>
            </div>
            <SegmentedSelect
                v-model="chartMode"
                :options="chartOptions"
                size="xs"
            />
        </div>

        <!-- Mode 1: Ranked Horizontal Bar Chart -->
        <div v-if="chartMode === 'bar'" class="flex flex-col gap-3">
            <div v-for="item in sortedItems" :key="item.id">
                <div
                    :class="[
                        'rounded-lg transition',
                        item.subItems
                            ? 'cursor-pointer hover:bg-surface-hover/60 p-1.5 -mx-1.5'
                            : '',
                    ]"
                    @click="item.subItems && toggleExpand(item.id)"
                >
                    <div
                        class="flex items-center justify-between gap-2 text-sm mb-1.5"
                    >
                        <div class="flex items-center gap-2 min-w-0">
                            <span
                                class="size-2.5 rounded-full shrink-0"
                                :style="{
                                    backgroundColor: item.color,
                                    outline: item.addBorder
                                        ? '1px solid var(--surface-border-strong)'
                                        : undefined,
                                }"
                            />
                            <span class="font-medium text-color truncate">
                                {{ item.label }}
                            </span>
                            <UIcon
                                v-if="item.subItems"
                                :name="
                                    expandedIds[item.id]
                                        ? 'i-material-symbols-light-keyboard-arrow-up-rounded'
                                        : 'i-material-symbols-light-keyboard-arrow-down-rounded'
                                "
                                class="size-4 text-color-light shrink-0"
                            />
                        </div>
                        <div
                            class="flex items-center gap-2.5 shrink-0 tabular-nums"
                        >
                            <span class="font-medium text-color">
                                {{ formatWeight(item.weight) }}
                            </span>
                            <span class="w-9 text-right text-color-light">
                                {{ item.percent }}%
                            </span>
                        </div>
                    </div>
                    <div
                        class="w-full h-2.5 rounded-full bg-surface-subtle overflow-hidden"
                    >
                        <div
                            class="h-full rounded-full transition-all duration-300"
                            :style="{
                                width: `${getRelativeBarPercent(item.weight)}%`,
                                backgroundColor: item.color,
                                boxShadow: item.addBorder
                                    ? 'inset 0 0 0 1px var(--surface-border-strong)'
                                    : undefined,
                            }"
                        />
                    </div>
                </div>
                <!-- Sub-items (e.g. Consumables breakdown) -->
                <div
                    v-if="item.subItems && expandedIds[item.id]"
                    class="flex flex-col gap-1.5 mt-2 ml-4 pl-3 border-l border-surface-border text-xs text-color-light"
                >
                    <div
                        v-for="sub in item.subItems"
                        :key="sub.label"
                        class="flex items-center justify-between gap-2"
                    >
                        <span class="truncate">{{ sub.label }}</span>
                        <div class="flex items-center gap-2.5 shrink-0 tabular-nums">
                            <span>{{ formatWeight(sub.weight) }}</span>
                            <span class="w-8 text-right">
                                {{ getPercent(sub.weight) }}%
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Mode 2: Proportional Treemap -->
        <div v-else class="flex flex-col gap-3">
            <div
                class="relative w-full h-64 sm:h-72 rounded-xl overflow-hidden"
                @mouseleave="activeTileId = null"
            >
                <div
                    v-for="tile in treemapTiles"
                    :key="tile.item.id"
                    class="absolute p-0.5 text-left transition-all duration-200 cursor-default"
                    :style="{
                        left: `${tile.x}%`,
                        top: `${tile.y}%`,
                        width: `${tile.w}%`,
                        height: `${tile.h}%`,
                    }"
                    :title="`${tile.item.label} — ${formatWeight(tile.item.weight)} (${tile.item.percent}%)`"
                    @mouseenter="activeTileId = tile.item.id"
                >
                    <div
                        :class="[
                            'w-full h-full rounded-lg p-2.5 flex flex-col justify-between overflow-hidden transition-all',
                            activeTileId === tile.item.id
                                ? 'ring-2 ring-eg-brown-800 dark:ring-white brightness-95'
                                : 'hover:brightness-95',
                        ]"
                        :style="{
                            backgroundColor: tile.item.color,
                            color: tile.textColor,
                            boxShadow: tile.item.addBorder
                                ? 'inset 0 0 0 1px var(--surface-border-strong)'
                                : undefined,
                        }"
                    >
                        <div
                            v-if="tile.w >= 14 && tile.h >= 16"
                            class="text-xs font-semibold leading-tight truncate"
                        >
                            {{ tile.item.label }}
                        </div>
                        <div
                            v-if="tile.w >= 16 && tile.h >= 24"
                            class="flex items-baseline justify-between gap-1 tabular-nums"
                        >
                            <span class="text-sm font-bold leading-none">
                                {{ formatWeight(tile.item.weight) }}
                            </span>
                            <span class="text-[11px] opacity-80">
                                {{ tile.item.percent }}%
                            </span>
                        </div>
                        <div
                            v-else-if="tile.w >= 10 && tile.h >= 14"
                            class="text-[11px] font-semibold tabular-nums truncate"
                        >
                            {{ tile.item.percent }}%
                        </div>
                    </div>
                </div>
            </div>
            <!-- Compact Legend for small tiles & accessibility -->
            <div
                class="flex flex-wrap gap-x-3 gap-y-1.5 text-xs"
                @mouseleave="activeTileId = null"
            >
                <span
                    v-for="item in sortedItems"
                    :key="item.id"
                    :class="[
                        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md transition cursor-default',
                        activeTileId === item.id
                            ? 'bg-surface-subtle text-color font-semibold'
                            : 'text-color-light hover:text-color',
                    ]"
                    @mouseenter="activeTileId = item.id"
                >
                    <span
                        class="size-2 rounded-full shrink-0"
                        :style="{
                            backgroundColor: item.color,
                            outline: item.addBorder
                                ? '1px solid var(--surface-border-strong)'
                                : undefined,
                        }"
                    />
                    <span>{{ item.label }}</span>
                    <span class="tabular-nums text-color-lighter">
                        {{ item.percent }}%
                    </span>
                </span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { round as _round } from 'lodash-es';
import type { TripSections } from '~/composables/use-trip-sections';

interface ChartCategoryItem {
    id: string;
    label: string;
    weight: number;
    percent: number;
    color: string;
    addBorder?: boolean;
    subItems?: { label: string; weight: number }[];
}

interface TreemapTile {
    item: ChartCategoryItem;
    x: number;
    y: number;
    w: number;
    h: number;
    textColor: string;
}

const props = defineProps<{
    sections: TripSections;
}>();

const i18n = useI18n();
const { formatWeight, gearCategoryToLabel, consumableCategoryToLabel } =
    useLangUtils();

const chartMode = ref<'bar' | 'treemap'>('bar');
const chartOptions = computed(() => [
    {
        label: i18n.t('LABEL_CHART_BAR'),
        value: 'bar' as const,
        icon: 'i-material-symbols-light-align-horizontal-left-rounded',
    },
    {
        label: i18n.t('LABEL_CHART_TREEMAP'),
        value: 'treemap' as const,
        icon: 'i-material-symbols-light-grid-view-outline-rounded',
    },
]);
const expandedIds = ref<Record<string, boolean>>({});
const activeTileId = ref<string | null>(null);

const toggleExpand = (id: string) => {
    expandedIds.value[id] = !expandedIds.value[id];
};

const totalWeight = computed(() => props.sections.packWeight);

const getPercent = (weight: number) =>
    _round((totalWeight.value ? weight / totalWeight.value : 0) * 100);

const sortedItems = computed<ChartCategoryItem[]>(() => {
    const { gears, consumables } = props.sections;
    const raw: Omit<ChartCategoryItem, 'percent'>[] = gears.chartCategories.map(
        ({ category, weight }) => ({
            id: `gear-${category}`,
            label: gearCategoryToLabel(category),
            weight,
            color: constants.GEAR_CATEGORIES[category].color,
        }),
    );
    if (consumables.weight > 0) {
        raw.push({
            id: 'consumables',
            label: i18n.t('LABEL_CONSUMABLES'),
            weight: consumables.weight,
            color: constants.COLORS.CONSUMABLES_WEIGHT,
            addBorder: true,
            subItems: consumables.chartCategories
                .map(({ category, weight }) => ({
                    label: consumableCategoryToLabel(category),
                    weight,
                }))
                .sort((a, b) => b.weight - a.weight),
        });
    }
    return raw
        .filter((item) => item.weight > 0)
        .sort((a, b) => b.weight - a.weight)
        .map((item) => ({
            ...item,
            percent: getPercent(item.weight),
        }));
});

const maxWeight = computed(() =>
    Math.max(...sortedItems.value.map((item) => item.weight), 0),
);

const getRelativeBarPercent = (weight: number) => {
    if (!maxWeight.value) return 0;
    return Math.max(4, Math.round((weight / maxWeight.value) * 100));
};

const activeTile = computed(() =>
    sortedItems.value.find((item) => item.id === activeTileId.value),
);

/**
 * Determine readable text color (#2b2622 or #ffffff) from a hex/CSS color string.
 */
function getContrastTextColor(color: string, addBorder?: boolean): string {
    if (addBorder || !color.startsWith('#')) {
        return '#2b2622';
    }
    const hex = color.replace('#', '');
    if (hex.length !== 6) return '#ffffff';
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.65 ? '#2b2622' : '#ffffff';
}

/**
 * Squarified treemap layout computing normalized 0..100 coordinates.
 */
function computeTreemap(items: ChartCategoryItem[]): TreemapTile[] {
    const total = items.reduce((sum, item) => sum + item.weight, 0);
    if (!total || !items.length) return [];

    const tiles: TreemapTile[] = [];
    let x = 0;
    let y = 0;
    let w = 100;
    let h = 100;

    // Normalize weights to total area = 100 * 100 = 10000
    const remaining = items.map((item) => ({
        item,
        area: (item.weight / total) * 10000,
    }));

    const worstAspect = (row: { area: number }[], sideLen: number) => {
        if (!row.length || sideLen <= 0) return Infinity;
        const sum = row.reduce((s, r) => s + r.area, 0);
        const maxA = Math.max(...row.map((r) => r.area));
        const minA = Math.min(...row.map((r) => r.area));
        const s2 = sideLen * sideLen;
        return Math.max((s2 * maxA) / (sum * sum), (sum * sum) / (s2 * minA));
    };

    while (remaining.length > 0) {
        const horizontal = w >= h;
        const sideLen = horizontal ? h : w;
        const row: { item: ChartCategoryItem; area: number }[] = [
            remaining.shift()!,
        ];

        while (remaining.length > 0) {
            const candidate = [...row, remaining[0]!];
            if (
                worstAspect(candidate, sideLen) <= worstAspect(row, sideLen)
            ) {
                row.push(remaining.shift()!);
            } else {
                break;
            }
        }

        const rowArea = row.reduce((s, r) => s + r.area, 0);
        const stripThickness = sideLen > 0 ? rowArea / sideLen : 0;

        let offset = 0;
        for (const entry of row) {
            const len = stripThickness > 0 ? entry.area / stripThickness : 0;
            const tileRect = horizontal
                ? { x, y: y + offset, w: stripThickness, h: len }
                : { x: x + offset, y, w: len, h: stripThickness };
            tiles.push({
                item: entry.item,
                ...tileRect,
                textColor: getContrastTextColor(
                    entry.item.color,
                    entry.item.addBorder,
                ),
            });
            offset += len;
        }

        if (horizontal) {
            x += stripThickness;
            w = Math.max(0, w - stripThickness);
        } else {
            y += stripThickness;
            h = Math.max(0, h - stripThickness);
        }
    }

    return tiles;
}

const treemapTiles = computed(() => computeTreemap(sortedItems.value));
</script>
