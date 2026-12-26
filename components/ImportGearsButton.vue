<template>
    <UDropdownMenu v-if="isLargeScreen" :items="dropdownItems" :modal="false">
        <UButton
            type="button"
            color="neutral"
            variant="outline"
            size="lg"
            icon="i-material-symbols-light-upload-file-outline-rounded"
            :square="type !== 'text'"
            :label="type === 'text' ? $t('ACTION_IMPORT_GEARS') : undefined"
            aria-haspopup="true"
        />
    </UDropdownMenu>
    <template v-else>
        <UButton
            type="button"
            color="neutral"
            :variant="variant"
            :size="size"
            icon="i-material-symbols-light-upload-file-outline-rounded"
            :square="type !== 'text'"
            :label="type === 'text' ? $t('ACTION_IMPORT_GEARS') : undefined"
            :aria-label="$t('ACTION_IMPORT_GEARS')"
            aria-haspopup="true"
            @click="isOpenBottomMenu = true"
        />
        <BottomSheetMenu
            :menuItems="menuItems"
            :isOpen="isOpenBottomMenu"
            @close="isOpenBottomMenu = false"
        />
    </template>
</template>

<script lang="ts" setup>
withDefaults(
    defineProps<{
        type: 'text' | 'icon';
        variant?: 'outline' | 'ghost' | 'soft';
        size?: 'sm' | 'md' | 'lg';
    }>(),
    {
        variant: 'outline',
        size: 'lg',
    },
);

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
                router.push('/import-gears-from-csv');
            },
        },
    ];
});

const dropdownItems = computed(() =>
    menuItems.value.map((item) => ({
        label: item.label,
        icon: item.icon,
        onSelect: () => item.command?.(),
    })),
);

// mobile menu
const isOpenBottomMenu = ref(false);
</script>
