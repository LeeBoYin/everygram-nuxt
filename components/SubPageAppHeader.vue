<template>
    <template v-if="shouldRender">
        <Teleport to="#app-header-navigation-slot">
            <slot name="navigation" />
        </Teleport>
        <Teleport to="#app-header-mobile-actions-slot">
            <slot name="mobile-actions" />
        </Teleport>
    </template>
</template>

<script setup lang="ts">
const shouldRender = ref(false);
let frame = 0;
// a page can be ready before the layout around it is in the document
const renderWhenShown = () => {
    if (document.getElementById('app-header-mobile-actions-slot'))
        shouldRender.value = true;
    else frame = requestAnimationFrame(renderWhenShown);
};
onMounted(renderWhenShown);
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>
