<template>
    <!-- the session is still being restored: a sign-in button here makes
    signed-in users think they were signed out -->
    <UButton
        v-if="!isAuthReady"
        :color="buttonColor"
        :size="size"
        :class="ctaClass"
        loading
        :label="$t('ACTION_START_USING_EVERYGRAM')"
        disabled
    />
    <template v-else-if="!user || isSigningIn">
        <UButton
            :label="$t('ACTION_SIGN_IN_WITH_GOOGLE')"
            :color="buttonColor"
            :size="size"
            trailing-icon="i-material-symbols-light-arrow-forward-rounded"
            :class="ctaClass"
            :loading="isSigningIn"
            @click="
                () => {
                    onSignInWithGoogle();
                    analyticsUtils.log(
                        constants.ANALYTICS_EVENTS.CLICK_CTA_BUTTON,
                        { page_name: 'home', container_name: containerName },
                    );
                }
            "
        />
    </template>
    <template v-else>
        <NuxtLink to="/trips">
            <UButton
                :color="buttonColor"
                :size="size"
                trailing-icon="i-material-symbols-light-arrow-forward-rounded"
                :class="ctaClass"
                :label="$t('ACTION_START_USING_EVERYGRAM')"
            />
        </NuxtLink>
    </template>
</template>

<script setup lang="ts">
const props = withDefaults(
    defineProps<{
        severity?:
            | 'primary'
            | 'secondary'
            | 'success'
            | 'info'
            | 'warning'
            | 'danger'
            | 'contrast';
        size?: 'lg' | 'xl';
        containerName?: string; // for analytics
    }>(),
    {
        severity: undefined,
        size: 'lg',
        containerName: undefined,
    },
);

const buttonColor = computed(() => {
    if (props.severity === 'secondary') return 'secondary';
    if (props.severity === 'danger') return 'error';
    if (props.severity === 'contrast') return 'neutral';
    if (props.severity === 'success') return 'success';
    if (props.severity === 'info') return 'info';
    if (props.severity === 'warning') return 'warning';
    return 'primary';
});

const ctaClass = computed(() =>
    props.severity === 'contrast'
        ? 'bg-white text-[#2b2622] hover:bg-eg-brown-50 disabled:bg-white aria-disabled:bg-white disabled:text-[#2b2622] aria-disabled:text-[#2b2622]'
        : '',
);

const userStore = useUserStore();
const { user, isAuthReady } = storeToRefs(userStore);
const { onSignInWithGoogle, isSigningIn } = useSignIn();
</script>
