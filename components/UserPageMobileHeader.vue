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
onMounted(() => {
    shouldRender.value = true;
});
</script>
