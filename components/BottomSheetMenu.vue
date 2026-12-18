<template>
    <BottomSheet :isOpen="isOpen" @close="$emit('close')">
        <slot name="header" />
        <div class="flex flex-col gap-0.5">
            <button
                v-for="(item, idx) in normalItems"
                :key="`normal-${idx}`"
                type="button"
                class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors cursor-pointer"
                @click="onItemClick(item)"
            >
                <UIcon
                    v-if="item.icon && item.icon.startsWith('i-')"
                    :name="item.icon"
                    class="size-5 text-color-lighter shrink-0"
                />
                <i
                    v-else-if="item.icon"
                    :class="item.icon"
                    class="shrink-0 text-color-lighter"
                />
                <span>{{ item.label }}</span>
            </button>
            <div
                v-if="normalItems.length && separatedItems.length"
                class="my-1 h-px bg-surface-border"
            />
            <button
                v-for="(item, idx) in separatedItems"
                :key="`separated-${idx}`"
                type="button"
                class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-color hover:bg-eg-brown-200/55 active:bg-eg-brown-200/80 dark:hover:bg-surface-hover dark:active:bg-surface-subtle transition-colors cursor-pointer"
                @click="onItemClick(item)"
            >
                <UIcon
                    v-if="item.icon && item.icon.startsWith('i-')"
                    :name="item.icon"
                    class="size-5 text-color-lighter shrink-0"
                />
                <i
                    v-else-if="item.icon"
                    :class="item.icon"
                    class="shrink-0 text-color-lighter"
                />
                <span>{{ item.label }}</span>
            </button>
            <div
                v-if="
                    (normalItems.length || separatedItems.length) &&
                    dangerItems.length
                "
                class="my-1 h-px bg-surface-border"
            />
            <button
                v-for="(item, idx) in dangerItems"
                :key="`danger-${idx}`"
                type="button"
                class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left text-base text-danger hover:bg-[#fdf4f3] active:bg-[#fae8e6] dark:hover:bg-[#e5928c]/15 dark:active:bg-[#e5928c]/22 transition-colors cursor-pointer"
                @click="onItemClick(item)"
            >
                <UIcon
                    v-if="item.icon && item.icon.startsWith('i-')"
                    :name="item.icon"
                    class="size-5 opacity-80 shrink-0"
                />
                <i v-else-if="item.icon" :class="item.icon" class="shrink-0" />
                <span>{{ item.label }}</span>
            </button>
        </div>
    </BottomSheet>
</template>

<script setup lang="ts">
const props = defineProps<{
    menuItems: AppMenuItem[];
    isOpen: boolean;
}>();

const emit = defineEmits<{
    close: [];
}>();

const normalItems = computed(() =>
    props.menuItems.filter((item) => item.color !== 'error' && !item.separated),
);
const separatedItems = computed(() =>
    props.menuItems.filter((item) => item.color !== 'error' && item.separated),
);
const dangerItems = computed(() =>
    props.menuItems.filter((item) => item.color === 'error'),
);

const onItemClick = (item: AppMenuItem) => {
    item.command?.();
    emit('close');
};
</script>
