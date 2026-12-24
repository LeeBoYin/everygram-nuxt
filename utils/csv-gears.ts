/** Columns of the template, in order. New ones go last: older files still import. */
export const CSV_TEMPLATE_COLUMNS = [
    'name',
    'weight',
    'category',
    'description',
    'currency',
    'price',
    'acquiredDate',
    'brand',
    'purchasedFrom',
    'productUrl',
    'privateNote',
] as const;

/** Columns of an export: the ones of the template, then the ones only it has */
export const CSV_GEAR_COLUMNS = [
    ...CSV_TEMPLATE_COLUMNS,
    'status',
    'archivedDate',
    'archiveReason',
    'archiveNote',
    'id',
] as const;

export type CsvColumn = (typeof CSV_GEAR_COLUMNS)[number];

/** The columns of the first template, which has nothing after the date */
const MIN_COLUMNS = 7;

/**
 * The cells of an Excel sheet, written the way the CSV has them. Dates are
 * stored as such in Excel, and empty cells at the end may be left out.
 */
export const toCsvRows = (sheet: unknown[][]): string[][] =>
    sheet.map((row) =>
        Array.from({ length: Math.max(row.length, MIN_COLUMNS) }, (_, i) => {
            const cell = row[i];
            if (cell instanceof Date) return cell.toISOString().slice(0, 10);
            return String(cell ?? '');
        }),
    );

/** The text of a CSV file can't be read, see `decodeCsv` */
export class CsvEncodingError extends Error {}

/**
 * The text of a CSV file. Throws if it isn't UTF-8: some versions of Excel save
 * a CSV in the encoding of the system, and guessing it wrong would replace the
 * names of all gears with garbage.
 */
export const decodeCsv = (data: ArrayBuffer | Uint8Array): string => {
    let text: string;
    try {
        // the mark at the start is left out
        text = new TextDecoder('utf-8', { fatal: true }).decode(data);
    } catch {
        throw new CsvEncodingError('Text is not UTF-8');
    }
    // was already read wrong by another app, which then saved it
    if (text.includes('\uFFFD')) {
        throw new CsvEncodingError('Text is damaged');
    }
    return text;
};

// What a spreadsheet takes for a formula. Any apostrophes before it are part
// of the text: one more is added, so that taking one away gives it back.
const FORMULA = /^'*[=+\-@＝＋－＠\t\r]/;
const ESCAPED_FORMULA = /^'+[=+\-@＝＋－＠\t\r]/;
const escapeFormula = (text: string) =>
    FORMULA.test(text) ? `'${text}` : text;
const unescapeFormula = (text: string) =>
    ESCAPED_FORMULA.test(text) ? text.slice(1) : text;

export type CsvInvalidReason =
    | 'ROW_LENGTH'
    | 'DUPLICATE_ID'
    | 'NAME_REQUIRED'
    | 'NAME_LENGTH'
    | 'WEIGHT'
    | 'DESCRIPTION_LENGTH'
    | 'CURRENCY'
    | 'PRICE'
    | 'PRICE_WITHOUT_CURRENCY'
    | 'ACQUIRED_DATE'
    | 'BRAND_LENGTH'
    | 'PURCHASED_FROM_LENGTH'
    | 'PRODUCT_URL'
    | 'PRIVATE_NOTE_LENGTH'
    | 'STATUS'
    | 'ARCHIVED_DATE'
    | 'ARCHIVE_REASON'
    | 'ARCHIVE_NOTE_LENGTH';

/** What a file can say about a gear. Dates are `YYYY-MM-DD`. */
export interface CsvGear {
    name: string;
    weight: number;
    category: string;
    description?: string;
    currency?: string;
    price?: number;
    acquiredDate?: string;
    /** The name shown to the user */
    brand?: string;
    purchasedFrom?: string;
    productUrl?: string;
    privateNote?: string;
    isArchived: boolean;
    /** Archived without a date in the file: today */
    archivedDate?: string;
    archiveReason?: string;
    archiveNote?: string;
}

export type CsvField = keyof CsvGear;

/** A gear of the library, as far as it matters here */
export interface CsvLibraryGear {
    id: string;
    name: string;
    weight: number;
    category: string;
    description?: string;
    currency?: string;
    price?: number;
    acquiredDate?: string;
    brand?: { key?: string; custom?: string };
    purchasedFrom?: string;
    productUrl?: string;
    privateNote?: string;
    isArchived?: boolean;
    archived?: { toDate: () => Date };
    archiveReason?: string;
    archiveNote?: string;
}

export interface CsvGearUpdate {
    id: string;
    before: CsvGear;
    after: CsvGear;
    /** `price` stands for the currency as well */
    changed: CsvField[];
}

/** A text the user may see, by its id. The first one is written to files. */
type Labels = Record<string, string[]>;

export interface CsvGearRules {
    /**
     * Everything a gear can be put in: the name shown to the user, and the
     * other names of it, e.g. the default one in the other languages.
     */
    categories: { id: string; label: string; aliases?: string[] }[];
    columns: Partial<Record<CsvColumn, string[]>>;
    status: { active: string[]; archived: string[] };
    archiveReasons: Labels;
    /** Fraction digits by currency code */
    currencyFractions: Record<string, number>;
    limit: {
        name: number;
        minWeight: number;
        maxWeight: number;
        weightFractionDigits: number;
        maxPrice: number;
        description: number;
        brand: number;
        purchasedFrom: number;
        productUrl: number;
        privateNote: number;
        archiveNote: number;
    };
    normalizeProductUrl: (value: string) => string | undefined;
    /** The name of the brand meant by a text, e.g. one of its other names */
    normalizeBrand: (value: string) => string;
    /** The name shown to the user */
    formatBrand: (brand: { key?: string; custom?: string }) => string;
}

const round = (value: number, digits: number) =>
    Math.round(value * 10 ** digits) / 10 ** digits;

const toKey = (value: string) => value.trim().toLowerCase();
/** `重量 (g)` and `重量` are the same column */
const toColumnKey = (value: string) =>
    value
        .replace(/\s/g, '')
        .toLowerCase()
        .replace(/[(（]g[)）]$/, '');
const toText = (value: string) => value.replace(/\r\n?/g, '\n').trim();

const toDateString = (year: number, month: number, day: number) =>
    [
        String(year).padStart(4, '0'),
        String(month).padStart(2, '0'),
        String(day).padStart(2, '0'),
    ].join('-');

/** `2026/1/5` -> `2026-01-05`. Only with the year first, others are ambiguous. */
export const parseCsvDate = (value: string): string | undefined => {
    const match = value
        .trim()
        .match(/^(\d{4})\s*([-/.])\s*(\d{1,2})\s*\2\s*(\d{1,2})\.?$/);
    if (!match) return undefined;
    const [year, month, day] = [match[1], match[3], match[4]].map(Number) as [
        number,
        number,
        number,
    ];
    const date = new Date(Date.UTC(year, month - 1, day));
    const isReal =
        year >= 1000 &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;
    return isReal ? toDateString(year, month, day) : undefined;
};

/** Noon there, so the day stays the same after small shifts of the time zone */
export const csvDateToDate = (value: string): Date => {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year!, month! - 1, day, 12);
};

const findByLabel = (labels: Labels, value: string) => {
    const entries = Object.entries(labels);
    // what the current language shows comes first
    return (entries.find(
        ([, [label]]) => toKey(label ?? '') === toKey(value),
    ) ??
        entries.find(([, all]) =>
            all.some((label) => toKey(label) === toKey(value)),
        ))?.[0];
};

const toCategoryLabels = ({ categories }: CsvGearRules): Labels =>
    Object.fromEntries(
        categories.map(({ id, label, aliases = [] }) => [
            id,
            [label, ...aliases],
        ]),
    );

/** A gear of the library the way it would be read from a file */
const toCsvGear = (gear: CsvLibraryGear, rules: CsvGearRules): CsvGear => {
    const archived = gear.isArchived ? gear.archived?.toDate() : undefined;
    return {
        name: gear.name,
        weight: gear.weight,
        category: rules.categories.some(({ id }) => id === gear.category)
            ? gear.category
            : 'others',
        description: gear.description || undefined,
        currency: gear.currency || undefined,
        price: gear.price,
        // some old ones have the time as well
        acquiredDate:
            (typeof gear.acquiredDate === 'string' &&
                gear.acquiredDate.slice(0, 10)) ||
            undefined,
        brand: (gear.brand && rules.formatBrand(gear.brand)) || undefined,
        purchasedFrom: gear.purchasedFrom || undefined,
        productUrl: gear.productUrl || undefined,
        privateNote: gear.privateNote || undefined,
        isArchived: Boolean(gear.isArchived),
        archivedDate:
            archived &&
            toDateString(
                archived.getFullYear(),
                archived.getMonth() + 1,
                archived.getDate(),
            ),
        archiveReason: (gear.isArchived && gear.archiveReason) || undefined,
        archiveNote: (gear.isArchived && gear.archiveNote) || undefined,
    };
};

const toCells = (
    id: string,
    gear: CsvGear,
    rules: CsvGearRules,
): Record<CsvColumn, string> => ({
    name: gear.name,
    weight: String(gear.weight),
    category:
        rules.categories.find(({ id }) => id === gear.category)?.label ?? '',
    description: gear.description ?? '',
    currency: gear.currency ?? '',
    price: String(gear.price ?? ''),
    acquiredDate: gear.acquiredDate ?? '',
    brand: gear.brand ?? '',
    purchasedFrom: gear.purchasedFrom ?? '',
    productUrl: gear.productUrl ?? '',
    privateNote: gear.privateNote ?? '',
    status:
        (gear.isArchived ? rules.status.archived : rules.status.active)[0] ??
        '',
    archivedDate: gear.archivedDate ?? '',
    archiveReason: gear.archiveReason
        ? (rules.archiveReasons[gear.archiveReason]?.[0] ?? '')
        : '',
    archiveNote: gear.archiveNote ?? '',
    id,
});

/** The rows of an export, the header first */
export const toCsvGearRows = (
    gears: CsvLibraryGear[],
    rules: CsvGearRules,
): string[][] => [
    CSV_GEAR_COLUMNS.map((column) => rules.columns[column]?.[0] ?? column),
    ...gears.map((gear) => {
        const cells = toCells(gear.id, toCsvGear(gear, rules), rules);
        return CSV_GEAR_COLUMNS.map((column) => escapeFormula(cells[column]));
    }),
];

/**
 * Where the columns are. Found by their title, so they can be moved or left
 * out; by their order if the titles are not known, e.g. translated ones.
 */
const readHeader = (header: string[], rules: CsvGearRules) => {
    const columnByTitle = new Map<string, CsvColumn>();
    for (const column of CSV_GEAR_COLUMNS) {
        for (const title of rules.columns[column] ?? []) {
            columnByTitle.set(toColumnKey(title), column);
        }
    }
    const indexes = new Map<CsvColumn, number>();
    const unreadColumns: string[] = [];
    header.forEach((title, index) => {
        const column = columnByTitle.get(toColumnKey(title));
        if (column && !indexes.has(column)) indexes.set(column, index);
        else if (title.trim()) unreadColumns.push(title.trim());
    });

    const isInOrder = [...indexes].every(
        ([column, index]) => CSV_GEAR_COLUMNS[index] === column,
    );
    if (!indexes.has('name') && !indexes.has('id') && isInOrder) {
        return { indexes: null, unreadColumns: [] };
    }
    return { indexes, unreadColumns };
};

/** How far down the titles of the columns are looked for */
const HEADER_SEARCH_ROWS = 5;

/**
 * Which row has the titles. It is not always the first one: Numbers puts the
 * name of the table, or an empty row, above them.
 */
const findHeader = (sheet: string[][], rules: CsvGearRules) => {
    const titles = new Set(
        Object.values(rules.columns).flat().map(toColumnKey),
    );
    const titled = sheet
        .slice(0, HEADER_SEARCH_ROWS)
        .findIndex(
            (row) =>
                row.filter((cell) => titles.has(toColumnKey(cell))).length >= 2,
        );
    if (titled >= 0) return titled;
    const filled = sheet.findIndex((row) => row.some((cell) => cell.trim()));
    return Math.max(filled, 0);
};

/** Thrown for a cell with something that can't be saved */
class InvalidCell extends Error {
    reason: CsvInvalidReason;
    constructor(reason: CsvInvalidReason) {
        super(reason);
        this.reason = reason;
    }
}

const FIELDS: CsvField[] = [
    'name',
    'weight',
    'category',
    'description',
    'price',
    'acquiredDate',
    'brand',
    'purchasedFrom',
    'productUrl',
    'privateNote',
    'isArchived',
    'archivedDate',
    'archiveReason',
    'archiveNote',
];

const isSameField = (
    field: CsvField,
    a: CsvGear,
    b: CsvGear,
    rules: CsvGearRules,
) => {
    const normalize = (gear: CsvGear) => {
        const value = gear[field];
        if (field === 'weight') {
            return round(gear.weight, rules.limit.weightFractionDigits);
        }
        if (field === 'price') {
            // one of the two is of no use without the other
            if (gear.price === undefined || !gear.currency) return undefined;
            const digits = rules.currencyFractions[gear.currency] ?? 2;
            return `${gear.currency} ${round(gear.price, digits)}`;
        }
        if (field === 'brand') return gear.brand && toText(gear.brand);
        return typeof value === 'string' ? toText(value) || undefined : value;
    };
    return normalize(a) === normalize(b);
};

/**
 * Compares a file with the library. `sheet` is the whole file. `index` of an
 * invalid row is two less than its line in it. How many can be imported at once
 * is not checked here: it only counts what the user selects.
 */
export const parseCsvGearRows = (
    sheet: string[][],
    library: CsvLibraryGear[],
    rules: CsvGearRules,
) => {
    const headerIndex = findHeader(sheet, rules);
    const header = sheet[headerIndex] ?? [];
    const rows = sheet.slice(headerIndex + 1);
    const { limit } = rules;
    const { indexes, unreadColumns } = readHeader(header, rules);
    const categoryLabels = toCategoryLabels(rules);
    const libraryById = new Map(library.map((gear) => [gear.id, gear]));

    const creates: CsvGear[] = [];
    const updates: CsvGearUpdate[] = [];
    const invalidRows: {
        index: number;
        data: string[];
        reason: CsvInvalidReason;
    }[] = [];
    const unknownCategories = new Map<string, number>();
    let existingCount = 0;

    const readCells = (row: string[]): Partial<Record<CsvColumn, string>> => {
        if (!indexes) {
            // spreadsheets may add empty columns at the end
            if (
                row.length < MIN_COLUMNS ||
                row.slice(CSV_GEAR_COLUMNS.length).some((cell) => cell.trim())
            ) {
                throw new InvalidCell('ROW_LENGTH');
            }
        }
        const cells: Partial<Record<CsvColumn, string>> = {};
        CSV_GEAR_COLUMNS.forEach((column, i) => {
            const index = indexes ? indexes.get(column) : i;
            // a column which is not in the file at all is not touched
            if (index === undefined || (!indexes && i >= row.length)) return;
            cells[column] = toText(unescapeFormula(toText(row[index] ?? '')));
        });
        return cells;
    };

    /** `before` is the gear to update, what the file doesn't have is kept */
    const parseGear = (
        cells: Partial<Record<CsvColumn, string>>,
        id: string,
        before?: CsvGear,
    ): { gear: CsvGear; unknownCategory?: string } => {
        const current: CsvGear = before ?? {
            name: '',
            weight: 0,
            category: 'others',
            isArchived: false,
        };
        // What was exported is always fine, even if it would not be allowed now
        const exported = before && toCells(id, before, rules);
        const isChanged = (column: CsvColumn) =>
            cells[column] !== undefined &&
            (!exported || cells[column] !== toText(exported[column]));
        const gear = { ...current };
        let unknownCategory: string | undefined;

        if (isChanged('name')) gear.name = cells.name!;
        if (!gear.name && (!before || isChanged('name'))) {
            throw new InvalidCell('NAME_REQUIRED');
        }
        const readText = (
            column: Extract<CsvColumn, CsvField>,
            max: number,
            reason: CsvInvalidReason,
        ) => {
            if (!isChanged(column)) return;
            const text = cells[column]!;
            if (text.length > max) throw new InvalidCell(reason);
            Object.assign(gear, { [column]: text || undefined });
        };
        readText('name', limit.name, 'NAME_LENGTH');

        if (isChanged('weight')) {
            const weight = round(
                Number(cells.weight),
                limit.weightFractionDigits,
            );
            if (
                Number.isNaN(weight) ||
                weight < limit.minWeight ||
                weight > limit.maxWeight
            ) {
                throw new InvalidCell('WEIGHT');
            }
            gear.weight = weight;
        }

        if (isChanged('category')) {
            const category = cells.category
                ? findByLabel(categoryLabels, cells.category)
                : 'others';
            if (category) gear.category = category;
            else unknownCategory = cells.category;
        }
        readText('description', limit.description, 'DESCRIPTION_LENGTH');

        if (isChanged('price') || isChanged('currency')) {
            const currency =
                (cells.currency ?? current.currency ?? '').toUpperCase() ||
                undefined;
            if (currency && !Object.hasOwn(rules.currencyFractions, currency)) {
                throw new InvalidCell('CURRENCY');
            }
            const priceText = cells.price ?? String(current.price ?? '');
            const price = Number(priceText);
            if (!(price >= 0 && price <= limit.maxPrice)) {
                throw new InvalidCell('PRICE');
            }
            if (price && !currency) {
                throw new InvalidCell('PRICE_WITHOUT_CURRENCY');
            }
            // one of the two is of no use without the other
            const hasPrice = Boolean(priceText && currency);
            gear.currency = hasPrice ? currency : undefined;
            gear.price = hasPrice
                ? round(price, rules.currencyFractions[currency!]!)
                : undefined;
        }

        if (isChanged('acquiredDate')) {
            gear.acquiredDate = parseCsvDate(cells.acquiredDate!);
            if (cells.acquiredDate && !gear.acquiredDate) {
                throw new InvalidCell('ACQUIRED_DATE');
            }
        }

        readText('brand', limit.brand, 'BRAND_LENGTH');
        if (gear.brand && isChanged('brand')) {
            gear.brand = rules.normalizeBrand(gear.brand);
        }
        readText('purchasedFrom', limit.purchasedFrom, 'PURCHASED_FROM_LENGTH');
        if (isChanged('productUrl')) {
            gear.productUrl = cells.productUrl
                ? rules.normalizeProductUrl(cells.productUrl)
                : undefined;
            if (
                cells.productUrl &&
                (!gear.productUrl || gear.productUrl.length > limit.productUrl)
            ) {
                throw new InvalidCell('PRODUCT_URL');
            }
        }
        readText('privateNote', limit.privateNote, 'PRIVATE_NOTE_LENGTH');

        // An empty status is not a change: a gear would come back by accident
        if (cells.status) {
            const status = findByLabel(rules.status, cells.status);
            if (!status) throw new InvalidCell('STATUS');
            gear.isArchived = status === 'archived';
        }
        if (!gear.isArchived) {
            gear.archivedDate = undefined;
            gear.archiveReason = undefined;
            gear.archiveNote = undefined;
            return { gear, unknownCategory };
        }
        // Without a date it is the day of the import. The file still has none
        // when it is imported again, so an empty one can't clear it either.
        if (cells.archivedDate && isChanged('archivedDate')) {
            gear.archivedDate = parseCsvDate(cells.archivedDate);
            if (!gear.archivedDate) throw new InvalidCell('ARCHIVED_DATE');
        }
        if (isChanged('archiveReason')) {
            gear.archiveReason = cells.archiveReason
                ? findByLabel(rules.archiveReasons, cells.archiveReason)
                : undefined;
            if (cells.archiveReason && !gear.archiveReason) {
                throw new InvalidCell('ARCHIVE_REASON');
            }
        }
        readText('archiveNote', limit.archiveNote, 'ARCHIVE_NOTE_LENGTH');
        return { gear, unknownCategory };
    };

    // Only what the file has is compared
    const hasColumn = (column: CsvColumn) =>
        indexes
            ? indexes.has(column)
            : CSV_GEAR_COLUMNS.indexOf(column) < header.length;
    const comparedFields = FIELDS.filter((field) =>
        hasColumn(field === 'isArchived' ? 'status' : (field as CsvColumn)),
    );
    const isSameGear = (a: CsvGear, b: CsvGear) =>
        comparedFields.every(
            (field) =>
                (field === 'archivedDate' && !a.archivedDate) ||
                isSameField(field, a, b, rules),
        );
    const csvLibrary = library.map((gear) => ({
        id: gear.id,
        gear: toCsvGear(gear, rules),
    }));
    // most of them are told apart by their name
    const libraryByName = new Map<string, typeof csvLibrary>();
    for (const item of csvLibrary) {
        const name = toText(item.gear.name);
        const items = libraryByName.get(name);
        if (items) items.push(item);
        else libraryByName.set(name, [item]);
    }

    const seenRows = new Set<string>();
    const items: { index: number; row: string[]; id: string }[] = [];
    const cellsOf = new Map<number, Partial<Record<CsvColumn, string>>>();
    const idCount = new Map<string, number>();
    rows.forEach((row, index) => {
        if (row.every((cell) => !cell.trim())) return;
        try {
            const cells = readCells(row);
            // the same row twice is only taken once
            const key = JSON.stringify(
                CSV_GEAR_COLUMNS.map((column) => cells[column] ?? null),
            );
            if (seenRows.has(key)) return;
            seenRows.add(key);
            const id = cells.id ?? '';
            if (id) idCount.set(id, (idCount.get(id) ?? 0) + 1);
            cellsOf.set(index, cells);
            items.push({ index, row, id });
        } catch (error) {
            if (!(error instanceof InvalidCell)) throw error;
            invalidRows.push({ index, data: row, reason: error.reason });
        }
    });

    // Two gears can be the same in everything but their id. Each one of the
    // library only stands for one of them, or a backup would lose the other.
    const claimedIds = new Set<string>();
    const newGears: { gear: CsvGear; id: string }[] = [];

    for (const { index, row, id } of items) {
        try {
            if (id && idCount.get(id)! > 1) {
                throw new InvalidCell('DUPLICATE_ID');
            }
            const existing = id ? libraryById.get(id) : undefined;
            const before = existing && toCsvGear(existing, rules);
            const { gear, unknownCategory } = parseGear(
                cellsOf.get(index)!,
                id,
                before,
            );
            if (unknownCategory) {
                unknownCategories.set(
                    unknownCategory,
                    (unknownCategories.get(unknownCategory) ?? 0) + 1,
                );
            }

            if (before) {
                const changed = FIELDS.filter(
                    (field) => !isSameField(field, before, gear, rules),
                );
                if (changed.length) {
                    updates.push({ id, before, after: gear, changed });
                } else {
                    existingCount++;
                }
                continue;
            }

            const same = libraryByName
                .get(gear.name)
                ?.find(
                    (item) =>
                        !(id && claimedIds.has(item.id)) &&
                        isSameGear(gear, item.gear),
                );
            if (same) {
                if (id) claimedIds.add(same.id);
                existingCount++;
                continue;
            }
            const isRepeated =
                !id && newGears.some((other) => isSameGear(gear, other.gear));
            if (isRepeated) continue;
            newGears.push({ gear, id });
            creates.push(gear);
        } catch (error) {
            if (!(error instanceof InvalidCell)) throw error;
            invalidRows.push({ index, data: row, reason: error.reason });
        }
    }

    return {
        creates,
        updates,
        /** In the file and in the library, without any difference */
        existingCount,
        invalidRows: invalidRows
            .sort((a, b) => a.index - b.index)
            .map((row) => ({ ...row, index: row.index + headerIndex })),
        unknownCategories: [...unknownCategories].map(([name, count]) => ({
            name,
            count,
        })),
        /** Titles of columns which were left out */
        unreadColumns,
    };
};
