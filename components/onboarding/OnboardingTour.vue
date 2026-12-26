<!-- The main features of the app, then where to start -->
<template>
    <OnboardingFeatureTour :open="isOpen" :steps="steps" @close="close">
        <template #media="{ index }">
            <div
                v-if="index < 2"
                class="absolute left-1/2 -translate-x-1/2 top-14 lg:top-8 w-[40rem] shadow-lg rounded-2xl"
                :style="{ zoom: isLargeScreen ? 0.78 : 0.6 }"
            >
                <HomeKeyFeaturePreview :variant="index ? 'trip' : 'gears'" />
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
                class="h-full mx-auto mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180"
            />
        </template>
        <template #actions>
            <UButton
                color="secondary"
                size="xl"
                block
                :label="$t('ACTION_PREPARE_TRIP')"
                @click="start('create-trip')"
            />
            <UButton
                color="neutral"
                variant="outline"
                size="xl"
                block
                :label="$t('ACTION_ORGANIZE_GEAR_FIRST')"
                @click="start('create-gear')"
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
    /** Loaded, and the library has no gear */
    isNewUser: boolean;
}>();
const emit = defineEmits<{ 'create-trip': []; 'create-gear': [] }>();

const { isLargeScreen } = useDeviceMeta();
const { isOpen, openOnce, close } = useOnboarding();
const { t } = useI18n();

const steps = computed(() =>
    ['GEARS', 'TRIP', 'HISTORY', 'START'].map((name) => ({
        title: t(`INFO_ONBOARDING_${name}_TITLE`),
        description: t(`INFO_ONBOARDING_${name}_DESC`),
    })),
);

/** Closed first: the form never opens on top of it */
const start = async (event: 'create-trip' | 'create-gear') => {
    close();
    await nextTick();
    if (event === 'create-trip') emit('create-trip');
    else emit('create-gear');
};

watch(
    () => props.isNewUser,
    (isNewUser) => isNewUser && openOnce(),
);
onMounted(() => props.isNewUser && openOnce());
// left open by going to another page
onBeforeUnmount(() => (isOpen.value = false));
</script>
