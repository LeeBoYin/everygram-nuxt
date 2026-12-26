<!-- The main features of the app, then where to start -->
<template>
    <OnboardingFeatureTour :open="isOpen" :steps="steps" @close="close">
        <template #media="{ index }">
            <!-- shrunk to the width of the sheet: CSS `zoom` differs on iOS -->
            <div
                v-if="index < 2"
                class="absolute inset-x-4 top-14 lg:inset-x-10 lg:top-8"
            >
                <div
                    class="origin-top-left shadow-lg rounded-2xl"
                    :style="{
                        width: `${100 / previewScale}%`,
                        transform: `scale(${previewScale})`,
                    }"
                >
                    <HomeKeyFeaturePreview
                        :variant="index ? 'trip' : 'gears'"
                    />
                </div>
            </div>
            <div
                v-else-if="index === 2"
                class="h-full flex items-center justify-center gap-4 px-5 lg:px-7"
            >
                <div
                    class="relative w-[52%] shrink-0 aspect-square rounded-xl bg-white dark:bg-surface-card shadow-md"
                >
                    <img
                        src="/image/empty-gear.webp"
                        alt=""
                        class="size-full object-contain dark:mix-blend-screen dark:invert dark:hue-rotate-180"
                    />
                    <span
                        v-for="tag in SAMPLE_TAGS"
                        :key="tag.name"
                        class="absolute -translate-x-1/2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[0.6875rem] lg:text-xs whitespace-nowrap"
                        :style="{ left: tag.left, top: tag.top }"
                    >
                        {{ tag.name }}
                    </span>
                </div>
                <div
                    class="flex-1 min-w-0 rounded-xl bg-surface-card shadow-md p-3 lg:p-4 flex flex-col gap-2"
                >
                    <div class="text-xs text-color-light">Yamatomichi</div>
                    <div class="font-semibold text-color -mt-1.5">THREE</div>
                    <div
                        class="text-xs text-color-light border-t border-surface-border pt-2"
                    >
                        {{ $t('LABEL_USED_IN_TRIPS') }}
                    </div>
                    <div
                        v-for="i in 3"
                        :key="i"
                        class="flex items-center gap-1 text-xs lg:text-sm text-color"
                    >
                        <UIcon
                            name="i-material-symbols-light-landscape-outline-rounded"
                            class="size-4 shrink-0"
                        />
                        <span class="truncate">
                            {{ $t(`INFO_ONBOARDING_SAMPLE_TRIP_${i}`) }}
                        </span>
                    </div>
                </div>
            </div>
            <img
                v-else
                src="/image/empty-camping.webp"
                alt=""
                class="size-full object-contain mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180"
            />
        </template>
        <template #actions>
            <UButton
                color="secondary"
                size="xl"
                block
                :label="$t('ACTION_PREPARE_TRIP')"
                @click="goTo('/trips')"
            />
            <UButton
                color="neutral"
                variant="outline"
                size="xl"
                block
                :label="$t('ACTION_ORGANIZE_GEAR_FIRST')"
                @click="goTo('/gears')"
            />
        </template>
    </OnboardingFeatureTour>
</template>

<script setup lang="ts">
const SAMPLE_TAGS = [
    { name: 'THREE', left: '50%', top: '34%' },
    { name: 'Trekking Poles', left: '25%', top: '62%' },
    { name: 'Titan Kettle', left: '76%', top: '44%' },
];

const props = defineProps<{
    /** The page has loaded */
    isReady: boolean;
}>();

const { isLargeScreen } = useDeviceMeta();
const previewScale = computed(() => (isLargeScreen.value ? 0.78 : 0.7));
const { isOpen, openOnce, close } = useOnboarding();
const { t } = useI18n();

const steps = computed(() =>
    ['GEARS', 'TRIP', 'HISTORY', 'START'].map((name) => ({
        title: t(`INFO_ONBOARDING_${name}_TITLE`),
        description: t(`INFO_ONBOARDING_${name}_DESC`),
    })),
);

const goTo = async (path: '/trips' | '/gears') => {
    close();
    await navigateTo(path);
};

watch(
    () => props.isReady,
    (isReady) => isReady && openOnce(),
);
onMounted(() => props.isReady && openOnce());
// left open by going to another page
onBeforeUnmount(() => (isOpen.value = false));
</script>
