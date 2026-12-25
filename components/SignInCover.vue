<!-- Looks like `spa-loading-template.html`, see `use-sign-in.ts` -->
<template>
    <div
        v-if="isEnteringApp"
        class="fixed inset-0 z-60 flex items-center justify-center bg-surface-ground"
        role="status"
        aria-label="Loading"
    >
        <img src="/image/logo-horizontal.svg" alt="" class="h-8 dark:hidden" />
        <img
            src="/image/logo-horizontal-white.svg"
            alt=""
            class="h-8 hidden dark:block"
        />
    </div>
</template>

<script setup lang="ts">
const { isEnteringApp } = useSignIn();
</script>
