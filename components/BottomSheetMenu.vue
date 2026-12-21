<template>
    <BottomSheet :isOpen="isOpen" @close="emit('close')">
        <slot name="header">
            <button
                v-if="showBack"
                type="button"
                class="flex items-center gap-2 px-3 py-2 mb-1 rounded-lg text-sm font-medium text-color-light hover:text-color hover:bg-eg-brown-200/55 dark:hover:bg-surface-hover transition-colors cursor-pointer"
                @click="emit('back')"
            >
                <UIcon
                    name="i-material-symbols-light-arrow-back-rounded"
                    class="size-6 text-color-lighter shrink-0"
                />
                <span>{{ $t('ACTION_BACK') }}</span>
            </button>
        </slot>
        <div class="flex flex-col gap-0.5">
            <template v-for="(group, groupIndex) in groups" :key="group.key">
                <div
                    v-if="groupIndex > 0"
                    class="my-1 h-px bg-surface-border"
                />
                <button
                    v-for="(item, itemIndex) in group.items"
                    :key="itemIndex"
                    type="button"
                    :class="[
                        'flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base transition-colors cursor-pointer',
                        group.key === 'danger'
                            ? 'text-danger hover:bg-[#fdf4f3] active:bg-[#fae8e6] dark:hover:bg-[#e5928c]/15 dark:active:bg-[#e5928c]/22'
                            : 'text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle',
                    ]"
                    @click="onItemClick(item)"
                >
                    <UIcon
                        v-if="item.icon"
                        :name="item.icon"
                        :class="[
                            'size-6 shrink-0',
                            group.key === 'danger'
                                ? 'opacity-80'
                                : 'text-color-lighter',
                        ]"
                    />
                    <span>{{ item.label }}</span>
                </button>
            </template>
        </div>
    </BottomSheet>
</template>

<script setup lang="ts">
import { groupMenuItems } from '~/utils/group-menu-items';

const props = defineProps<{
    menuItems: AppMenuItem[];
    isOpen: boolean;
    showBack?: boolean;
}>();

const emit = defineEmits<{
    close: [];
    back: [];
}>();

const groups = computed(() => groupMenuItems(props.menuItems));

const onItemClick = (item: AppMenuItem) => {
    item.command?.();
    emit('close');
};
</script>
