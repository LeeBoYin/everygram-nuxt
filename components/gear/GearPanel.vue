<!--
    Creates, shows and edits gears on top of the current page. Open it with
    `useGearPanel`.
-->
<template>
    <GearCreatePanel :trip-id="tripId" />
    <GearDetailPanel
        ref="detailPanel"
        :trip-id="tripId"
        :docked="docked"
        @edit-quantity="
            (gear, section) => $emit('edit-quantity', gear, section)
        "
        @remove="(gear, section) => $emit('remove', gear, section)"
    />
</template>

<script setup lang="ts">
defineProps<{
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

const { gearId } = useGearPanel();
const detailPanel = useTemplateRef('detailPanel');

const { isLargeScreen } = useDeviceMeta();
useGearListBrowsing(() => isLargeScreen.value);

defineExpose({
    /** Closes a shown gear, asking first if needed, and then runs `next`. */
    closeThen: (next: () => void) => {
        if (gearId.value) detailPanel.value?.closeThen(next);
        else next();
    },
});
</script>
