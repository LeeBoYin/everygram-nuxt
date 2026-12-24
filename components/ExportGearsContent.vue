<template>
    <div v-if="isFetchingGears" class="flex justify-center py-8">
        <UIcon
            name="i-material-symbols-light-progress-activity"
            class="size-7 animate-spin text-color-lighter"
        />
    </div>
    <p v-else-if="!libraryGears.length" class="text-base text-color-light">
        {{ $t('INFO_EXPORT_NO_GEARS') }}
    </p>
    <div v-else class="flex flex-col gap-4">
        <p class="text-base font-semibold text-color">
            {{
                $t('INFO_EXPORT_GEAR_NUM', {
                    num: libraryGears.length,
                    archived: archivedNum,
                })
            }}
        </p>
        <ul
            class="list-disc list-outside pl-5 flex flex-col gap-1.5 text-sm leading-relaxed text-color-light"
        >
            <i18n-t keypath="INFO_EXPORT_IMPORT_BACK" tag="li" scope="global">
                <template #column>
                    <strong class="font-bold">{{ $t('LABEL_GEAR_ID') }}</strong>
                </template>
            </i18n-t>
            <li>{{ $t('INFO_EXPORT_NO_PHOTOS') }}</li>
        </ul>
        <UButton
            color="secondary"
            size="lg"
            block
            icon="i-material-symbols-light-download-rounded"
            :label="$t('ACTION_DOWNLOAD_CSV')"
            :loading="!csv"
            :disabled="!csv"
            @click="onDownload"
        />
    </div>
</template>

<script setup lang="ts">
import Papa from 'papaparse';

const { libraryGears, getExportRows } = useGearCsv();
const userGearsStore = useUserGearsStore();
const { isFetchingGears } = storeToRefs(userGearsStore);
const { errorToast } = useErrorToast();

const archivedNum = computed(
    () => libraryGears.value.filter((gear) => gear.isArchived).length,
);

// Made before the button is pressed: a download which starts later is not
// taken as asked for by the user in every browser.
const csv = ref('');
watch(
    libraryGears,
    async () => {
        try {
            csv.value = Papa.unparse(await getExportRows());
        } catch (error) {
            errorToast('Failed to export gears', error);
        }
    },
    { immediate: true },
);

const onDownload = () => {
    const date = dataUtils.formatDateToString(new Date());
    fileUtils.downloadCsv(`everygram_gear_library_${date}.csv`, csv.value);
};
</script>
