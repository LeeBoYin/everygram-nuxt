<!--
    The previous / next buttons above the iOS keyboard skip fields that are out
    of view. This invisible field next to a real one is always in view, so they
    stop here instead, and the parent moves the focus on to the right field.
-->
<template>
    <input
        type="text"
        class="field-stop"
        aria-hidden="true"
        autocomplete="off"
        :style="{ left: `${index * 2}px` }"
    />
</template>

<script setup lang="ts">
defineProps<{
    /** Unique within the form, as they must not cover each other */
    index: number;
}>();
</script>

<style lang="scss">
.field-stop {
    position: fixed;
    top: 0;
    z-index: 1;
    width: 2px;
    height: 2px;
    padding: 0;
    border: 0;
    opacity: 0;
    font-size: 16px; // iOS zooms in on smaller text
}
</style>
