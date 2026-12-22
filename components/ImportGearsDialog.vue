<template>
    <UModal
        ref="importGearsDialog"
        :title="$t('ACTION_IMPORT_GEARS')"
        :open="isOpen"
        :ui="{
            content:
                activeStep === 2 ? 'sm:max-w-4xl' : 'sm:max-w-[30rem]',
            body: activeStep === 2 ? 'p-0 lg:p-2' : 'p-2',
        }"
        @update:open="(value: boolean) => !value && emit('close')"
    >
        <template #body>
            <div
                role="progressbar"
                aria-label="進度"
                :aria-valuenow="activeStep + 1"
                aria-valuemin="1"
                aria-valuemax="3"
                class="flex items-center justify-center px-4 pt-1 pb-5"
            >
                <template v-for="step in 3" :key="step">
                    <div
                        :class="[
                            'size-8 rounded-full flex items-center justify-center text-sm font-medium tabular-nums shrink-0 transition-colors',
                            activeStep + 1 === step
                                ? 'bg-eg-brown-500 text-white dark:bg-[#c4b299] dark:text-[#141210]'
                                : activeStep + 1 > step
                                  ? 'bg-eg-brown-200 text-eg-brown-700 dark:bg-[#c4b299]/20 dark:text-[#c4b299]'
                                  : 'bg-surface-subtle text-color-lighter',
                        ]"
                    >
                        {{ step }}
                    </div>
                    <div
                        v-if="step < 3"
                        :class="[
                            'flex-1 h-px mx-3 transition-colors',
                            activeStep + 1 > step
                                ? 'bg-eg-brown-400 dark:bg-[#c4b299]'
                                : 'bg-surface-border',
                        ]"
                    />
                </template>
            </div>
            <div v-show="activeStep === 0" class="flex flex-col gap-4">
                <h3 class="text-lg font-semibold text-color">
                    {{ $t('INFO_DOWNLOAD_GEARS_TEMPLATE') }}
                </h3>
                <ol
                    class="list-decimal list-outside pl-6 flex flex-col gap-1.5 text-base text-color-light leading-relaxed"
                >
                    <li
                        v-for="item in $t('INFO_DOWNLOAD_GEARS_TEMPLATE_DESC', {
                            max: constants.LIMIT.importLimit,
                        }).split(';')"
                    >
                        {{ item }}
                    </li>
                </ol>
                <a
                    href="/file/everygram_gears.csv"
                    download="everygram_gears.csv"
                    @click="
                        analyticsUtils.log(
                            constants.ANALYTICS_EVENTS
                                .DOWNLOAD_IMPORT_GEARS_TEMPLATE,
                        )
                    "
                >
                    <UButton
                        color="neutral"
                        variant="outline"
                        icon="i-material-symbols-light-download-rounded"
                        :label="$t('ACTION_DOWNLOAD_GEARS_TEMPLATE')"
                    />
                </a>
            </div>
            <div v-show="activeStep === 1" class="flex flex-col gap-4">
                <h3 class="text-lg font-semibold text-color">
                    {{ $t('INFO_UPLOAD_GEARS_FILE') }}
                </h3>
                <FileUploadDropZone
                    ref="fileUploadDropZone"
                    accept=".csv"
                    :is-loading="isFormatting"
                    :buttonLabel="$t('ACTION_UPLOAD_GEARS_FILE')"
                    :description="
                        $t('INFO_DROP_FILE_TYPE_HERE', {
                            fileType: '.csv',
                        })
                    "
                    @file-selected="
                        async (file) => {
                            await onFileSelected(file);
                            activeStep = activeStep + 1;
                        }
                    "
                />
            </div>
            <div v-show="activeStep === 2" class="flex flex-col gap-4">
                <GearSelectDataTable
                    v-if="formattedGearsData.length"
                    :selectableGears="formattedGearsData"
                    :selectedIndices="selectedIndices"
                    dataKey="name"
                    :additionalFields="[
                        'description',
                        'currency',
                        'price',
                        'acquiredDate',
                    ]"
                    @update="
                        (newSelectedIndices) => {
                            selectedIndices = newSelectedIndices;
                        }
                    "
                />
                <UCard v-if="invalidRows.length">
                    <template #header>
                        <div class="font-bold">
                            {{
                                $t('INFO_INVALID_GEAR_DATA', {
                                    num: invalidRows.length,
                                })
                            }}
                        </div>
                    </template>
                    <ul class="text-danger pl-4 leading-normal">
                        <li v-for="row in invalidRows">
                            {{
                                $t('INFO_INVALID_GEAR_DATA_ROW', {
                                    index: row.index + 2,
                                    data: row.data.join(', '),
                                    reason: row.reason,
                                })
                            }}
                        </li>
                    </ul>
                </UCard>
            </div>
        </template>
        <template #footer>
            <div class="flex w-full justify-between">
                <div>
                    <UButton
                        v-if="activeStep > 0"
                        color="neutral"
                        variant="outline"
                        icon="i-material-symbols-light-arrow-back-rounded"
                        :label="$t('ACTION_BACK')"
                        @click="activeStep = activeStep - 1"
                    />
                </div>
                <div>
                    <UButton
                        v-if="activeStep < 2"
                        color="secondary"
                        trailing
                        icon="i-material-symbols-light-arrow-forward-rounded"
                        :label="$t('ACTION_NEXT')"
                        :disabled="activeStep === 1 && !importedGearRows.length"
                        @click="activeStep = activeStep + 1"
                    />
                    <UButton
                        v-else-if="activeStep === 2"
                        color="secondary"
                        icon="i-material-symbols-light-download-rounded"
                        :label="
                            $t(
                                'ACTION_IMPORT_NUM_GEARS',
                                { num: selectedIndices.length },
                                selectedIndices.length,
                            )
                        "
                        :loading="isImporting"
                        :disabled="!selectedIndices.length || isImporting"
                        @click="onImportGears"
                    />
                </div>
            </div>
        </template>
    </UModal>
</template>

<script setup lang="ts">
import {
    range as _range,
    round as _round,
    toNumber as _toNumber,
    isNaN,
} from 'lodash-es';
type ImportGear = Pick<
    Gear,
    | 'name'
    | 'weight'
    | 'category'
    | 'description'
    | 'currency'
    | 'price'
    | 'acquiredDate'
>;
const props = defineProps<{
    isOpen: boolean;
}>();
const emit = defineEmits<{
    close: [];
}>();
const i18n = useI18n();
const isFormatting = ref(false);
const isImporting = ref(false);
const activeStep = ref(0);
const importedGearRows = ref<string[][]>([]);
const selectedIndices = ref<number[]>([]);
const invalidRows = ref<{ index: number; data: string[]; reason: string }[]>(
    [],
);
const formattedGearsData = ref<Gear[]>([]);
const gearNameExists = ref<Record<string, boolean>>({});

const onFileSelected = async (file: File) => {
    resetData();
    isFormatting.value = true;
    const parsedContent = await fileUtils.parseCsvFile(file);
    importedGearRows.value = parsedContent;
    parsedContent.forEach((row, index) => {
        if (formattedGearsData.value.length >= constants.LIMIT.importLimit) {
            invalidRows.value.push({
                index,
                data: row,
                reason: i18n.t('INFO_INVALID_GEAR_REASON_LIMIT'),
            });
            return;
        }

        if (row.length !== 7) {
            invalidRows.value.push({
                index,
                data: row,
                reason: i18n.t('INFO_INVALID_GEAR_REASON_ROW_LENGTH'),
            });
            return;
        }

        const name = row[0] ?? '';
        if (gearNameExists.value[name]) {
            invalidRows.value.push({
                index,
                data: row,
                reason: i18n.t('INFO_INVALID_GEAR_REASON_NAME_EXISTS'),
            });
            return;
        }

        // name
        if (!name || name.length > constants.LIMIT.maxNameLength) {
            invalidRows.value.push({
                index,
                data: row,
                reason: i18n.t('INFO_INVALID_GEAR_REASON_NAME_LENGTH'),
            });
            return;
        }

        // weight
        const weight = _round(
            _toNumber(row[1]),
            constants.LIMIT.maxFractionDigits,
        );
        if (
            isNaN(weight) ||
            weight < constants.LIMIT.minWeight ||
            weight > constants.LIMIT.maxWeight
        ) {
            invalidRows.value.push({
                index,
                data: row,
                reason: i18n.t('INFO_INVALID_GEAR_REASON_WEIGHT'),
            });
            return;
        }

        // category
        const category: GearCategory = (
            constants.GEAR_CATEGORY_KEYS.includes(row[2] as GearCategory)
                ? row[2]
                : 'others'
        ) as GearCategory;

        // description
        const description = row[3];
        if (
            description &&
            description.length > constants.LIMIT.maxGearDescriptionLength
        ) {
            invalidRows.value.push({
                index,
                data: row,
                reason: i18n.t('INFO_INVALID_GEAR_REASON_DESCRIPTION_LENGTH'),
            });
            return;
        }

        // currency
        let currency: CurrencyCode | undefined =
            ((row[4] ?? '').toUpperCase() as CurrencyCode) || undefined;
        if (currency && !constants.CURRENCY_CODES.includes(currency)) {
            invalidRows.value.push({
                index,
                data: row,
                reason: i18n.t('INFO_INVALID_GEAR_REASON_CURRENCY'),
            });
            return;
        }

        // price
        let price: number | undefined = Number(row[5]);
        if (price && (isNaN(price) || price < 0)) {
            invalidRows.value.push({
                index,
                data: row,
                reason: i18n.t('INFO_INVALID_GEAR_REASON_PRICE'),
            });
            return;
        }
        if (price && !currency) {
            invalidRows.value.push({
                index,
                data: row,
                reason: i18n.t(
                    'INFO_INVALID_GEAR_REASON_PRICE_WITHOUT_CURRENCY',
                ),
            });
            return;
        }
        if (currency && !price) {
            // if currency is provided but price is not, set both to undefined
            currency = undefined;
            price = undefined;
        } else if (currency && price) {
            // round price to the currency's fraction
            price = _round(price, constants.CURRENCIES[currency].fraction);
        }

        // acquired date
        const acquiredDate = row[6];
        if (acquiredDate && !dataUtils.validateDateString(acquiredDate)) {
            invalidRows.value.push({
                index,
                data: row,
                reason: i18n.t('INFO_INVALID_GEAR_REASON_ACQUIRED_DATE'),
            });
            return;
        }

        formattedGearsData.value.push(
            dataUtils.convertedEditingGearToTempGear({
                name,
                weight,
                category,
                description,
                currency,
                price,
                acquiredDate,
            }),
        );

        gearNameExists.value[name] = true;
    });
    selectedIndices.value = _range(0, formattedGearsData.value.length);
    isFormatting.value = false;
    analyticsUtils.log(constants.ANALYTICS_EVENTS.UPLOAD_IMPORT_GEARS_DATA);
};

const resetData = () => {
    importedGearRows.value = [];
    formattedGearsData.value = [];
    invalidRows.value = [];
    selectedIndices.value = [];
    gearNameExists.value = {};
};

const userGearsStore = useUserGearsStore();
const { errorToast } = useErrorToast();
const onImportGears = async () => {
    const gears = selectedIndices.value.map(
        (index) =>
            ({
                ...dataUtils.formatFormStateToEditingGear(
                    formattedGearsData.value[index],
                ),
                source: 'csv',
            }) as EditingGear,
    );

    try {
        isImporting.value = true;
        await userGearsStore.createGears(gears);
        emit('close');
        analyticsUtils.log(constants.ANALYTICS_EVENTS.COMPLETE_IMPORT_GEARS, {
            import_gear_num: gears.length,
        });
    } catch (error) {
        errorToast('Failed to import gears', error);
    } finally {
        isImporting.value = false;
    }
};

// reset dialog state when dialog is open
watch(
    () => props.isOpen,
    (isOpen) => {
        if (isOpen) {
            resetData();
            activeStep.value = 0;
            analyticsUtils.log(constants.ANALYTICS_EVENTS.START_IMPORT_GEARS);
        }
    },
);
</script>
