<template>
    <UDropdownMenu v-if="isLargeScreen" :items="dropdownItems">
        <PrimeButton
            type="button"
            severity="secondary"
            rounded
            outlined
            :label="type === 'text' ? $t('ACTION_IMPORT_GEARS') : ''"
            icon="pi pi-file-arrow-up"
            aria-haspopup="true"
        />
        <template #item-leading="{ item }">
            <i
                v-if="item.piIcon"
                :class="item.piIcon"
                class="shrink-0 size-4 flex items-center justify-center"
            />
        </template>
    </UDropdownMenu>
    <template v-else>
        <PrimeButton
            type="button"
            severity="secondary"
            rounded
            outlined
            :label="type === 'text' ? $t('ACTION_IMPORT_GEARS') : ''"
            icon="pi pi-file-arrow-up"
            aria-haspopup="true"
            @click="isOpenBottomMenu = true"
        />
        <BottomSheetMenu
            :menuItems="menuItems"
            :isOpen="isOpenBottomMenu"
            @close="isOpenBottomMenu = false"
        />
    </template>
    <ImportGearsDialog
        :is-open="isOpenImportGearsDialog"
        @close="isOpenImportGearsDialog = false"
    />
</template>

<script lang="ts" setup>
defineProps<{
    type: 'text' | 'icon';
}>();

const isOpenImportGearsDialog = ref<boolean>(false);
const { isLargeScreen } = useDeviceMeta();
const i18n = useI18n();
const router = useRouter();

const menuItems = computed<AppMenuItem[]>(() => {
    return [
        {
            label: i18n.t('ACTION_IMPORT_FROM_LIGHTERPACK'),
            command: () => {
                router.push('/import-gears-from-lighterpack');
            },
        },
        {
            label: i18n.t('ACTION_IMPORT_FROM_CSV_FILE'),
            command: () => {
                isOpenImportGearsDialog.value = true;
            },
        },
    ];
});

const dropdownItems = computed(() =>
    menuItems.value.map((item) => ({
        label: item.label,
        piIcon: item.icon,
        onSelect: () => item.command?.(),
    })),
);

// mobile menu
const isOpenBottomMenu = ref(false);
</script>
