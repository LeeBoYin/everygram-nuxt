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
                    :class="buttonClass"
                    square
                    aria-haspopup="true"
                />
                <template #item-leading="{ item }">
                    <UIcon
                        v-if="item.icon"
                        :name="item.icon"
                        :class="[
                            'shrink-0 size-5 transition-colors',
                            item.color === 'error'
                                ? 'text-danger opacity-80'
                                : 'text-color-lighter group-data-highlighted:text-color-light',
                        ]"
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
                :class="buttonClass"
                square
                aria-haspopup="true"
                @click="isOpenBottomMenu = true"
            />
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
    buttonClass?: string;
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
    if (props.icon && props.icon.startsWith('i-')) return props.icon;
    return 'i-material-symbols-light-more-vert';
});

const dropdownItems = computed(() => {
    const mapItem = (item: AppMenuItem) => ({
        label: item.label,
        icon: item.icon?.startsWith('i-') ? item.icon : undefined,
        piIcon:
            item.icon && !item.icon.startsWith('i-') ? item.icon : undefined,
        color: item.color,
        onSelect: () => item.command?.(),
    });
    const normal = props.items
        .filter((i) => i.color !== 'error' && !i.separated)
        .map(mapItem);
    const separated = props.items
        .filter((i) => i.color !== 'error' && i.separated)
        .map(mapItem);
    const danger = props.items.filter((i) => i.color === 'error').map(mapItem);
    const groups = [normal, separated, danger].filter((g) => g.length > 0);
    return groups.length > 1 ? groups : groups[0] || [];
});

// mobile menu
const isOpenBottomMenu = ref(false);
</script>
