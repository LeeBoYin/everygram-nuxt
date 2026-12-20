<template>
    <div>
        <div v-if="isLargeScreen">
            <UPopover :ui="{ content: 'p-4 w-[30rem]' }">
                <UButton
                    type="button"
                    :variant="text ? 'ghost' : outlined ? 'outline' : 'solid'"
                    :color="
                        severity === 'secondary'
                            ? 'secondary'
                            : severity === 'danger'
                              ? 'error'
                              : severity === 'contrast'
                                ? 'neutral'
                                : 'secondary'
                    "
                    :size="
                        size === 'large' ? 'lg' : size === 'small' ? 'sm' : 'lg'
                    "
                    icon="i-material-symbols-light-ios-share-rounded"
                    :label="$t('ACTION_SHARE')"
                />
                <template #content>
                    <TripShareContent :trip="trip" />
                </template>
            </UPopover>
        </div>
        <div v-else>
            <UButton
                type="button"
                :variant="text ? 'ghost' : outlined ? 'outline' : 'solid'"
                :color="
                    severity === 'secondary'
                        ? 'secondary'
                        : severity === 'danger'
                          ? 'error'
                          : severity === 'contrast'
                            ? 'neutral'
                            : 'secondary'
                "
                :size="size === 'large' ? 'lg' : size === 'small' ? 'sm' : 'lg'"
                icon="i-material-symbols-light-ios-share-rounded"
                square
                aria-haspopup="true"
                @click="isOpenBottomMenu = true"
            />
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
