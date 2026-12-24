<!-- The same thing of a category was changed here and on another device. -->
<template>
    <UModal
        :open="!!conflicts"
        :title="$t('TITLE_CATEGORY_CONFLICT')"
        :close="false"
        :dismissible="false"
        :ui="{ overlay: 'z-60', content: 'z-60 sm:max-w-md' }"
    >
        <template #body>
            <p class="text-base text-color">{{ question }}</p>
            <dl class="mt-3 flex flex-col gap-2">
                <div
                    v-for="side in sides"
                    :key="side"
                    class="flex items-center justify-between gap-4 px-3 py-2.5 rounded-lg bg-surface-subtle"
                >
                    <dt class="shrink-0 text-color-light">
                        {{
                            $t(
                                side === 'mine'
                                    ? 'LABEL_CATEGORY_MINE'
                                    : 'LABEL_CATEGORY_LATEST',
                            )
                        }}
                    </dt>
                    <dd class="flex items-center gap-2.5 min-w-0">
                        <template
                            v-for="conflict in shown"
                            :key="conflict.field"
                        >
                            <span
                                v-if="conflict.field === 'color'"
                                class="size-6 shrink-0 rounded-full"
                                :style="{ backgroundColor: conflict[side] }"
                            />
                            <UIcon
                                v-else-if="conflict.field === 'icon'"
                                :name="getCategoryIconName(conflict[side])"
                                class="size-6 shrink-0"
                            />
                            <span v-else class="truncate font-medium">
                                {{ conflict[side] || defaultName }}
                            </span>
                        </template>
                    </dd>
                </div>
            </dl>
        </template>
        <template #footer>
            <div class="flex flex-wrap justify-end gap-2.5 w-full">
                <UButton
                    color="neutral"
                    variant="outline"
                    :label="$t('ACTION_USE_LATEST')"
                    @click="$emit('choose', false)"
                />
                <UButton
                    color="secondary"
                    :label="$t('ACTION_USE_MINE')"
                    @click="$emit('choose', true)"
                />
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
const props = defineProps<{
    conflicts?: GearCategoryConflict[];
    /** Shown for a name that was reset */
    defaultName: string;
}>();
defineEmits<{ choose: [isMine: boolean] }>();

const { t } = useI18n();
const sides = ['mine', 'latest'] as const;
const shown = shallowRef<GearCategoryConflict[]>([]);
watch(
    () => props.conflicts,
    (conflicts) => {
        if (conflicts) shown.value = conflicts; // kept while it closes
    },
);
const question = computed(() => {
    const [first, second] = shown.value;
    return t(
        first && !second
            ? `MESSAGE_CATEGORY_CONFLICT_${first.field.toUpperCase()}`
            : 'MESSAGE_CATEGORY_CONFLICT_MULTIPLE',
    );
});
</script>
