<template>
    <div>
        <div v-if="isLargeScreen">
            <UDropdownMenu :items="dropdownItems">
                <PrimeButton
                    type="button"
                    rounded
                    :text="text"
                    :outlined="outlined"
                    :raised="raised"
                    :severity="severity"
                    :size="size"
                    :icon="`pi ${icon || 'pi-ellipsis-v'}`"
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
        </div>
        <div v-else>
            <PrimeButton
                type="button"
                rounded
                :text="text"
                :outlined="outlined"
                :raised="raised"
                :severity="severity"
                :size="size"
                :icon="`pi ${icon || 'pi-ellipsis-v'}`"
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
