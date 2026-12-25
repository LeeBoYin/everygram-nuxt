<!-- A field of a gear as text, in the same place as its `GearFormField` -->
<template>
    <FormField :label="$t(GEAR_FIELD_LABELS[field])" is-inline>
        <div
            :data-value="field"
            :class="[
                'lg:min-h-10 lg:px-3.5 lg:py-2 text-base leading-6 wrap-anywhere whitespace-pre-line',
                hasValue ? 'text-color' : 'text-color-lighter',
                editable &&
                    'rounded-lg cursor-pointer transition-colors outline-none hover:bg-eg-brown-200/45 dark:hover:bg-surface-hover focus-visible:ring-3 focus-visible:ring-primary/12 focus-visible:bg-eg-brown-200/45 dark:focus-visible:bg-surface-hover',
            ]"
            :tabindex="editable ? 0 : undefined"
            :role="editable && !link ? 'button' : undefined"
            @click="onClick"
            @keydown.enter.self.prevent="editable && $emit('edit')"
            @keydown.space.self.prevent="editable && $emit('edit')"
        >
            <CategoryLabel
                v-if="field === 'category'"
                :category="gear.category"
            />
            <a
                v-else-if="field === 'productUrl' && link"
                :href="link.href"
                target="_blank"
                rel="noopener noreferrer"
                @click.stop
                class="inline-flex items-center gap-1 max-w-full text-eg-blue-700 dark:text-[#9eb2c9] hover:underline"
            >
                <span class="truncate">{{ link.text }}</span>
                <UIcon
                    name="i-material-symbols-light-open-in-new-rounded"
                    class="size-4.5 shrink-0"
                />
            </a>
            <!-- like `ArchivedGearTag` in the list -->
            <span
                v-else-if="field === 'archiveReason' && text"
                class="inline-block rounded-md px-1.5 py-0.5 text-sm leading-5 bg-surface-subtle text-color-light"
                >{{ text }}</span
            >
            <!-- The age is on its own line on a phone. On desktop only if there
                 is no room, and then its dot is outside of the left edge. -->
            <div
                v-else-if="field === 'acquiredDate' && text"
                class="overflow-hidden"
            >
                <div class="lg:flex lg:flex-wrap lg:-ml-[1em]">
                    <div class="lg:pl-[1em]">{{ text }}</div>
                    <div
                        v-if="age"
                        class="lg:relative lg:pl-[1em] text-color-lighter"
                    >
                        <span class="hidden lg:inline absolute left-0">・</span
                        >{{ age }}
                    </div>
                </div>
            </div>
            <template v-else>{{ text || $t('INFO_NOT_FILLED_IN') }}</template>
        </div>
    </FormField>
</template>

<script setup lang="ts">
import {
    GEAR_FIELD_LABELS,
    type GearFormField,
    type ShownGear,
} from '~/composables/use-gear-form';

const props = defineProps<{
    field: Exclude<GearFormField, 'photo'>;
    gear: ShownGear;
    /** Clicking it edits it */
    editable?: boolean;
}>();

const emit = defineEmits<{ edit: [] }>();
const onClick = () => {
    // not when selecting the text to copy it
    if (props.editable && getSelection()?.type !== 'Range') emit('edit');
};

const {
    formatWeight,
    formatBrand,
    formatPrice,
    formatDateString,
    formatAcquiredDate,
} = useLangUtils();
const { reasonToLabel } = useArchiveReasonOptions();
const age = computed(() => formatAcquiredDate(props.gear.acquiredDate ?? ''));

const link = computed(() => {
    if (props.field !== 'productUrl') return undefined;
    // checked again: only http(s) links may be opened
    const href = normalizeProductUrl(props.gear.productUrl);
    return href && { href, text: shortenProductUrl(href) };
});

const text = computed(() => {
    const { gear, field } = props;
    switch (field) {
        case 'weight':
            return gear.weight ? formatWeight(gear.weight) : '';
        case 'brand':
            return gear.brand ? formatBrand(gear.brand) : '';
        case 'price':
            return gear.currency && gear.price !== undefined
                ? formatPrice(gear.currency, gear.price, { hasCode: true })
                : '';
        case 'quantity':
            return String(gear.quantity ?? '');
        case 'acquiredDate':
            return formatDateString(gear.acquiredDate ?? '', '/');
        case 'archiveReason':
            return gear.archiveReason ? reasonToLabel(gear.archiveReason) : '';
        case 'category':
        case 'productUrl':
            return '';
        default:
            return gear[field] ?? '';
    }
});

const hasValue = computed(() => {
    if (props.field === 'category') return true;
    return props.field === 'productUrl' ? !!link.value : !!text.value;
});
</script>
