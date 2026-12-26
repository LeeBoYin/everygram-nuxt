const LETTERS: Record<string, string> = {
    ø: 'o',
    æ: 'ae',
    œ: 'oe',
    ß: 'ss',
    ł: 'l',
    đ: 'd',
};

/**
 * For searching: ignores case, full width forms and accents, so `a` finds `ä`.
 * Other marks stay, e.g. the dakuten of Japanese.
 */
export const toSearchText = (value: string): string =>
    value
        .normalize('NFKC')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .normalize('NFC')
        .replace(/[øæœßłđ]/g, (letter) => LETTERS[letter]!);
