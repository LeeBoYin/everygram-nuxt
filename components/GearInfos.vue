<template>
    <div class="gear-infos flex items-center gap-1.5 tabular-nums">
        <template v-for="(infoComponent, index) in infoComponents" :key="index">
            <span
                v-if="
                    index > 0 &&
                    infoComponents[index - 1]?.key !== 'category-avatar'
                "
                class="text-color-lightest select-none"
                aria-hidden="true"
                >·</span
            >
            <component
                :is="infoComponent['component']"
                v-bind="infoComponent['props']"
            />
        </template>
    </div>
</template>

<script lang="ts" setup>
import { isNumber } from 'lodash-es';
import type { Component } from 'vue';
import GearCategoryAvatar from './GearCategoryAvatar.vue';
import CategoryLabel from './CategoryLabel.vue';
import GearWeightTag from './GearWeightTag.vue';
import GearUsedCountInfo from './GearUsedCountInfo.vue';
import GearAgeInfo from './GearAgeInfo.vue';
import ArchivedGearTag from './ArchivedGearTag.vue';
import InlineText from './InlineText.vue';

type GearInfo =
    | 'category-avatar'
    | 'category'
    | 'weight'
    | 'price'
    | 'acquiredDate'
    | 'age'
    | 'usedCount'
    | 'archived';

const props = defineProps<{
    gear: Gear;
    infos: GearInfo[];
}>();

const { formatPrice } = useLangUtils();
const { isLargeScreen } = useDeviceMeta();
const userTripsStore = useUserTripsStore();
const { trips } = storeToRefs(userTripsStore);

function getInfoComponent(
    gear: Gear,
    info: GearInfo,
): { component: Component; props?: Record<string, any> } | null {
    switch (info) {
        case 'category-avatar':
            return {
                component: GearCategoryAvatar,
                props: {
                    category: gear.category,
                    size: 'small',
                },
            };
        case 'category':
            return {
                component: CategoryLabel,
                props: { category: gear.category },
            };
        case 'weight':
            return {
                component: GearWeightTag,
                props: {
                    weight: gear.weight,
                    size: isLargeScreen.value ? 'sm' : 'xs',
                },
            };
        case 'price':
            const formattedPrice =
                gear.currency && isNumber(gear.price)
                    ? formatPrice(gear.currency, gear.price)
                    : null;
            return formattedPrice
                ? {
                      component: InlineText,
                      props: {
                          text: formattedPrice,
                          class: isLargeScreen.value ? 'text-sm' : 'text-xs',
                      },
                  }
                : null;
        case 'acquiredDate':
            return gear.acquiredDate
                ? {
                      component: InlineText,
                      props: {
                          text: gear.acquiredDate,
                          class: isLargeScreen.value ? 'text-sm' : 'text-xs',
                      },
                  }
                : null;
        case 'age':
            return gear.acquiredDate
                ? {
                      component: GearAgeInfo,
                      props: {
                          date: gear.acquiredDate,
                          class: isLargeScreen.value ? 'text-sm' : 'text-xs',
                      },
                  }
                : null;
        case 'usedCount':
            const usedCount = dataUtils.getGearUsedCount(gear, trips.value);
            return {
                component: GearUsedCountInfo,
                props: {
                    count: usedCount,
                    class: isLargeScreen.value ? 'text-sm' : 'text-xs',
                },
            };

        case 'archived':
            return gear.isArchived
                ? {
                      component: ArchivedGearTag,
                      props: {
                          gear,
                          size: isLargeScreen.value ? 'sm' : 'xs',
                      },
                  }
                : null;

        default:
            return null;
    }
}

const infoComponents = computed(() => {
    return props.infos
        .map((info) => {
            const comp = getInfoComponent(props.gear, info);
            return comp ? { ...comp, key: info } : null;
        })
        .filter((infoComponent) => infoComponent !== null);
});
</script>
