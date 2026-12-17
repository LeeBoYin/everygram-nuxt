<template>
    <div>
        <div v-if="isLargeScreen">
            <UDropdownMenu :items="dropdownItems">
                <UButton
                    type="button"
                    :variant="text ? 'ghost' : outlined ? 'outline' : 'solid'"
                    :color="
                        severity === 'secondary'
                            ? 'secondary'
                            : severity === 'danger'
                              ? 'error'
                              : severity === 'contrast'
                                ? 'neutral'
                                : 'primary'
                    "
                    :size="
                        size === 'large' ? 'lg' : size === 'small' ? 'sm' : 'md'
                    "
                    square
                    class="rounded-full"
                    aria-haspopup="true"
                >
                    <i :class="`pi ${icon || 'pi-ellipsis-v'}`" />
                </UButton>
                <template #item-leading="{ item }">
                    <i
                        v-if="item.piIcon"
                        :class="item.piIcon"
                        class="shrink-0 size-4 flex items-center justify-center"
                    />
                </template>
            </UDropdownMenu>
        </div>
        <div v-else>
            <UButton
                type="button"
                :variant="text ? 'ghost' : outlined ? 'outline' : 'solid'"
                :color="
                    severity === 'secondary'
                        ? 'secondary'
                        : severity === 'danger'
                          ? 'error'
                          : severity === 'contrast'
                            ? 'neutral'
                            : 'primary'
                "
                :size="size === 'large' ? 'lg' : size === 'small' ? 'sm' : 'md'"
                square
                class="rounded-full"
                aria-haspopup="true"
                @click="isOpenBottomMenu = true"
            >
                <i :class="`pi ${icon || 'pi-ellipsis-v'}`" />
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
    text?: boolean;
    outlined?: boolean;
    raised?: boolean;
    severity?: string;
    size?: 'small' | 'large';
}>();

const { isLargeScreen } = useDeviceMeta();

const dropdownItems = computed(() =>
    props.items.map((item) => ({
        label: item.label,
        piIcon: item.icon,
        onSelect: () => item.command?.(),
    })),
);

// mobile menu
const isOpenBottomMenu = ref(false);
</script>
