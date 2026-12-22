<template>
    <template v-if="tier">
        <UPopover
            v-if="interactive"
            mode="hover"
            :open-delay="120"
            :close-delay="150"
            :content="{ side: 'bottom', align: 'start', sideOffset: 6 }"
        >
            <button
                type="button"
                :class="[tagBaseClass, tierColorClass[tier.key], 'cursor-help']"
                :aria-label="tier.label"
                @click.stop
            >
                {{ tier.shortLabel }}
            </button>
            <template #content>
                <div class="p-3 w-68 text-xs flex flex-col gap-2">
                    <div class="font-semibold text-color">
                        {{ $t('LABEL_WEIGHT_TIER_TITLE') }}
                    </div>
                    <p class="text-color-light leading-relaxed">
                        {{ $t('INFO_WEIGHT_TIER_DESC') }}
                    </p>
                    <div class="flex flex-col gap-1.5 pt-0.5">
                        <div
                            v-for="item in tiers"
                            :key="item.key"
                            :class="[
                                'flex items-center justify-between gap-2 px-2 py-1 rounded-md',
                                item.key === tier.key
                                    ? 'bg-surface-subtle font-medium text-color'
                                    : 'text-color-light',
                            ]"
                        >
                            <span class="inline-flex items-center gap-1.5">
                                <span
                                    :class="[
                                        'inline-flex items-center justify-center rounded-[4px] border px-1 py-[2px] text-[9px] font-bold tracking-[0.06em] leading-none w-7 shrink-0',
                                        tierColorClass[item.key],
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
        </UPopover>
        <span
            v-else
            :class="[tagBaseClass, tierColorClass[tier.key]]"
            :title="tier.label"
        >
            {{ tier.shortLabel }}
        </span>
    </template>
</template>

<script setup lang="ts">
import type { BaseWeightTierKey } from '~/utils/weight-tier';

const props = withDefaults(
    defineProps<{
        baseWeight: number;
        tripDays: number;
        size?: 'xs' | 'sm';
        interactive?: boolean;
    }>(),
    {
        size: 'sm',
        interactive: true,
    },
);

const { formatWeight } = useLangUtils();
const tiers = weightTier.BASE_WEIGHT_TIERS;

const tier = computed(() =>
    weightTier.getBaseWeightTier(props.baseWeight, props.tripDays),
);

const tagBaseClass = computed(() =>
    props.size === 'xs'
        ? 'inline-flex items-center justify-center rounded-[5px] border-[1.25px] px-1.5 py-[3px] text-[10px] font-bold tracking-[0.06em] leading-none whitespace-nowrap select-none'
        : 'inline-flex items-center justify-center rounded-[5px] border-[1.25px] px-1.5 py-[3px] text-[11px] font-bold tracking-[0.06em] leading-none whitespace-nowrap select-none',
);

const tierColorClass: Record<BaseWeightTierKey, string> = {
    sul: 'bg-amber-50/80 text-amber-700 border-amber-500/85 dark:bg-amber-950/45 dark:text-amber-300 dark:border-amber-400/75',
    ul: 'bg-emerald-50/70 text-emerald-700 border-emerald-500/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-500/70',
    lw: 'bg-eg-blue-100/70 text-eg-blue-600 border-eg-blue-400/90 dark:bg-eg-blue-800/35 dark:text-eg-blue-300 dark:border-eg-blue-400/70',
};
</script>
