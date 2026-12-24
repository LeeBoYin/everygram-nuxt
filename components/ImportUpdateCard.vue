<!-- A gear of the library which a file would change: what is different -->
<template>
    <div
        role="checkbox"
        tabindex="0"
        :aria-checked="selected"
        :aria-label="gear.name"
        class="group/select relative h-full rounded-xl border border-surface-border bg-surface-card p-2 lg:p-4 flex flex-col gap-2.5 cursor-pointer select-none scroll-my-24 outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-300"
        :style="selected ? getSelectedStyle(gear.category) : undefined"
        @click="$emit('toggle')"
        @keydown.space.prevent="$emit('toggle')"
        @keydown.enter.prevent="$emit('toggle')"
    >
        <!-- keeps the name clear of the check mark -->
        <div class="flex items-center gap-2 min-w-0 pr-7">
            <GearCategoryAvatar :category="gear.category" size="medium" />
            <span class="min-w-0 break-words font-semibold text-color">
                {{ gear.name }}
            </span>
        </div>
        <ul class="flex flex-col gap-1 text-sm leading-relaxed">
            <li
                v-for="change in changes"
                :key="change.label"
                class="break-words"
            >
                <span class="text-color-light">{{ change.label }}</span>
                {{ ' ' }}
                <span class="text-color-lighter whitespace-pre-line">
                    {{ change.from || $t('LABEL_EMPTY_VALUE') }}
                </span>
                <span aria-hidden="true" class="text-color-lighter"> → </span>
                <span class="font-medium text-color whitespace-pre-line">
                    {{ change.to || $t('LABEL_EMPTY_VALUE') }}
                </span>
            </li>
        </ul>
        <span aria-hidden="true" class="absolute top-0 right-0 p-2 lg:p-3">
            <span
                :class="[
                    'flex items-center justify-center size-5 rounded-full transition duration-200',
                    selected
                        ? 'text-white'
                        : 'bg-surface-border text-color-light opacity-0 group-hover/select:opacity-100 group-focus-visible/select:opacity-100',
                ]"
                :style="
                    selected
                        ? {
                              backgroundColor: getCategoryStyle(gear.category)
                                  .color,
                          }
                        : undefined
                "
            >
                <UIcon
                    name="i-material-symbols-light-check-rounded"
                    class="size-4"
                />
            </span>
        </span>
    </div>
</template>

<script lang="ts" setup>
defineProps<{
    gear: Gear;
    changes: { label: string; from: string; to: string }[];
    selected: boolean;
}>();
defineEmits<{
    toggle: [];
}>();

const { getCategoryStyle, getSelectedStyle } = useGearCategoryList();
</script>
