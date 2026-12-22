<!-- Explanation of the base weight tiers, shown in a popover or bottom sheet -->
<template>
    <div class="flex flex-col gap-2">
        <div class="font-semibold text-color">
            {{ $t('LABEL_WEIGHT_TIER_TITLE') }}
        </div>
        <p class="text-color-light leading-relaxed">
            {{ $t('INFO_WEIGHT_TIER_DESC') }}
        </p>
        <div class="flex flex-col gap-1.5 pt-0.5">
            <div
                v-for="item in weightTier.BASE_WEIGHT_TIERS"
                :key="item.key"
                :class="[
                    'flex items-center justify-between gap-2 px-2 py-1 rounded-md',
                    item.key === currentKey
                        ? 'bg-surface-subtle font-medium text-color'
                        : 'text-color-light',
                ]"
            >
                <span class="inline-flex items-center gap-1.5">
                    <span
                        :class="[
                            'inline-flex items-center justify-center rounded-[4px] border px-1 py-[2px] text-[9px] font-bold tracking-[0.06em] leading-none whitespace-nowrap w-7 shrink-0',
                            weightTierColorClass[item.key],
                        ]"
                    >
                        {{ item.shortLabel }}
                    </span>
                    <span>{{ item.label }}</span>
                </span>
                <span class="tabular-nums text-color-lighter">
                    {{
                        $t('INFO_WEIGHT_TIER_THRESHOLD', {
                            weight: formatWeight(item.maxGrams),
                        })
                    }}
                </span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { BaseWeightTierKey } from '~/utils/weight-tier';
import { weightTierColorClass } from '~/utils/weight-tier-style';

defineProps<{
    currentKey: BaseWeightTierKey;
}>();

const { formatWeight } = useLangUtils();
</script>
