import Papa from 'papaparse';
import { decodeCsv, toCsvRows } from './csv-gears';

/** Rows of the first sheet, the header first. The reader is only loaded here. */
const parseXlsxFile = async (file: File): Promise<string[][]> => {
    const { readSheet } = await import('read-excel-file/browser');
    return toCsvRows(await readSheet(file));
};

/** Rows of the file, the header first. Throws if its text can't be read. */
const parseCsvFile = async (file: File): Promise<string[][]> =>
    Papa.parse<string[]>(decodeCsv(await file.arrayBuffer())).data;

const supportsImage = async (imgSrc: string) => {
    return new Promise<boolean>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = imgSrc;
    });
};

export default {
    parseCsvFile,
    parseXlsxFile,
    supportsImage,
};
