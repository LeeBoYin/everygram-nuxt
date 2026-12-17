<template>
    <div>
        <div v-if="isLargeScreen">
            <UDropdownMenu
                :items="dropdownItems"
                :content="{ align: props.align || 'end' }"
            >
                <UButton
                    type="button"
                    :variant="text ? 'ghost' : outlined ? 'outline' : 'solid'"
                    :color="buttonColor"
                    :size="buttonSize"
                    :icon="triggerIconName"
                    square
                    aria-haspopup="true"
                >
                    <i
                        v-if="!triggerIconName"
                        :class="`pi ${icon || 'pi-ellipsis-v'}`"
                    />
                </UButton>
                <template #item-leading="{ item }">
                    <UIcon
                        v-if="item.icon"
                        :name="item.icon"
                        class="shrink-0 size-5 text-color-lighter group-data-highlighted:text-color-light transition-colors"
                    />
                    <i
                        v-else-if="item.piIcon"
                        :class="item.piIcon"
                        class="shrink-0 size-4 flex items-center justify-center text-color-lighter"
                    />
                </template>
            </UDropdownMenu>
        </div>
        <div v-else>
            <UButton
                type="button"
                :variant="text ? 'ghost' : outlined ? 'outline' : 'solid'"
                :color="buttonColor"
                :size="buttonSize"
                :icon="triggerIconName"
                square
                aria-haspopup="true"
                @click="isOpenBottomMenu = true"
            >
                <i
                    v-if="!triggerIconName"
                    :class="`pi ${icon || 'pi-ellipsis-v'}`"
                />
            </UButton>
            <BottomSheetMenu
                :menuItems="items"
                :isOpen="isOpenBottomMenu"
                @close="isOpenBottomMenu = false"
            />
        </div>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    items: AppMenuItem[];
    icon?: string;
    align?: 'start' | 'end';
    text?: boolean;
    outlined?: boolean;
    raised?: boolean;
    severity?: string;
    size?: 'small' | 'large';
}>();

const { isLargeScreen } = useDeviceMeta();

const buttonColor = computed(() => {
    if (props.severity === 'secondary') return 'secondary';
    if (props.severity === 'danger') return 'error';
    if (props.severity === 'contrast') return 'neutral';
    return 'neutral';
});

const buttonSize = computed(() =>
    props.size === 'large' ? 'lg' : props.size === 'small' ? 'sm' : 'md',
);

const triggerIconName = computed(() => {
    if (!props.icon) return 'i-material-symbols-light-more-vert';
    if (props.icon.startsWith('i-')) return props.icon;
    return undefined;
});

const dropdownItems = computed(() =>
    props.items.map((item) => ({
        label: item.label,
        icon: item.icon?.startsWith('i-') ? item.icon : undefined,
        piIcon:
            item.icon && !item.icon.startsWith('i-') ? item.icon : undefined,
        onSelect: () => item.command?.(),
    })),
);

// mobile menu
const isOpenBottomMenu = ref(false);
</script>
