<template>
    <UModal
        :open="isOpen"
        :title="$t('TITLE_FAILED_EDITS')"
        :description="$t('INFO_FAILED_EDITS_DESC')"
        :ui="{ content: 'sm:max-w-md' }"
        :dismissible="!retryingKey"
        @update:open="(value: boolean) => !value && !retryingKey && close()"
    >
        <template #body>
            <ul class="flex flex-col gap-6">
                <li v-for="item in failedItems" :key="getKey(item)">
                    <h3 class="font-semibold text-color wrap-anywhere">
                        {{ item.title }}
                    </h3>
                    <p class="text-sm text-color-light">
                        {{
                            item.fields.map((field) => labels[field]).join(', ')
                        }}
                    </p>
                    <p
                        v-if="item.isMissing"
                        class="mt-1 text-sm text-color-light"
                    >
                        {{
                            $t(
                                item.type === 'gear'
                                    ? 'INFO_FAILED_EDITS_GEAR_MISSING'
                                    : 'INFO_FAILED_EDITS_TRIP_MISSING',
                            )
                        }}
                    </p>
                    <div class="flex flex-wrap gap-2 mt-3">
                        <UButton
                            v-if="!item.isMissing"
                            color="secondary"
                            :label="$t('ACTION_TRY_AGAIN')"
                            :loading="retryingKey === getKey(item)"
                            :disabled="!!retryingKey"
                            @click="retry(item)"
                        />
                        <UButton
                            v-if="item.texts.length"
                            color="neutral"
                            variant="outline"
                            :label="$t('ACTION_COPY_TEXT')"
                            @click="copy(item.texts)"
                        />
                        <UButton
                            color="error"
                            variant="ghost"
                            :label="$t('ACTION_DISCARD')"
                            :disabled="!!retryingKey"
                            @click="store.discardFailed(item)"
                        />
                    </div>
                </li>
            </ul>
        </template>
    </UModal>
</template>

<script setup lang="ts">
import type { PendingField } from '~/utils/pending-edits';

const { t } = useI18n();
const { isOpen, close } = usePendingEditsDialog();
const store = usePendingEditsStore();
const { failedItems } = storeToRefs(store);
const { offlineToast } = useAppToast();
const { showStatus } = useStatusChip();
const { errorToast } = useErrorToast();

const labels = computed<Record<PendingField, string>>(() => ({
    name: t('LABEL_NAME'),
    description: t('LABEL_DESCRIPTION'),
    dates: t('LABEL_TRIP_DATE'),
    gears: t('LABEL_GEARS'),
    consumables: t('LABEL_CONSUMABLES'),
    packing: t('LABEL_PACKING'),
    weight: t('LABEL_WEIGHT'),
    category: t('LABEL_CATEGORY'),
    brand: t('LABEL_BRAND'),
    photo: t('LABEL_PHOTO'),
    price: t('LABEL_PRICE'),
    acquiredDate: t('LABEL_ACQUIRED_DATE'),
    purchasedFrom: t('LABEL_PURCHASED_FROM'),
    productUrl: t('LABEL_PRODUCT_URL'),
    privateNote: t('LABEL_PRIVATE_NOTE'),
    archived: t('INFO_GEAR_ARCHIVED'),
    library: t('LABEL_ADD_TO_GEARS'),
}));

watch(
    () => failedItems.value.length,
    (length) => {
        if (!length) close();
    },
);

type FailedItem = (typeof failedItems.value)[number];
const getKey = ({ type, docId }: FailedItem) => `${type}/${docId}`;

const retryingKey = ref<string>();
const retry = async (item: FailedItem) => {
    if (!navigator.onLine) return offlineToast();
    retryingKey.value = getKey(item);
    try {
        await store.retryFailed(item);
    } catch (error) {
        errorToast(t('ERROR_SAVE_GEAR'), error);
    } finally {
        retryingKey.value = undefined;
    }
};

const copy = async (texts: string[]) => {
    try {
        await navigator.clipboard.writeText(texts.join('\n\n'));
        showStatus(t('FEEDBACK_TEXT_COPIED'));
    } catch (error) {
        console.error('Failed to copy', error);
    }
};
</script>
