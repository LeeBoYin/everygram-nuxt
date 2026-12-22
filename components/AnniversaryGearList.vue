<template>
    <div class="flex flex-col gap-6">
        <!-- anniversary -->
        <div v-if="anniversaryGearList.length > 0" class="flex flex-col gap-4">
            <h2 class="text-base font-bold">
                {{ $t('LABEL_TODAY_ANNIVERSARY_GEARS') }}
            </h2>
            <GearCardList
                :gears="anniversaryGearList"
                :min-card-width="minCardWidth"
            >
                <template #gear-card="{ gear }">
                    <AnniversaryGearCard
                        :gear="gear"
                        type="today"
                        class="cursor-pointer"
                        role="button"
                        @click="emit('gear-clicked', gear)"
                    />
                </template>
            </GearCardList>
        </div>

        <!-- upcoming -->
        <div
            v-if="upcomingAnniversaryGears.length > 0"
            class="flex flex-col gap-4"
        >
            <h2 class="text-base font-bold">
                {{ $t('LABEL_UPCOMING_ANNIVERSARY_GEARS') }}
            </h2>
            <GearCardList
                :gears="upcomingAnniversaryGears"
                :min-card-width="minCardWidth"
            >
                <template #gear-card="{ gear }">
                    <AnniversaryGearCard
                        :gear="gear"
                        type="upcoming"
                        class="cursor-pointer"
                        role="button"
                        @click="emit('gear-clicked', gear)"
                    />
                </template>
            </GearCardList>
        </div>
    </div>
</template>

<script lang="ts" setup>
defineProps<{
    anniversaryGearList: GearWithAnniversary[];
    upcomingAnniversaryGears: GearWithAnniversary[];
}>();
const emit = defineEmits<{
    'gear-clicked': [gear: Gear];
}>();
const minCardWidth = '300px';
</script>
