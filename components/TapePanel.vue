<template>
    <div class="tape-panel p-8">
        <slot></slot>
        <img
            src="/image/washi-tape.png"
            alt="tape"
            class="tape-panel__tape-a"
        />
        <img
            src="/image/washi-tape.png"
            alt="tape"
            class="tape-panel__tape-b"
        />
    </div>
</template>

<script lang="ts" setup></script>

<style lang="scss">
@import '~/assets/theme/_eg-colors.scss';
.tape-panel {
    position: relative;
    background-color: $eg-c-brown-100;
    border-radius: 0.75rem;
    --tape-offset: calc(var(--page-container-padding) * -0.8);

    &__tape-a,
    &__tape-b {
        position: absolute;
        width: 75px;
        z-index: 1; // Ensure the tape is behind the content
    }
    &__tape-a {
        top: var(--tape-offset);
        left: var(--tape-offset);
    }
    &__tape-b {
        bottom: var(--tape-offset);
        right: var(--tape-offset);
    }
}

.dark .tape-panel {
    background-color: var(--surface-section);

    &__tape-a,
    &__tape-b {
        filter: invert(0.85) sepia(0.2) brightness(0.75);
        opacity: 0.7;
    }
}
</style>
