<template>
    <div v-if="!isSelecting" class="max-w-[40rem] mx-auto">
        <h1 class="px-1 pt-1 pb-4 text-2xl font-bold text-color tracking-tight">
            {{ $t('ACTION_IMPORT_GEARS_FROM_CSV') }}
        </h1>
        <div class="flex flex-col gap-4">
            <Panel>
                <ImportCategoriesSuggestion
                    class="mb-4"
                    :description="$t('INFO_IMPORT_CSV_CATEGORIES_DESC')"
                    :step="1"
                />
                <div class="flex flex-col gap-4">
                    <ImportStepBlock
                        :title="$t('INFO_CSV_TEMPLATE_TITLE')"
                        :description="$t('INFO_CSV_TEMPLATE_DESC')"
                        :step="2"
                    >
                        <UButton
                            color="primary"
                            variant="soft"
                            size="lg"
                            class="shrink-0"
                            icon="i-material-symbols-light-download-rounded"
                            :label="$t('ACTION_DOWNLOAD_GEARS_TEMPLATE')"
                            @click="onDownloadTemplate"
                        />
                    </ImportStepBlock>
                    <FileUploadDropZone
                        accept=".csv,.xlsx"
                        @file-selected="onFileSelected"
                    >
                        <div class="flex items-center gap-2.5">
                            <ImportStepNumber :step="3" />
                            <span v-if="file" class="text-base break-all">
                                {{
                                    $t('INFO_CSV_FILE_SELECTED', {
                                        name: file.name,
                                    })
                                }}
                            </span>
                            <!-- nothing can be dragged on phones -->
                            <span v-else class="text-base">
                                <span class="lg:hidden">
                                    {{ $t('INFO_CSV_TAP_TO_UPLOAD') }}
                                </span>
                                <span class="max-lg:hidden">
                                    {{ $t('INFO_CSV_CLICK_OR_DROP') }}
                                </span>
                            </span>
                        </div>
                    </FileUploadDropZone>
                    <p v-if="fileError" role="alert" class="text-sm text-error">
                        {{ fileError }}
                    </p>
                    <!-- form actions -->
                    <div class="flex justify-end">
                        <UButton
                            color="secondary"
                            trailing
                            icon="i-material-symbols-light-arrow-forward-rounded"
                            :label="$t('ACTION_NEXT')"
                            @click="onStart"
                        />
                    </div>
                </div>
            </Panel>
            <ImportNotes :notes="notes" />
        </div>
    </div>
    <div v-else class="grid grid-cols-12 gap-4">
        <div class="col-span-12 lg:col-span-10 lg:col-start-2">
            <ImportGearsWidget
                :is-loading="false"
                :importable-gears="importableGears"
                :empty-title="$t('INFO_NO_GEARS_IN_CSV')"
                @complete="onComplete"
            >
                <template #message>
                    {{
                        $t('INFO_IMPORT_GEARS_FROM_CSV', {
                            num: importableGears.length,
                        })
                    }}
                </template>
                <template #notice>
                    <section
                        v-if="invalidRows.length"
                        class="mb-4 rounded-xl p-4 bg-surface-subtle flex flex-col gap-2"
                    >
                        <h2 class="text-base font-semibold text-color">
                            {{
                                $t('INFO_INVALID_GEAR_DATA', {
                                    num: invalidRows.length,
                                })
                            }}
                        </h2>
                        <ul
                            class="list-disc list-outside pl-4 text-sm leading-relaxed text-color-light break-all"
                        >
                            <li v-for="row in invalidRows" :key="row.index">
                                {{
                                    $t('INFO_INVALID_GEAR_DATA_ROW', {
                                        // the header is line 1
                                        index: row.index + 2,
                                        data: row.data
                                            .filter(Boolean)
                                            .join(', '),
                                        reason: $t(
                                            `INFO_INVALID_GEAR_REASON_${row.reason}`,
                                        ),
                                    })
                                }}
                            </li>
                        </ul>
                    </section>
                </template>
            </ImportGearsWidget>
        </div>
    </div>
</template>

<script lang="ts" setup>
import Papa from 'papaparse';
import {
    CSV_GEAR_COLUMNS,
    parseCsvGearRows,
    type CsvInvalidReason,
} from '~/utils/csv-gears';
import { normalizeProductUrl } from '~/utils/product-url';

definePageMeta({
    middleware: ['auth-guard'],
    layout: 'sub-page',
});

const i18n = useI18n();
const { categoryKeys, getCategoryLabel } = useGearCategoryList();
const userMetaStore = useUserMetaStore();
const { userMeta } = storeToRefs(userMetaStore);

const notes = computed(() =>
    i18n
        .t('INFO_IMPORT_CSV_GEARS_DESC', { max: constants.LIMIT.importLimit })
        .split(';'),
);

// Selecting the gears has its own entry in the history, like the import from
// LighterPack. The gears are only kept here: after a reload it starts over.
const route = useRoute();
const router = useRouter();
const hasStarted = ref(false);
const isSelecting = computed(
    () => hasStarted.value && route.query.step === 'select',
);
const file = ref<File | null>(null);
const fileError = ref('');
const importableGears = ref<Gear[]>([]);
const invalidRows = ref<
    { index: number; data: string[]; reason: CsvInvalidReason }[]
>([]);

onMounted(() => {
    if (route.query.step) router.replace({ query: {} });
    analyticsUtils.log(constants.ANALYTICS_EVENTS.START_IMPORT_GEARS);
});

const onFileSelected = (selected: File) => {
    file.value = selected;
    fileError.value = '';
};

const onDownloadTemplate = () => {
    const headers: Record<(typeof CSV_GEAR_COLUMNS)[number], string> = {
        name: i18n.t('LABEL_NAME'),
        weight: `${i18n.t('LABEL_WEIGHT')} (g)`,
        category: i18n.t('LABEL_CATEGORY'),
        description: i18n.t('LABEL_DESCRIPTION'),
        currency: i18n.t('LABEL_CURRENCY'),
        price: i18n.t('LABEL_PRICE'),
        acquiredDate: i18n.t('LABEL_ACQUIRED_DATE'),
        brand: i18n.t('LABEL_BRAND'),
        purchasedFrom: i18n.t('LABEL_PURCHASED_FROM'),
        productUrl: i18n.t('LABEL_PRODUCT_URL'),
        privateNote: i18n.t('LABEL_PRIVATE_NOTE'),
    };
    const currency =
        userMeta.value?.currency || constants.DEFAULT_CURRENCY_CODE;
    // one row for every category, so all of their names can be copied
    const examples = categoryKeys.value.map((id, i) => {
        const category = getCategoryLabel(id);
        return [
            i18n.t('INFO_CSV_EXAMPLE_NAME', { category }),
            '',
            category,
            // only the first row shows how to fill the other columns
            ...(i
                ? ['', '', '', '', '', '', '', '']
                : [
                      i18n.t('INFO_CSV_EXAMPLE_DESCRIPTION'),
                      currency,
                      100,
                      '2026-01-15',
                      'Acme',
                      i18n.t('INFO_CSV_EXAMPLE_PURCHASED_FROM'),
                      'https://example.com',
                      i18n.t('INFO_CSV_EXAMPLE_NOTE'),
                  ]),
        ];
    });
    if (examples[0]) examples[0][1] = '800';
    const csv = Papa.unparse({
        fields: CSV_GEAR_COLUMNS.map((column) => headers[column]),
        data: examples,
    });
    // the mark at the start makes Excel read the file as UTF-8
    const url = URL.createObjectURL(
        new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'everygram_gears.csv';
    link.click();
    URL.revokeObjectURL(url);
    analyticsUtils.log(
        constants.ANALYTICS_EVENTS.DOWNLOAD_IMPORT_GEARS_TEMPLATE,
    );
};

const onStart = async () => {
    if (!file.value) {
        fileError.value = i18n.t('ERROR_CSV_FILE_REQUIRED');
        return;
    }
    // a dropped file is not limited to what the picker accepts
    const extension = file.value.name.split('.').pop()?.toLowerCase();
    if (extension !== 'csv' && extension !== 'xlsx') {
        fileError.value = i18n.t('ERROR_FAILED_TO_READ_CSV');
        return;
    }
    let rows: string[][];
    try {
        rows = await (extension === 'xlsx'
            ? fileUtils.parseXlsxFile(file.value)
            : fileUtils.parseCsvFile(file.value));
    } catch {
        fileError.value = i18n.t('ERROR_FAILED_TO_READ_CSV');
        return;
    }

    const result = parseCsvGearRows(rows, {
        categories: categoryKeys.value.map((id) => ({
            id,
            label: getCategoryLabel(id),
        })),
        currencyFractions: Object.fromEntries(
            Object.values(constants.CURRENCIES).map(({ code, fraction }) => [
                code,
                fraction,
            ]),
        ),
        limit: {
            rows: constants.LIMIT.importLimit,
            name: constants.LIMIT.maxNameLength,
            minWeight: constants.LIMIT.minWeight,
            maxWeight: constants.LIMIT.maxWeight,
            weightFractionDigits: constants.LIMIT.maxFractionDigits,
            description: constants.LIMIT.maxGearDescriptionLength,
            brand: constants.LIMIT.maxNameLength,
            purchasedFrom: constants.LIMIT.maxPurchasedFromLength,
            productUrl: constants.LIMIT.maxProductUrlLength,
            privateNote: constants.LIMIT.maxGearDescriptionLength,
        },
        isValidDate: dataUtils.validateDateString,
        normalizeProductUrl,
    });
    invalidRows.value = result.invalidRows;
    importableGears.value = result.gears.map((gear) => ({
        ...dataUtils.convertedEditingGearToTempGear(
            dataUtils.formatFormStateToEditingGear(gear),
        ),
        source: 'csv',
    }));
    analyticsUtils.log(constants.ANALYTICS_EVENTS.UPLOAD_IMPORT_GEARS_DATA);
    hasStarted.value = true;
    router.push({ query: { step: 'select' } });
};

const onComplete = (num: number) => {
    analyticsUtils.log(constants.ANALYTICS_EVENTS.COMPLETE_IMPORT_GEARS, {
        import_size: toImportSize(num),
    });
    router.push('/gears');
};

useHead({
    title: i18n.t('PAGE_IMPORT_GEARS'),
});
</script>
