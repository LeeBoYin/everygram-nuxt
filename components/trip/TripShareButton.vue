<template>
    <div>
        <div v-if="isLargeScreen">
            <UPopover :ui="{ content: 'rounded-lg p-4 w-[30rem]' }">
                <PrimeButton
                    type="button"
                    rounded
                    :text="text"
                    :outlined="outlined"
                    :raised="raised"
                    :severity="severity"
                    :size="size"
                    :label="$t('ACTION_SHARE')"
                >
                    <template #icon>
                        <span class="material-symbols-outlined mr-2"
                            >ios_share</span
                        >
                    </template>
                </PrimeButton>
                <template #content>
                    <TripShareContent :trip="trip" />
                </template>
            </UPopover>
        </div>
        <div v-else>
            <PrimeButton
                type="button"
                rounded
                :text="text"
                :outlined="outlined"
                :raised="raised"
                :severity="severity"
                :size="size"
                aria-haspopup="true"
                @click="isOpenBottomMenu = true"
            >
                <template #icon>
                    <span class="material-symbols-outlined">ios_share</span>
                </template>
            </PrimeButton>
            <BottomSheet
                :isOpen="isOpenBottomMenu"
                @close="isOpenBottomMenu = false"
            >
                <TripShareContent :trip="trip" />
            </BottomSheet>
        </div>
    </div>
</template>

<script setup lang="ts">
defineProps<{
    trip: Trip;
    text?: boolean;
    outlined?: boolean;
    raised?: boolean;
    severity?: string;
    size?: 'small' | 'large';
}>();

const { isLargeScreen } = useDeviceMeta();

// mobile menu
const isOpenBottomMenu = ref(false);
</script>
