<template>
    <!-- the session is still being restored: a sign-in button here makes
    signed-in users think they were signed out -->
    <UButton
        v-if="!isAuthReady"
        :color="buttonColor"
        class="rounded-full"
        loading
        :label="$t('ACTION_START_USING_EVERYGRAM')"
        disabled
    />
    <template v-else-if="!user || isSigningIn">
        <UButton
            :label="$t('ACTION_SIGN_IN_WITH_GOOGLE')"
            :color="buttonColor"
            class="rounded-full"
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
        >
            <template #trailing>
                <i class="pi pi-arrow-right" />
            </template>
        </UButton>
    </template>
    <template v-else>
        <NuxtLink to="/trips">
            <UButton
                :color="buttonColor"
                class="rounded-full"
                :label="$t('ACTION_START_USING_EVERYGRAM')"
            >
                <template #trailing>
                    <i class="pi pi-arrow-right" />
                </template>
            </UButton>
        </NuxtLink>
    </template>
</template>

<script setup lang="ts">
const props = defineProps<{
    severity?:
        | 'primary'
        | 'secondary'
        | 'success'
        | 'info'
        | 'warning'
        | 'danger'
        | 'contrast';
    containerName?: string; // for analytics
}>();

const buttonColor = computed(() => {
    if (props.severity === 'secondary') return 'secondary';
    if (props.severity === 'danger') return 'error';
    if (props.severity === 'contrast') return 'neutral';
    if (props.severity === 'success') return 'success';
    if (props.severity === 'info') return 'info';
    if (props.severity === 'warning') return 'warning';
    return 'primary';
});

const userStore = useUserStore();
const { user, isAuthReady } = storeToRefs(userStore);
const { onSignInWithGoogle, isSigningIn } = useSignIn();
</script>
