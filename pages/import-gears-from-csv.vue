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
                :updates="updates"
                :empty-title="
                    isAllExisting
                        ? $t('INFO_ALL_GEARS_IN_LIBRARY', {
                              num: existingCount,
                          })
                        : $t('INFO_NO_GEARS_IN_CSV')
                "
                :empty-description="
                    isAllExisting ? $t('INFO_NOTHING_TO_IMPORT') : undefined
                "
                :empty-image-src="
                    isAllExisting ? '/image/empty-gear.webp' : undefined
                "
                @complete="onComplete"
            >
                <template v-if="isAllExisting" #empty-actions>
                    <UButton
                        to="/gears"
                        color="secondary"
                        size="lg"
                        class="justify-center"
                        :label="$t('ACTION_BACK_TO_GEARS')"
                    />
                </template>
                <template #notice>
                    <p
                        v-if="existingCount && !isAllExisting"
                        class="mb-4 rounded-xl p-4 bg-surface-subtle flex items-center gap-2 text-base font-semibold text-color"
                    >
                        <UIcon
                            name="i-material-symbols-light-info-outline-rounded"
                            class="size-6 shrink-0 text-color-light"
                        />
                        {{
                            $t('INFO_GEARS_ALREADY_IN_LIBRARY', {
                                num: existingCount,
                            })
                        }}
                    </p>
                    <section
                        v-if="unknownCategories.length"
                        class="mb-4 rounded-xl p-4 bg-surface-subtle flex flex-col lg:flex-row lg:items-center gap-2 lg:gap-4"
                    >
                        <div class="flex-1 min-w-0 flex flex-col gap-2">
                            <h2 class="text-base font-semibold text-color">
                                {{ $t('INFO_UNKNOWN_CATEGORIES') }}
                            </h2>
                            <ul
                                class="list-disc list-outside pl-4 text-sm leading-relaxed text-color-light break-all"
                            >
                                <li
                                    v-for="category in unknownCategories"
                                    :key="category.name"
                                >
                                    {{ $t('INFO_UNKNOWN_CATEGORY', category) }}
                                </li>
                            </ul>
                            <p class="text-sm leading-relaxed text-color-light">
                                {{ $t('INFO_UNKNOWN_CATEGORIES_DESC') }}
                            </p>
                        </div>
                        <UButton
                            to="/gear-categories"
                            color="neutral"
                            variant="outline"
                            class="shrink-0 self-end lg:self-center"
                            icon="i-material-symbols-light-folder-managed-outline-rounded"
                            :label="$t('PAGE_GEAR_CATEGORIES')"
                        />
                    </section>
                    <div
                        v-if="unreadColumns.length"
                        class="mb-4 rounded-xl p-4 bg-error/10 flex items-start gap-2 text-sm leading-relaxed text-color"
                    >
                        <UIcon
                            name="i-material-symbols-light-error-outline-rounded"
                            class="size-6 shrink-0 text-danger"
                        />
                        <p class="min-w-0 break-all">
                            {{
                                $t('INFO_UNREAD_COLUMNS', {
                                    columns: unreadColumns.join(', '),
                                })
                            }}
                        </p>
                    </div>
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
                                {{ describeInvalidRow(row) }}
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
    CSV_TEMPLATE_COLUMNS,
    CsvEncodingError,
    type CsvInvalidReason,
} from '~/utils/csv-gears';

definePageMeta({
    middleware: ['auth-guard'],
    layout: 'sub-page',
});

const i18n = useI18n();
const { categoryKeys, getCategoryLabel } = useGearCategoryList();
const { columnLabels, compareFile, toNewGear, toGearUpdate, describeUpdate } =
    useGearCsv();
const userGearsStore = useUserGearsStore();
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
type Comparison = Awaited<ReturnType<typeof compareFile>>;
type Update = {
    gear: Gear;
    changes: ReturnType<typeof describeUpdate>;
    gearData: EditingGear;
};
const updates = ref<Update[]>([]);
const existingCount = ref(0);
const unknownCategories = ref<Comparison['unknownCategories']>([]);
const unreadColumns = ref<string[]>([]);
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
        fields: CSV_TEMPLATE_COLUMNS.map(
            (column) => columnLabels.value[column],
        ),
        data: examples,
    });
    fileUtils.downloadCsv('everygram_gears.csv', csv);
    analyticsUtils.log(
        constants.ANALYTICS_EVENTS.DOWNLOAD_IMPORT_GEARS_TEMPLATE,
    );
};

const describeInvalidRow = ({
    index,
    data,
    reason,
}: (typeof invalidRows.value)[number]) => {
    const values = {
        // `index` is two less than the line in the file
        index: index + 2,
        reason: i18n.t(`INFO_INVALID_GEAR_REASON_${reason}`),
    };
    // without a name, the rest of the row says little about which one it is
    return reason === 'NAME_REQUIRED'
        ? i18n.t('INFO_INVALID_GEAR_ROW', values)
        : i18n.t('INFO_INVALID_GEAR_DATA_ROW', {
              ...values,
              data: data.filter(Boolean).join(', '),
          });
};

/** The file only has what is in the library already */
const isAllExisting = computed(
    () =>
        existingCount.value > 0 &&
        !importableGears.value.length &&
        !updates.value.length,
);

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
    let result: Comparison;
    try {
        result = await compareFile(file.value);
    } catch (error) {
        fileError.value = i18n.t(
            error instanceof CsvEncodingError
                ? 'ERROR_CSV_ENCODING'
                : 'ERROR_FAILED_TO_READ_CSV',
        );
        return;
    }
    invalidRows.value = result.invalidRows;
    existingCount.value = result.existingCount;
    unknownCategories.value = result.unknownCategories;
    unreadColumns.value = result.unreadColumns;
    importableGears.value = result.creates.map((gear) =>
        dataUtils.convertedEditingGearToTempGear(toNewGear(gear)),
    );
    updates.value = result.updates.map((update) => {
        const { gearData } = toGearUpdate(update);
        const before = userGearsStore.getGearById(update.id)!;
        return {
            gear: {
                ...before,
                name: update.after.name,
                category: update.after.category as GearCategory,
            },
            changes: describeUpdate(update),
            gearData,
        };
    });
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
