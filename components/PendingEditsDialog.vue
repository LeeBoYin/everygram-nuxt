<template>
    <UModal
        :open="isOpen"
        :title="$t('TITLE_FAILED_EDITS')"
        :description="$t('INFO_FAILED_EDITS_DESC')"
        :ui="{ content: 'sm:max-w-md' }"
        @update:open="(value: boolean) => !value && close()"
    >
        <template #body>
            <ul class="flex flex-col gap-6">
                <li v-for="trip in failedTrips" :key="trip.tripId">
                    <h3 class="font-semibold text-color wrap-anywhere">
                        {{ trip.title }}
                    </h3>
                    <p class="text-sm text-color-light">
                        {{
                            trip.fields.map((field) => labels[field]).join(', ')
                        }}
                    </p>
                    <p
                        v-if="trip.isMissing"
                        class="mt-1 text-sm text-color-light"
                    >
                        {{ $t('INFO_FAILED_EDITS_TRIP_MISSING') }}
                    </p>
                    <div class="flex flex-wrap gap-2 mt-3">
                        <UButton
                            v-if="!trip.isMissing"
                            color="secondary"
                            :label="$t('ACTION_TRY_AGAIN')"
                            :loading="retryingId === trip.tripId"
                            :disabled="!!retryingId"
                            @click="retry(trip.tripId)"
                        />
                        <UButton
                            v-if="trip.texts.length"
                            color="neutral"
                            variant="outline"
                            :label="$t('ACTION_COPY_TEXT')"
                            @click="copy(trip.texts)"
                        />
                        <UButton
                            color="error"
                            variant="ghost"
                            :label="$t('ACTION_DISCARD')"
                            :disabled="!!retryingId"
                            @click="store.discardFailed(trip.tripId)"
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
const { failedTrips } = storeToRefs(store);
const { successToast, offlineToast } = useAppToast();
const { errorToast } = useErrorToast();

const labels = computed<Record<PendingField, string>>(() => ({
    title: t('LABEL_NAME'),
    description: t('LABEL_DESCRIPTION'),
    dates: t('LABEL_TRIP_DATE'),
    gears: t('LABEL_GEARS'),
    consumables: t('LABEL_CONSUMABLES'),
    packing: t('LABEL_PACKING'),
}));

watch(
    () => failedTrips.value.length,
    (length) => {
        if (!length) close();
    },
);

const retryingId = ref<string>();
const retry = async (tripId: string) => {
    if (!navigator.onLine) return offlineToast();
    retryingId.value = tripId;
    try {
        await store.retryFailed(tripId);
    } catch (error) {
        errorToast(t('ERROR_SAVE_GEAR'), error);
    } finally {
        retryingId.value = undefined;
    }
};

const copy = async (texts: string[]) => {
    try {
        await navigator.clipboard.writeText(texts.join('\n\n'));
        successToast(t('FEEDBACK_TEXT_COPIED'));
    } catch (error) {
        console.error('Failed to copy', error);
    }
};
</script>
