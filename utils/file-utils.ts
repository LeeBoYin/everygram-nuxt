import { decodeCsv, toCsvRows } from './csv-gears';

/** Rows of the first sheet, the header first. The reader is only loaded here. */
const parseXlsxFile = async (file: File): Promise<string[][]> => {
    const { readSheet } = await import('read-excel-file/browser');
    return toCsvRows(await readSheet(file));
};

/** Rows of the file, the header first. Throws if its text can't be read. */
const parseCsvFile = async (file: File): Promise<string[][]> => {
    const { default: Papa } = await import('papaparse');
    return Papa.parse<string[]>(decodeCsv(await file.arrayBuffer())).data;
};

const downloadCsv = (filename: string, csv: string) => {
    // the mark at the start makes Excel read the file as UTF-8
    const url = URL.createObjectURL(
        new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
};

const supportsImage = async (imgSrc: string) => {
    return new Promise<boolean>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = imgSrc;
    });
};

export default {
    downloadCsv,
    parseCsvFile,
    parseXlsxFile,
    supportsImage,
};
