<template>
    <div>
        <div v-if="isLargeScreen">
            <UDropdownMenu
                :items="dropdownItems"
                :content="{ align: props.align || 'end', onCloseAutoFocus }"
                :modal="false"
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
                            'shrink-0 size-6 transition-colors',
                            item.color === 'error'
                                ? 'text-danger opacity-80'
                                : 'text-color-lighter group-data-highlighted:text-color-light',
                        ]"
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
                :aria-expanded="isOpenBottomMenu"
                @click="openBottomMenu"
            />
            <BottomSheetMenu
                v-if="hasOpenedBottomMenu"
                :menuItems="items"
                :isOpen="isOpenBottomMenu"
                @close="isOpenBottomMenu = false"
            />
        </div>
    </div>
</template>

<script setup lang="ts">
import { groupMenuItems } from '~/utils/group-menu-items';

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
    /** Without separators */
    isFlat?: boolean;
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

const triggerIconName = computed(() => props.icon || 'i-eg-ellipsis');

const dropdownItems = computed(() => {
    const groups = groupMenuItems(props.items).map(({ items }) =>
        items.map((item) => ({
            label: item.label,
            icon: item.icon,
            color: item.color,
            onSelect: () => item.command?.(),
        })),
    );
    return groups.length > 1 && !props.isFlat ? groups : groups.flat();
});

// an action may have moved the focus on to a field, which would close again
const onCloseAutoFocus = (event: Event) => {
    if (document.activeElement?.matches('input, textarea')) {
        event.preventDefault();
    }
};

const hasOpenedBottomMenu = ref(false);
const isOpenBottomMenu = ref(false);

const openBottomMenu = async () => {
    if (!hasOpenedBottomMenu.value) {
        hasOpenedBottomMenu.value = true;
        // Mount the drawer closed so its first open follows the usual transition.
        await nextTick();
    }
    isOpenBottomMenu.value = true;
};
</script>
