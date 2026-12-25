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
            @click="onDownload"
        />
    </div>
</template>

<script setup lang="ts">
import Papa from 'papaparse';

const { libraryGears, getExportRows, loadAllLocales } = useGearCsv();
const userGearsStore = useUserGearsStore();
const { isFetchingGears } = storeToRefs(userGearsStore);
const { errorToast } = useErrorToast();

const archivedNum = computed(
    () => libraryGears.value.filter((gear) => gear.isArchived).length,
);

// Loaded ahead, so the file is made and downloaded right in the tap: a download
// which starts later is not taken as asked for by the user in every browser.
let isReady = false;
const load = async () => {
    await loadAllLocales();
    isReady = true;
};
// a failure shows when the button is pressed, which tries again
load().catch(() => {});

const onDownload = async () => {
    try {
        if (!isReady) await load();
        const date = dataUtils.formatDateToString(new Date());
        fileUtils.downloadCsv(
            `everygram_gear_library_${date}.csv`,
            Papa.unparse(getExportRows()),
        );
    } catch (error) {
        errorToast('Failed to export gears', error);
    }
};
</script>
