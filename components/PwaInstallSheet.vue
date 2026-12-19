<template>
    <BottomSheet :isOpen="isOpen" @close="$emit('close')">
        <div class="flex flex-col gap-4 px-2 pt-1 pb-3">
            <div class="flex items-center justify-between gap-2">
                <h2 class="text-lg font-semibold text-color">
                    {{ $t('PWA_INSTALL_TITLE') }}
                </h2>
                <UButton
                    color="neutral"
                    variant="ghost"
                    size="sm"
                    square
                    icon="i-material-symbols-light-close-rounded"
                    :aria-label="$t('ACTION_CANCEL')"
                    @click="$emit('close')"
                />
            </div>
            <p class="text-sm text-color-light leading-relaxed">
                {{ $t('PWA_INSTALL_DESC') }}
            </p>

            <!-- Platform switcher -->
            <div
                class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface-subtle text-sm"
            >
                <button
                    type="button"
                    :class="[
                        'py-1.5 rounded-lg font-medium transition-colors cursor-pointer',
                        selectedPlatform === 'ios'
                            ? 'bg-surface-card text-color shadow-xs'
                            : 'text-color-light hover:text-color',
                    ]"
                    @click="selectedPlatform = 'ios'"
                >
                    iOS (Safari)
                </button>
                <button
                    type="button"
                    :class="[
                        'py-1.5 rounded-lg font-medium transition-colors cursor-pointer',
                        selectedPlatform === 'android'
                            ? 'bg-surface-card text-color shadow-xs'
                            : 'text-color-light hover:text-color',
                    ]"
                    @click="selectedPlatform = 'android'"
                >
                    Android (Chrome)
                </button>
            </div>

            <!-- iOS Safari steps -->
            <ol
                v-if="selectedPlatform === 'ios'"
                class="flex flex-col gap-3 text-sm text-color"
            >
                <li
                    class="flex items-center gap-3 p-3 rounded-xl bg-surface-subtle"
                >
                    <div
                        class="size-9 rounded-lg bg-surface-card border border-surface-border flex items-center justify-center shrink-0"
                    >
                        <UIcon
                            name="i-material-symbols-light-ios-share-rounded"
                            class="size-5 text-primary"
                        />
                    </div>
                    <span>1. {{ $t('PWA_INSTALL_IOS_STEP_1') }}</span>
                </li>
                <li
                    class="flex items-center gap-3 p-3 rounded-xl bg-surface-subtle"
                >
                    <div
                        class="size-9 rounded-lg bg-surface-card border border-surface-border flex items-center justify-center shrink-0"
                    >
                        <UIcon
                            name="i-material-symbols-light-add-box-outline-rounded"
                            class="size-5 text-primary"
                        />
                    </div>
                    <span>2. {{ $t('PWA_INSTALL_IOS_STEP_2') }}</span>
                </li>
                <li
                    class="flex items-center gap-3 p-3 rounded-xl bg-surface-subtle"
                >
                    <div
                        class="size-9 rounded-lg bg-surface-card border border-surface-border flex items-center justify-center shrink-0"
                    >
                        <UIcon
                            name="i-material-symbols-light-check-rounded"
                            class="size-5 text-primary"
                        />
                    </div>
                    <span>3. {{ $t('PWA_INSTALL_IOS_STEP_3') }}</span>
                </li>
            </ol>

            <!-- Android / Chrome manual steps -->
            <ol v-else class="flex flex-col gap-3 text-sm text-color">
                <li
                    class="flex items-center gap-3 p-3 rounded-xl bg-surface-subtle"
                >
                    <div
                        class="size-9 rounded-lg bg-surface-card border border-surface-border flex items-center justify-center shrink-0"
                    >
                        <UIcon
                            name="i-material-symbols-light-more-vert"
                            class="size-5 text-primary"
                        />
                    </div>
                    <span>1. {{ $t('PWA_INSTALL_ANDROID_STEP_1') }}</span>
                </li>
                <li
                    class="flex items-center gap-3 p-3 rounded-xl bg-surface-subtle"
                >
                    <div
                        class="size-9 rounded-lg bg-surface-card border border-surface-border flex items-center justify-center shrink-0"
                    >
                        <UIcon
                            name="i-material-symbols-light-install-mobile-rounded"
                            class="size-5 text-primary"
                        />
                    </div>
                    <span>2. {{ $t('PWA_INSTALL_ANDROID_STEP_2') }}</span>
                </li>
            </ol>

            <UButton
                color="secondary"
                size="lg"
                :label="$t('ACTION_GOT_IT')"
                class="w-full justify-center"
                @click="$emit('close')"
            />
        </div>
    </BottomSheet>
</template>

<script setup lang="ts">
defineProps<{
    isOpen: boolean;
}>();

defineEmits<{
    close: [];
}>();

const { isIos } = usePwaInstall();
const selectedPlatform = ref<'ios' | 'android'>('ios');

onMounted(() => {
    const isAndroid = /Android/i.test(navigator.userAgent);
    selectedPlatform.value = isAndroid && !isIos.value ? 'android' : 'ios';
});
</script>
