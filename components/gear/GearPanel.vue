<!--
    Creates, shows and edits gears on top of the current page. Which one is in
    the URL: open it with `useGearPanel`.
-->
<template>
    <GearCreatePanel ref="createPanel" :trip-id="tripId" :is-instant />
    <GearDetailPanel
        ref="detailPanel"
        :trip-id="tripId"
        :docked="docked"
        :is-instant
        @edit-quantity="
            (gear, section) => $emit('edit-quantity', gear, section)
        "
        @remove="(gear, section) => $emit('remove', gear, section)"
    />
</template>

<script setup lang="ts">
const props = defineProps<{
    /** The trip of the page: created gears are also added to it */
    tripId?: string;
    /** On desktop, a viewed gear pushes the page aside */
    docked?: boolean;
}>();

defineEmits<{
    /** Only on the page of a trip */
    'edit-quantity': [gear: GearWithQuantity, section: TripGearType];
    remove: [gear: Gear, section: TripGearType];
}>();

const { isOpen, isCreating } = useGearPanel();
const createPanel = useTemplateRef('createPanel');
const detailPanel = useTemplateRef('detailPanel');

// already open: only its content seems to change
const { isLargeScreen } = useDeviceMeta();
const isDocked = () => !!props.docked && isLargeScreen.value;
const isInstant = ref(false);
watch([isOpen, isCreating], ([isOpenNow], [wasOpen]) => {
    isInstant.value = isOpenNow && wasOpen && !isDocked();
});

useGearListBrowsing(() => isLargeScreen.value);

defineExpose({
    /** Closes the panel, asking first if needed, and then runs `next`. */
    closeThen: (next: () => void) => {
        if (!isOpen.value) next();
        else if (isCreating.value) createPanel.value?.closeThen(next);
        else detailPanel.value?.closeThen(next);
    },
});
</script>
