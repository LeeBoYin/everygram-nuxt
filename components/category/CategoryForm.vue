<!--
    Name, color and icon of a category. The parent saves them. Categories of
    consumables have no color to pick.
-->
<template>
    <div class="flex flex-col gap-4">
        <div data-field="name">
            <div
                class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3"
            >
                <CategoryAvatar
                    :icon="draft.icon"
                    :background-color="getColor(draft.color)"
                    size="medium"
                />
                <UInput
                    id="category-name"
                    v-model="draft.name"
                    :maxlength="CATEGORY_NAME_MAX_LENGTH"
                    :aria-label="$t('LABEL_CATEGORY_NAME')"
                    :placeholder="$t('LABEL_CATEGORY_NAME')"
                    :color="nameError ? 'error' : undefined"
                    :highlight="!!nameError"
                    :aria-invalid="!!nameError"
                    autocomplete="off"
                    enterkeyhint="done"
                    class="w-full"
                    @update:model-value="$emit('input-name')"
                    @blur="$emit('blur-name')"
                    @keydown.enter="onEnter"
                />
                <small
                    v-if="nameError"
                    role="alert"
                    class="col-start-2 mt-1 text-danger"
                >
                    {{ nameError }}
                </small>
            </div>
        </div>

        <div v-if="hasColor">
            <div class="text-sm text-color-light">
                {{ $t('LABEL_CATEGORY_COLOR') }}
            </div>
            <div class="mt-1.5 grid grid-cols-7 gap-1">
                <button
                    v-for="(swatch, index) in swatches"
                    :key="swatch.color"
                    type="button"
                    :style="{ backgroundColor: swatch.color }"
                    :class="[
                        'aspect-square rounded-full grid place-items-center text-white border-3 border-surface-overlay bg-clip-padding outline-none focus-visible:ring-2 focus-visible:ring-secondary',
                        swatch.isSelected
                            ? 'ring-2 ring-surface-900 dark:ring-surface-0'
                            : '',
                        swatch.isDisabled
                            ? 'opacity-30 cursor-not-allowed'
                            : 'cursor-pointer',
                    ]"
                    :aria-pressed="swatch.isSelected"
                    :aria-label="
                        [
                            $t('LABEL_CATEGORY_COLOR_NUM', { num: index + 1 }),
                            swatch.hint,
                        ]
                            .filter(Boolean)
                            .join(', ')
                    "
                    :title="swatch.hint"
                    :disabled="swatch.isDisabled"
                    @click="$emit('pick-color', swatch.color)"
                >
                    <UIcon
                        v-if="swatch.isSelected"
                        name="i-material-symbols-light-check-rounded"
                        class="size-5"
                    />
                    <UIcon
                        v-else-if="swatch.icon"
                        :name="getCategoryIconName(swatch.icon)"
                        class="size-5"
                    />
                </button>
            </div>
            <small
                v-if="colorError"
                role="alert"
                class="block mt-1.5 text-danger"
            >
                {{ colorError }}
            </small>
            <p v-else-if="!isNew" class="mt-1.5 text-sm text-color-light">
                {{
                    swapPartner
                        ? $t('INFO_CATEGORY_COLOR_WILL_SWAP', {
                              name: getLabel(swapPartner),
                          })
                        : $t('INFO_CATEGORY_COLOR_SWAP')
                }}
            </p>
        </div>

        <div class="min-h-0">
            <div class="text-sm text-color-light">
                {{ $t('LABEL_CATEGORY_ICON') }}
            </div>
            <div
                :class="[
                    'mt-1.5 grid grid-cols-7 gap-0.5',
                    // enough to see that there are more
                    { 'max-h-44 overflow-y-auto overscroll-contain': compact },
                ]"
            >
                <button
                    v-for="(icon, index) in icons"
                    :key="icon"
                    type="button"
                    :class="[
                        'aspect-square rounded-lg grid place-items-center cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary',
                        icon === draft.icon
                            ? 'text-white'
                            : 'text-color-light hover:bg-surface-hover',
                    ]"
                    :style="
                        icon === draft.icon
                            ? { backgroundColor: getColor(draft.color) }
                            : undefined
                    "
                    :aria-pressed="icon === draft.icon"
                    :aria-label="
                        $t('LABEL_CATEGORY_ICON_NUM', { num: index + 1 })
                    "
                    @click="$emit('pick-icon', icon)"
                >
                    <UIcon :name="getCategoryIconName(icon)" class="size-6" />
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import {
    GEAR_CATEGORY_COLORS,
    CATEGORY_NAME_MAX_LENGTH,
} from '~/utils/constants/gear-categories';

const props = defineProps<{
    kind: CategoryKind;
    draft: { name: string; icon: string; color: string };
    /** The edited category, none for a new one */
    categoryId?: string;
    nameError?: string;
    colorError?: string;
    /** The icons scroll in place, for a small panel */
    compact?: boolean;
}>();
const emit = defineEmits<{
    'input-name': [];
    'blur-name': [];
    'pick-color': [color: string];
    'pick-icon': [icon: string];
    enter: [];
}>();

const { t } = useI18n();
const { store, hasColor, icons, getColor } = useCategoryKind(props.kind);
const categories = computed<CategoryConfig[]>(() => store.categories);
const { getLabel } = store;

const isNew = computed(() => !props.categoryId);
const own = computed(() =>
    categories.value.find(({ id }) => id === props.categoryId),
);
const others = computed(() =>
    categories.value.filter(({ id }) => id !== props.categoryId),
);
/** Has the picked color until the change is saved */
const swapPartner = computed(() =>
    isNew.value
        ? undefined
        : others.value.find(({ color }) => color === props.draft.color),
);

const swatches = computed(() =>
    GEAR_CATEGORY_COLORS.map((color) => {
        const isSelected = color === props.draft.color;
        const owner = isSelected
            ? undefined
            : swapPartner.value && color === own.value?.color
              ? swapPartner.value // gets this one in return
              : others.value.find((category) => category.color === color);
        return {
            color,
            isSelected,
            icon: owner?.icon,
            isDisabled: isNew.value && !!owner,
            hint:
                owner &&
                t(
                    isNew.value
                        ? 'INFO_CATEGORY_COLOR_USED_BY'
                        : 'INFO_CATEGORY_COLOR_SWAP_WITH',
                    { name: getLabel(owner) },
                ),
        };
    }),
);

// Enter also confirms what is typed with an input method
const onEnter = (event: KeyboardEvent) => {
    if (event.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    emit('enter');
};
</script>
