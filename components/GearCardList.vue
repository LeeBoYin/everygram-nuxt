<template>
    <div
        class="gear-card-list"
        :style="{ '--min-card-width': minCardWidth || '375px' }"
    >
        <div class="gear-card-list__grid">
            <div v-for="(gear, index) in gears" :key="gear.id">
                <slot name="gear-card" :gear="gear" :index="index"></slot>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup generic="T extends Gear">
defineProps<{
    gears: T[];
    minCardWidth?: string; // Optional prop to set minimum card width
}>();
</script>

<style lang="scss">
// The columns follow the width of the list, not of the screen: a docked panel
// can make the list narrower.
.gear-card-list {
    container-type: inline-size;

    &__grid {
        display: grid;
        gap: 0.75rem;
        @container (min-width: 42rem) {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        @container (min-width: 48rem) {
            grid-template-columns: repeat(
                auto-fill,
                minmax(var(--min-card-width), 1fr)
            );
            gap: 1rem;
        }
    }
}
</style>
