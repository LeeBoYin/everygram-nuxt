import { getFirestoreSdk } from '~/utils/firestore/lazy';
import {
    csvDateToDate,
    parseCsvGearRows,
    toCsvGearRows,
    type CsvColumn,
    type CsvField,
    type CsvGear,
    type CsvGearRules,
    type CsvGearUpdate,
} from '~/utils/csv-gears';
import { isCustomGearCategoryId } from '~/utils/constants/gear-categories';
import { normalizeProductUrl } from '~/utils/product-url';

const COLUMN_KEYS: Record<CsvColumn, string> = {
    name: 'LABEL_NAME',
    weight: 'LABEL_WEIGHT',
    category: 'LABEL_CATEGORY',
    description: 'LABEL_DESCRIPTION',
    currency: 'LABEL_CURRENCY',
    price: 'LABEL_PRICE',
    acquiredDate: 'LABEL_ACQUIRED_DATE',
    brand: 'LABEL_BRAND',
    purchasedFrom: 'LABEL_PURCHASED_FROM',
    productUrl: 'LABEL_PRODUCT_URL',
    privateNote: 'LABEL_PRIVATE_NOTE',
    status: 'LABEL_GEAR_STATUS',
    archivedDate: 'LABEL_ARCHIVED_DATE',
    archiveReason: 'LABEL_ARCHIVE_REASON',
    archiveNote: 'LABEL_ARCHIVE_NOTE',
    id: 'LABEL_GEAR_ID',
};

/** Titles of earlier templates which are not a label anymore */
const OLD_TITLES: Partial<Record<CsvColumn, string[]>> = {
    name: ['Gear Name'],
    acquiredDate: ['取得日期'],
};

/** Gears from and to a spreadsheet, in the words of the current language */
export default function useGearCsv() {
    const { t, locale, loadLocaleMessages } = useI18n();
    const { categoryKeys, getCategoryLabel } = useGearCategoryList();
    const { formatBrand, formatPrice } = useLangUtils();
    const { reasonOptions, reasonToLabel } = useArchiveReasonOptions();
    const userGearsStore = useUserGearsStore();
    const { gears } = storeToRefs(userGearsStore);

    /** Gears used for only one trip are not in the library */
    const libraryGears = computed(() =>
        gears.value.filter((gear) => !gear.isForOneTrip),
    );

    const formatColumn = (column: CsvColumn, label: string) =>
        column === 'weight' ? `${label} (g)` : label;
    const columnLabels = computed(
        () =>
            Object.fromEntries(
                Object.entries(COLUMN_KEYS).map(([column, key]) => [
                    column,
                    formatColumn(column as CsvColumn, t(key)),
                ]),
            ) as Record<CsvColumn, string>,
    );

    /** The rules speak every language: needed before using them */
    const loadAllLocales = () =>
        Promise.all(constants.LOCALES.map((code) => loadLocaleMessages(code)));

    /** The current language first. Files can come from any of the others. */
    const getRules = (): CsvGearRules => {
        const locales = [
            locale.value,
            ...constants.LOCALES.filter((code) => code !== locale.value),
        ];
        const translate = (key: string) =>
            locales.map((code) => t(key, {}, { locale: code }));

        return {
            categories: categoryKeys.value.map((id) => ({
                id,
                label: getCategoryLabel(id),
                aliases: isCustomGearCategoryId(id)
                    ? []
                    : translate(`GEAR_CATEGORY_${id.toUpperCase()}`),
            })),
            columns: Object.fromEntries(
                Object.entries(COLUMN_KEYS).map(([column, key]) => [
                    column,
                    [
                        columnLabels.value[column as CsvColumn],
                        ...translate(key),
                        ...(OLD_TITLES[column as CsvColumn] ?? []),
                    ],
                ]),
            ),
            status: {
                active: translate('LABEL_GEAR_STATUS_ACTIVE'),
                archived: translate('INFO_GEAR_ARCHIVED'),
            },
            archiveReasons: Object.fromEntries(
                reasonOptions.value.map(({ value }) => [
                    value,
                    translate(`LABEL_ARCHIVE_REASON_${value.toUpperCase()}`),
                ]),
            ),
            currencyFractions: Object.fromEntries(
                Object.values(constants.CURRENCIES).map(
                    ({ code, fraction }) => [code, fraction],
                ),
            ),
            limit: {
                name: constants.LIMIT.maxNameLength,
                minWeight: constants.LIMIT.minWeight,
                maxWeight: constants.LIMIT.maxWeight,
                weightFractionDigits: constants.LIMIT.maxFractionDigits,
                maxPrice: constants.LIMIT.maxPrice,
                description: constants.LIMIT.maxGearDescriptionLength,
                brand: constants.LIMIT.maxNameLength,
                purchasedFrom: constants.LIMIT.maxPurchasedFromLength,
                productUrl: constants.LIMIT.maxProductUrlLength,
                privateNote: constants.LIMIT.maxGearDescriptionLength,
                archiveNote: constants.LIMIT.maxGearArchiveNoteLength,
            },
            normalizeProductUrl,
            normalizeBrand: (value) =>
                formatBrand(constants.resolveGearBrand(value) ?? {}),
            formatBrand,
        };
    };

    /**
     * The rows of an export: gears in use by category, then archived ones.
     * After `loadAllLocales`: synchronous, to download in the same tap.
     */
    const getExportRows = () => {
        const order = new Map(categoryKeys.value.map((id, i) => [id, i]));
        const getOrder = ({ category }: Gear) =>
            order.get(category) ?? order.size;
        const sorted = [...libraryGears.value].sort(
            (a, b) =>
                Number(Boolean(a.isArchived)) - Number(Boolean(b.isArchived)) ||
                getOrder(a) - getOrder(b) ||
                a.name.localeCompare(b.name, locale.value),
        );
        return toCsvGearRows(sorted, getRules());
    };

    /** What a .csv or .xlsx file would change. Throws if it can't be read. */
    const compareFile = async (file: File) => {
        const isExcel = /\.xlsx$/i.test(file.name);
        const rows = await (isExcel
            ? fileUtils.parseXlsxFile(file)
            : fileUtils.parseCsvFile(file));
        await loadAllLocales();
        return parseCsvGearRows(rows, libraryGears.value, getRules());
    };

    const toArchiveData = (gear: CsvGear): EditingGear => ({
        // without a date, it is set when saving
        archived: gear.archivedDate
            ? getFirestoreSdk().Timestamp.fromDate(
                  csvDateToDate(gear.archivedDate),
              )
            : undefined,
        archiveReason: gear.archiveReason as GearArchiveReason | undefined,
        archiveNote: gear.archiveNote,
    });

    const toNewGear = (gear: CsvGear): EditingGear => ({
        ...dataUtils.formatFormStateToEditingGear(gear),
        ...(gear.isArchived
            ? {
                  ...toArchiveData(gear),
                  isArchived: true,
                  archived: gear.archivedDate
                      ? toArchiveData(gear).archived
                      : getFirestoreSdk().Timestamp.now(),
              }
            : {}),
        source: 'csv',
    });

    /** A field of a gear the way it is shown, empty if it has none */
    const formatField = (gear: CsvGear, field: CsvField) => {
        if (field === 'weight') return `${gear.weight} g`;
        if (field === 'category') return getCategoryLabel(gear.category);
        if (field === 'price') {
            return gear.currency && gear.price !== undefined
                ? formatPrice(gear.currency as CurrencyCode, gear.price)
                : '';
        }
        if (field === 'isArchived') {
            return t(
                gear.isArchived
                    ? 'INFO_GEAR_ARCHIVED'
                    : 'LABEL_GEAR_STATUS_ACTIVE',
            );
        }
        if (field === 'archiveReason') {
            return gear.archiveReason
                ? reasonToLabel(gear.archiveReason as GearArchiveReason)
                : '';
        }
        return String(gear[field] ?? '');
    };

    /** What an update would change, field by field */
    const describeUpdate = ({ before, after, changed }: CsvGearUpdate) =>
        changed
            // taking a gear back from the archive removes the rest with it
            .filter(
                (field) =>
                    !(before.isArchived && !after.isArchived) ||
                    !['archivedDate', 'archiveReason', 'archiveNote'].includes(
                        field,
                    ),
            )
            .map((field) => ({
                label: t(
                    COLUMN_KEYS[field === 'isArchived' ? 'status' : field],
                ),
                from: formatField(before, field),
                to: formatField(after, field),
            }));

    /** Only the changed fields, for `importGears` of the store */
    const toGearUpdate = ({
        id,
        after,
        changed,
    }: CsvGearUpdate): { id: string; gearData: EditingGear } => {
        const fields = new Set<CsvField>(changed);
        if (fields.has('price')) fields.add('currency');
        const pick = <T extends object>(data: T) =>
            Object.fromEntries(
                Object.entries(data).filter(([field]) =>
                    fields.has(field as CsvField),
                ),
            ) as Partial<T>;

        const gearData: EditingGear = dataUtils.formatFormStateToEditingGear(
            pick(after),
        );
        if (fields.has('isArchived')) gearData.isArchived = after.isArchived;
        if (after.isArchived) {
            const { archived, archiveReason, archiveNote } =
                toArchiveData(after);
            if (fields.has('archivedDate')) gearData.archived = archived;
            if (fields.has('archiveReason')) {
                gearData.archiveReason = archiveReason;
            }
            if (fields.has('archiveNote')) gearData.archiveNote = archiveNote;
        }
        return { id, gearData };
    };

    return {
        libraryGears,
        columnLabels,
        getExportRows,
        loadAllLocales,
        compareFile,
        toNewGear,
        toGearUpdate,
        describeUpdate,
    };
}
