/** Columns of the CSV, in order. New ones go last: older files still import. */
export const CSV_GEAR_COLUMNS = [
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

export type CsvInvalidReason =
    | 'LIMIT'
    | 'ROW_LENGTH'
    | 'NAME_EXISTS'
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
    | 'PRIVATE_NOTE_LENGTH';

export interface CsvGear {
    name: string;
    weight: number;
    category: string;
    description?: string;
    currency?: string;
    price?: number;
    acquiredDate?: string;
    brand?: string;
    purchasedFrom?: string;
    productUrl?: string;
    privateNote?: string;
}

export interface CsvGearRules {
    /** Everything a gear can be put in, with the name shown to the user */
    categories: { id: string; label: string }[];
    /** Fraction digits by currency code */
    currencyFractions: Record<string, number>;
    limit: {
        rows: number;
        name: number;
        minWeight: number;
        maxWeight: number;
        weightFractionDigits: number;
        description: number;
        brand: number;
        purchasedFrom: number;
        productUrl: number;
        privateNote: number;
    };
    isValidDate: (value: string) => boolean;
    normalizeProductUrl: (value: string) => string | undefined;
}

const round = (value: number, digits: number) =>
    Math.round(value * 10 ** digits) / 10 ** digits;

const toCategoryName = (value: string) => value.trim().toLowerCase();

/** `rows` without the header. `index` of an invalid row counts from there. */
export const parseCsvGearRows = (rows: string[][], rules: CsvGearRules) => {
    const { limit } = rules;
    const gears: CsvGear[] = [];
    const invalidRows: {
        index: number;
        data: string[];
        reason: CsvInvalidReason;
    }[] = [];
    const names = new Set<string>();
    const categoryByName = new Map(
        rules.categories.map(({ id, label }) => [toCategoryName(label), id]),
    );

    const parseRow = (row: string[]): CsvGear | CsvInvalidReason => {
        if (gears.length >= limit.rows) return 'LIMIT';
        // spreadsheets may add empty columns at the end
        if (
            row.length < MIN_COLUMNS ||
            row.slice(CSV_GEAR_COLUMNS.length).some((cell) => cell.trim())
        ) {
            return 'ROW_LENGTH';
        }
        const cells = Object.fromEntries(
            CSV_GEAR_COLUMNS.map((column, i) => [column, row[i] ?? '']),
        ) as Record<(typeof CSV_GEAR_COLUMNS)[number], string>;

        const { name, description, acquiredDate, privateNote } = cells;
        if (names.has(name)) return 'NAME_EXISTS';
        if (!name || name.length > limit.name) return 'NAME_LENGTH';

        const weight = round(Number(cells.weight), limit.weightFractionDigits);
        if (
            Number.isNaN(weight) ||
            weight < limit.minWeight ||
            weight > limit.maxWeight
        ) {
            return 'WEIGHT';
        }
        if (description.length > limit.description) {
            return 'DESCRIPTION_LENGTH';
        }

        let currency: string | undefined =
            cells.currency.trim().toUpperCase() || undefined;
        if (currency && !(currency in rules.currencyFractions)) {
            return 'CURRENCY';
        }
        let price: number | undefined = Number(cells.price);
        if (Number.isNaN(price) || price < 0) return 'PRICE';
        if (price && !currency) return 'PRICE_WITHOUT_CURRENCY';
        // one of the two is of no use without the other
        if (price && currency) {
            price = round(price, rules.currencyFractions[currency]!);
        } else {
            price = undefined;
            currency = undefined;
        }

        if (acquiredDate && !rules.isValidDate(acquiredDate)) {
            return 'ACQUIRED_DATE';
        }

        const brand = cells.brand.trim();
        if (brand.length > limit.brand) return 'BRAND_LENGTH';
        const purchasedFrom = cells.purchasedFrom.trim();
        if (purchasedFrom.length > limit.purchasedFrom) {
            return 'PURCHASED_FROM_LENGTH';
        }
        let productUrl: string | undefined;
        if (cells.productUrl.trim()) {
            productUrl = rules.normalizeProductUrl(cells.productUrl);
            if (!productUrl || productUrl.length > limit.productUrl) {
                return 'PRODUCT_URL';
            }
        }
        if (privateNote.length > limit.privateNote) {
            return 'PRIVATE_NOTE_LENGTH';
        }

        return {
            name,
            weight,
            category:
                categoryByName.get(toCategoryName(cells.category)) ?? 'others',
            description: description || undefined,
            currency,
            price,
            acquiredDate: acquiredDate || undefined,
            brand: brand || undefined,
            purchasedFrom: purchasedFrom || undefined,
            productUrl,
            privateNote: privateNote || undefined,
        };
    };

    rows.forEach((row, index) => {
        if (row.every((cell) => !cell.trim())) return;
        const result = parseRow(row);
        if (typeof result === 'string') {
            invalidRows.push({ index, data: row, reason: result });
        } else {
            names.add(result.name);
            gears.push(result);
        }
    });

    return { gears, invalidRows };
};
