<template>
    <template v-if="tier">
        <template v-if="interactive && isTouchDevice">
            <button
                type="button"
                :class="[tagBaseClass, tierColorClass[tier.key]]"
                :aria-label="tier.label"
                aria-haspopup="dialog"
                @click.stop="openSheet"
            >
                {{ tier.shortLabel }}
            </button>
            <BottomSheet
                v-if="hasOpenedSheet"
                :isOpen="isSheetOpen"
                @close="isSheetOpen = false"
            >
                <WeightTierGuide class="text-sm" :current-key="tier.key" />
            </BottomSheet>
        </template>
        <UPopover
            v-else-if="interactive"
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
                <WeightTierGuide
                    class="p-3 w-68 text-xs"
                    :current-key="tier.key"
                />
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
import { weightTierColorClass } from '~/utils/weight-tier-style';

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

const { isTouchDevice } = useDeviceMeta();
const hasOpenedSheet = ref(false);
const isSheetOpen = ref(false);
const openSheet = async () => {
    if (!hasOpenedSheet.value) {
        hasOpenedSheet.value = true;
        // mount closed first so the first open is animated too
        await nextTick();
    }
    isSheetOpen.value = true;
};

const tier = computed(() =>
    weightTier.getBaseWeightTier(props.baseWeight, props.tripDays),
);

const tagBaseClass = computed(() =>
    props.size === 'xs'
        ? 'inline-flex items-center justify-center rounded-[5px] border-[1.25px] px-1.5 py-[3px] text-[10px] font-bold tracking-[0.06em] leading-none whitespace-nowrap select-none'
        : 'inline-flex items-center justify-center rounded-[5px] border-[1.25px] px-1.5 py-[3px] text-[11px] font-bold tracking-[0.06em] leading-none whitespace-nowrap select-none',
);

const tierColorClass = weightTierColorClass;
</script>
