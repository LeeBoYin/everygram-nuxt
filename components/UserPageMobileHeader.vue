<template>
    <template v-if="shouldRender">
        <Teleport to="#user-page-mobile-actions-slot">
            <slot name="actions" />
        </Teleport>
        <Teleport to="#user-page-mobile-subtitle-slot">
            <slot name="subtitle" />
        </Teleport>
    </template>
</template>

<script setup lang="ts">
const shouldRender = ref(false);
let frame = 0;
// a page can be ready before the layout around it is in the document
const renderWhenShown = () => {
    if (document.getElementById('user-page-mobile-actions-slot'))
        shouldRender.value = true;
    else frame = requestAnimationFrame(renderWhenShown);
};
onMounted(renderWhenShown);
onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>
