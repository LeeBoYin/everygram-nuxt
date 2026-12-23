<template>
    <TripItemSection
        :title="$t(isWorn ? 'LABEL_WORN_GEARS' : 'LABEL_GEARS')"
        :summary="summary"
    >
        <template #header-actions>
            <ActionButtonsGroup
                v-if="isLargeScreen"
                text
                type="text"
                :actions="addActions"
            />
            <MoreActionsMenuButton
                v-else
                text
                icon="i-material-symbols-light-add-rounded"
                :items="menuItems"
                size="small"
            />
        </template>
        <template #category-body="{ items }">
            <GearDataTable
                :gears="items"
                has-quantity
                editable
                :active-gear-id="isLargeScreen ? gearId : undefined"
                :actions="[
                    'edit',
                    'edit-qty',
                    isWorn ? 'move-to-gears' : 'move-to-worn',
                    'add-to-gears',
                    'remove',
                ]"
                @gear-click="actions.open"
                @gear-edit="actions.edit"
                @gear-edit-quantity="actions.editQuantity($event, section)"
                @gear-add-to-gears="actions.addToGears"
                @gear-remove="actions.remove($event, section)"
                @gear-move-to-worn="actions.move($event, section)"
                @gear-move-to-gears="actions.move($event, section)"
            />
        </template>
        <template #empty-state>
            <HintInfo
                :description="
                    $t(
                        isWorn
                            ? 'INFO_NO_WORN_GEAR_HINT'
                            : 'INFO_NO_BASE_GEAR_HINT',
                    )
                "
            />
        </template>
    </TripItemSection>
</template>

<script setup lang="ts">
import type { TripGearActions } from '~/composables/use-trip-gear-actions';
import type { TripSection } from '~/composables/use-trip-sections';

const props = defineProps<{
    section: TripGearType;
    summary: TripSection<GearWithQuantity>;
    actions: TripGearActions;
}>();

const { isLargeScreen } = useDeviceMeta();
const { gearId } = useGearPanel();
const { t } = useI18n();
const isWorn = computed(() => props.section === 'wornGears');
const addActions = computed(() => [
    {
        icon: 'i-material-symbols-light-add-rounded',
        label: t('ACTION_ADD_FROM_GEARS'),
        onClick: () => props.actions.select(props.section),
    },
    {
        icon: 'i-material-symbols-light-add-rounded',
        label: t(isLargeScreen.value ? 'ACTION_CREATE' : 'ACTION_CREATE_GEAR'),
        onClick: () => props.actions.create(props.section),
    },
]);
const menuItems = computed(() =>
    addActions.value.map(({ icon, label, onClick }) => ({
        icon,
        label,
        command: onClick,
    })),
);
</script>
