<template>
    <div>
        <div v-if="isLargeScreen">
            <UPopover :ui="{ content: 'rounded-lg p-4 w-[30rem]' }">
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
                                : 'primary'
                    "
                    :size="
                        size === 'large' ? 'lg' : size === 'small' ? 'sm' : 'md'
                    "
                    :label="$t('ACTION_SHARE')"
                    class="rounded-full"
                >
                    <template #leading>
                        <span class="material-symbols-outlined mr-1"
                            >ios_share</span
                        >
                    </template>
                </UButton>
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
                            : 'primary'
                "
                :size="size === 'large' ? 'lg' : size === 'small' ? 'sm' : 'md'"
                square
                class="rounded-full"
                aria-haspopup="true"
                @click="isOpenBottomMenu = true"
            >
                <span class="material-symbols-outlined">ios_share</span>
            </UButton>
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
