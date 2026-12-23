import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import {
    GEAR_CATEGORIES,
    findGearCategory,
    resolveGearCategories,
} from '../shared/gear-categories';
import {
    LOGO_HORIZONTAL_DATA_URI,
    OG_CARD_LOCALE_MESSAGES,
    OgCardLocale,
} from '../shared/og-card-assets';

export type TripShareCardVariant = 'og' | 'story';

export interface RenderTripOgImageOptions {
    variant?: TripShareCardVariant;
    fetchExternalAssets?: boolean;
}

type SatoriFont = {
    name: string;
    data: ArrayBuffer | Buffer;
    weight: 400 | 700;
    style: 'normal';
};

type SatoriVNode = {
    type: string;
    props: Record<string, any>;
};

const CARD_DIMENSIONS: Record<
    TripShareCardVariant,
    { width: number; height: number }
> = {
    og: { width: 1200, height: 630 },
    // Reserved for future 9:16 social share cards
    story: { width: 1080, height: 1920 },
};

const CONSUMABLES_COLOR = '#ffffff';
const AVATAR_FETCH_TIMEOUT_MS = 4000;
const FONT_FETCH_TIMEOUT_MS = 5000;
const MAX_FONT_CACHE_ENTRIES = 50;
const LEGACY_SAFARI_UA =
    'Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1';

let cachedLatoFonts: SatoriFont[] | null = null;
const subsetFontCache = new Map<string, SatoriFont[]>();

const el = (
    type: string,
    style: Record<string, string | number | undefined>,
    children?: any,
    extraProps?: Record<string, any>,
): SatoriVNode => ({
    type,
    props: {
        ...extraProps,
        style,
        ...(children !== undefined ? { children } : {}),
    },
});

const getLatoFonts = (): SatoriFont[] => {
    if (cachedLatoFonts) {
        return cachedLatoFonts;
    }
    const regularPath =
        require.resolve('@fontsource/lato/files/lato-latin-400-normal.woff');
    const boldPath =
        require.resolve('@fontsource/lato/files/lato-latin-700-normal.woff');
    cachedLatoFonts = [
        {
            name: 'Lato',
            data: fs.readFileSync(regularPath),
            weight: 400,
            style: 'normal',
        },
        {
            name: 'Lato',
            data: fs.readFileSync(boldPath),
            weight: 700,
            style: 'normal',
        },
    ];
    return cachedLatoFonts;
};

const extractNonAsciiChars = (text: string): string => {
    const chars = new Set<string>();
    for (const ch of text) {
        if (ch.charCodeAt(0) > 0x7f) {
            chars.add(ch);
        }
    }
    return Array.from(chars).sort().join('');
};

const fetchWithTimeout = async (
    url: string,
    init: RequestInit,
    timeoutMs: number,
): Promise<Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...init, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
};

const loadCjkSubsetFonts = async (
    locale: OgCardLocale,
    text: string,
): Promise<SatoriFont[]> => {
    const uniqueNonAscii = extractNonAsciiChars(text);
    if (!uniqueNonAscii) {
        return [];
    }

    const family =
        locale === 'ja'
            ? 'Noto Sans JP'
            : locale === 'ko'
              ? 'Noto Sans KR'
              : 'Noto Sans TC';
    const cacheKey = `${family}:${uniqueNonAscii}`;
    const cached = subsetFontCache.get(cacheKey);
    if (cached) {
        return cached;
    }

    try {
        const cssUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
            family,
        )}:wght@400;700&text=${encodeURIComponent(uniqueNonAscii)}`;
        const cssRes = await fetchWithTimeout(
            cssUrl,
            { headers: { 'User-Agent': LEGACY_SAFARI_UA } },
            FONT_FETCH_TIMEOUT_MS,
        );
        if (!cssRes.ok) {
            throw new Error(`Google Fonts CSS responded ${cssRes.status}`);
        }
        const css = await cssRes.text();

        const fontEntries: Array<{ weight: 400 | 700; url: string }> = [];
        const faceBlocks = css.match(/@font-face\s*\{[^}]+\}/g) || [];
        for (const block of faceBlocks) {
            const weightMatch = block.match(/font-weight:\s*(400|700)/);
            const urlMatch = block.match(/url\((https?:[^)]+)\)/);
            if (weightMatch && urlMatch) {
                fontEntries.push({
                    weight: Number(weightMatch[1]) as 400 | 700,
                    url: urlMatch[1],
                });
            }
        }

        const loaded = (
            await Promise.all(
                fontEntries.map(async ({ weight, url }) => {
                    const res = await fetchWithTimeout(
                        url,
                        {},
                        FONT_FETCH_TIMEOUT_MS,
                    );
                    if (!res.ok) {
                        return null;
                    }
                    const arrayBuf = await res.arrayBuffer();
                    return {
                        name: family,
                        data: Buffer.from(arrayBuf),
                        weight,
                        style: 'normal' as const,
                    };
                }),
            )
        ).filter((f): f is NonNullable<typeof f> => f !== null);

        if (loaded.length > 0) {
            if (subsetFontCache.size >= MAX_FONT_CACHE_ENTRIES) {
                const oldestKey = subsetFontCache.keys().next().value;
                if (oldestKey) {
                    subsetFontCache.delete(oldestKey);
                }
            }
            subsetFontCache.set(cacheKey, loaded);
        }
        return loaded;
    } catch (err) {
        console.warn(
            '[renderTripOgImage] Failed to load CJK subset font:',
            err,
        );
        return [];
    }
};

const resolveLocale = (locale: unknown): OgCardLocale => {
    if (
        locale === 'zh-tw' ||
        locale === 'ja' ||
        locale === 'ko' ||
        locale === 'en'
    ) {
        return locale;
    }
    return 'en';
};

const roundTo = (value: number, decimals: number): number => {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
};

const formatWeight = (weight: number, locale: OgCardLocale): string => {
    const messages = OG_CARD_LOCALE_MESSAGES[locale];
    const roundedWeight = roundTo(Number(weight) || 0, 1);
    if (roundedWeight < 1000) {
        return messages.INFO_WEIGHT_GRAM.replace(
            '{weight}',
            String(roundedWeight),
        );
    }
    return messages.INFO_WEIGHT_KILOGRAM.replace(
        '{weight}',
        String(roundTo(roundedWeight / 1000, 2)),
    );
};

const getConsumableWeight = (consumable: Partial<Consumable>): number => {
    const unitWeight = Number(consumable?.weight) || 0;
    const quantity = Number(consumable?.quantity);
    return (
        unitWeight * (Number.isFinite(quantity) && quantity > 0 ? quantity : 1)
    );
};

const fetchAvatarDataUri = async (
    photoURL: string | undefined,
    fetchExternalAssets: boolean,
): Promise<string | null> => {
    if (!photoURL || !fetchExternalAssets) {
        return null;
    }
    try {
        const res = await fetchWithTimeout(
            photoURL,
            {},
            AVATAR_FETCH_TIMEOUT_MS,
        );
        if (!res.ok) {
            return null;
        }
        const raw = Buffer.from(await res.arrayBuffer());
        const png = await sharp(raw)
            .resize(152, 152, { fit: 'cover' })
            .png()
            .toBuffer();
        return `data:image/png;base64,${png.toString('base64')}`;
    } catch {
        return null;
    }
};

type WeightBarItem = {
    label: string;
    weight: number;
    color: string;
    addBorder?: boolean;
};

const computeTripWeights = (
    tripShare: Partial<TripShare>,
    locale: OgCardLocale,
) => {
    const messages = OG_CARD_LOCALE_MESSAGES[locale];
    const gears = Object.values(tripShare.gears || {});
    const wornGears = Object.values(tripShare.wornGears || {});
    const consumables = Object.values(tripShare.consumables || {});

    const categories = resolveGearCategories(tripShare.gearCategories);

    const categoryTotals: Record<string, number> = {};
    let computedBaseWeight = 0;

    for (const gear of gears) {
        if (!gear || typeof gear !== 'object') continue;
        const category =
            findGearCategory(categories, gear.category)?.id ?? 'others';
        const qty = Number(gear.quantity) || 1;
        const itemWeight = (Number(gear.weight) || 0) * qty;
        categoryTotals[category] = (categoryTotals[category] || 0) + itemWeight;
        computedBaseWeight += itemWeight;
    }

    const computedConsumablesWeight = consumables.reduce(
        (sum, c) => sum + getConsumableWeight(c),
        0,
    );
    const computedWornWeight = wornGears.reduce(
        (sum, g) => sum + (Number(g?.weight) || 0) * (Number(g?.quantity) || 1),
        0,
    );

    const baseWeight =
        typeof tripShare.baseWeight === 'number'
            ? tripShare.baseWeight
            : computedBaseWeight;
    const consumablesWeight =
        typeof tripShare.consumablesWeight === 'number'
            ? tripShare.consumablesWeight
            : computedConsumablesWeight;
    const packWeight =
        typeof tripShare.packWeight === 'number'
            ? tripShare.packWeight
            : baseWeight + consumablesWeight;
    const wornWeight =
        typeof tripShare.wornWeight === 'number'
            ? tripShare.wornWeight
            : computedWornWeight;

    const items: WeightBarItem[] = Object.entries(categoryTotals)
        .filter(([, weight]) => weight > 0)
        .map(([id, weight]) => {
            const category = findGearCategory(categories, id);
            return {
                label:
                    category?.name ||
                    messages[`GEAR_CATEGORY_${id.toUpperCase()}`] ||
                    messages.GEAR_CATEGORY_OTHERS,
                weight,
                color: category?.color ?? GEAR_CATEGORIES.others.color,
            };
        });

    if (consumablesWeight > 0) {
        items.push({
            label: messages.LABEL_CONSUMABLES,
            weight: consumablesWeight,
            color: CONSUMABLES_COLOR,
            addBorder: true,
        });
    }

    items.sort((a, b) => b.weight - a.weight);

    return {
        baseWeight,
        consumablesWeight,
        packWeight,
        wornWeight,
        hasWornGears: wornGears.length > 0,
        items,
    };
};

const buildOgLayout = (params: {
    title: string;
    ownerDisplayName: string;
    avatarDataUri: string | null;
    locale: OgCardLocale;
    fontFamily: string;
    weights: ReturnType<typeof computeTripWeights>;
}): SatoriVNode => {
    const {
        title,
        ownerDisplayName,
        avatarDataUri,
        locale,
        fontFamily,
        weights,
    } = params;
    const messages = OG_CARD_LOCALE_MESSAGES[locale];
    const items = weights.items;
    const totalBarWeight = items.reduce((sum, item) => sum + item.weight, 0);
    const maxItemWeight = Math.max(...items.map((item) => item.weight), 0);

    // Compact row spacing when many categories are present so all rows fit cleanly
    const isDense = items.length > 8;
    // more rows than the default categories can have
    const isExtraDense = items.length > 12;
    const barRowFontSize = isExtraDense ? 14 : isDense ? 16 : 18;
    const barRowGap = isExtraDense ? 2 : isDense ? 6 : 10;

    const getBarWidth = (weight: number): number => {
        if (items.length <= 1 || totalBarWeight === 0 || maxItemWeight === 0) {
            return 140;
        }
        return Math.max(8, Math.round((weight / maxItemWeight) * 160));
    };

    const ownerInitial = (ownerDisplayName.trim()[0] || 'E').toUpperCase();

    const avatarNode = avatarDataUri
        ? el(
              'img',
              {
                  width: 76,
                  height: 76,
                  borderRadius: '9999px',
                  objectFit: 'cover',
              },
              undefined,
              { src: avatarDataUri },
          )
        : el(
              'div',
              {
                  width: 76,
                  height: 76,
                  borderRadius: '9999px',
                  backgroundColor: '#9d8b73',
                  color: '#ffffff',
                  fontSize: 34,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
              },
              ownerInitial,
          );

    const chartRows = items.map((item) => {
        const pct = Math.round(
            (totalBarWeight > 0 ? item.weight / totalBarWeight : 0) * 100,
        );
        return el(
            'div',
            {
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                fontSize: barRowFontSize,
                color: '#333333',
            },
            [
                el('div', {
                    width: getBarWidth(item.weight),
                    height: 14,
                    borderRadius: 3,
                    backgroundColor: item.color,
                    border: item.addBorder ? '1px solid #999999' : undefined,
                    flexShrink: 0,
                }),
                el(
                    'div',
                    {
                        display: 'flex',
                        flexShrink: 0,
                        maxWidth: 190,
                        overflow: 'hidden',
                        whiteSpace: 'nowrap',
                        textOverflow: 'ellipsis',
                    },
                    item.label,
                ),
                el('div', {
                    flexGrow: 1,
                    height: 1,
                    borderBottom: '1px dashed #d5cdc3',
                    marginLeft: 4,
                    marginRight: 4,
                }),
                el(
                    'div',
                    {
                        display: 'flex',
                        flexShrink: 0,
                        fontWeight: 400,
                    },
                    formatWeight(item.weight, locale),
                ),
                el(
                    'div',
                    {
                        display: 'flex',
                        justifyContent: 'flex-end',
                        width: 48,
                        flexShrink: 0,
                        color: '#666666',
                    },
                    `${pct}%`,
                ),
            ],
        );
    });

    const summaryCardRow = (
        label: string,
        value: string,
        borderRadiusStyle: Record<string, number>,
    ) =>
        el(
            'div',
            {
                display: 'flex',
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#f5f5f5',
                padding: isExtraDense ? '6px 18px' : '10px 18px',
                fontSize: 18,
                color: '#333333',
                ...borderRadiusStyle,
            },
            [
                el('div', { display: 'flex' }, label),
                el('div', { display: 'flex', fontWeight: 700 }, value),
            ],
        );

    return el(
        'div',
        {
            width: 1200,
            height: 630,
            display: 'flex',
            flexDirection: 'row',
            backgroundColor: '#ffffff',
            fontFamily,
        },
        [
            // Left panel: Logo, Trip Title, Owner
            el(
                'div',
                {
                    width: 540,
                    height: 630,
                    backgroundColor: '#eeebe7',
                    padding: '48px 44px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: 36,
                },
                [
                    el('img', { width: 347, height: 60 }, undefined, {
                        src: LOGO_HORIZONTAL_DATA_URI,
                    }),
                    el(
                        'div',
                        {
                            display: 'flex',
                            fontSize: 50,
                            fontWeight: 700,
                            lineHeight: 1.2,
                            color: '#333333',
                            maxHeight: 200,
                            overflow: 'hidden',
                        },
                        title || 'Everygram Trip',
                    ),
                    el(
                        'div',
                        {
                            display: 'flex',
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 20,
                        },
                        [
                            avatarNode,
                            el(
                                'div',
                                {
                                    display: 'flex',
                                    fontSize: 34,
                                    color: '#333333',
                                    overflow: 'hidden',
                                },
                                ownerDisplayName || 'Everygram',
                            ),
                        ],
                    ),
                ],
            ),
            // Right panel: TripWeightInfo
            el(
                'div',
                {
                    width: 660,
                    height: 630,
                    backgroundColor: '#ffffff',
                    padding: isExtraDense ? '20px 44px' : '32px 44px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    gap: isExtraDense ? 8 : isDense ? 12 : 18,
                },
                [
                    // Pack weight header
                    el(
                        'div',
                        {
                            display: 'flex',
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: 26,
                            fontWeight: 700,
                            color: '#333333',
                        },
                        [
                            el(
                                'div',
                                { display: 'flex' },
                                messages.LABEL_PACK_WEIGHT,
                            ),
                            el(
                                'div',
                                { display: 'flex' },
                                formatWeight(weights.packWeight, locale),
                            ),
                        ],
                    ),
                    // Category bars
                    ...(chartRows.length > 0
                        ? [
                              el(
                                  'div',
                                  {
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: barRowGap,
                                  },
                                  chartRows,
                              ),
                          ]
                        : []),
                    // Base + Consumables summary cards
                    el(
                        'div',
                        {
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 4,
                        },
                        [
                            summaryCardRow(
                                messages.LABEL_BASE_WEIGHT,
                                formatWeight(weights.baseWeight, locale),
                                {
                                    borderTopLeftRadius: 8,
                                    borderTopRightRadius: 8,
                                },
                            ),
                            summaryCardRow(
                                messages.LABEL_CONSUMABLES,
                                formatWeight(weights.consumablesWeight, locale),
                                {
                                    borderBottomLeftRadius: 8,
                                    borderBottomRightRadius: 8,
                                },
                            ),
                        ],
                    ),
                    // Worn gears summary card (optional)
                    ...(weights.hasWornGears
                        ? [
                              el(
                                  'div',
                                  {
                                      display: 'flex',
                                      flexDirection: 'column',
                                      paddingTop: isExtraDense ? 8 : 12,
                                      borderTop: '1px solid #e8e8e8',
                                  },
                                  [
                                      summaryCardRow(
                                          messages.LABEL_WORN_GEARS,
                                          formatWeight(
                                              weights.wornWeight,
                                              locale,
                                          ),
                                          {
                                              borderTopLeftRadius: 8,
                                              borderTopRightRadius: 8,
                                              borderBottomLeftRadius: 8,
                                              borderBottomRightRadius: 8,
                                          },
                                      ),
                                  ],
                              ),
                          ]
                        : []),
                ],
            ),
        ],
    );
};

/**
 * Renders a trip share card image (1200x630 OG image by default) using Satori + Resvg + Sharp.
 */
export const renderTripOgImage = async (
    tripShare: Partial<TripShare>,
    options: RenderTripOgImageOptions = {},
): Promise<Buffer> => {
    const variant: TripShareCardVariant = options.variant || 'og';
    const fetchExternalAssets = options.fetchExternalAssets !== false;
    const dimensions = CARD_DIMENSIONS[variant];

    const locale = resolveLocale(tripShare.locale);
    const title = typeof tripShare.title === 'string' ? tripShare.title : '';
    const ownerDisplayName =
        typeof tripShare.owner?.displayName === 'string'
            ? tripShare.owner.displayName
            : '';
    const weights = computeTripWeights(tripShare, locale);

    const allRenderedText = [
        title,
        ownerDisplayName,
        ...weights.items.map((item) => item.label),
        ...Object.values(OG_CARD_LOCALE_MESSAGES[locale]),
    ].join('');

    const [cjkFonts, avatarDataUri] = await Promise.all([
        fetchExternalAssets
            ? loadCjkSubsetFonts(locale, allRenderedText)
            : Promise.resolve([]),
        fetchAvatarDataUri(tripShare.owner?.photoURL, fetchExternalAssets),
    ]);

    const fonts = [...getLatoFonts(), ...cjkFonts];
    const fontFamily =
        cjkFonts.length > 0 ? `Lato, ${cjkFonts[0].name}` : 'Lato';

    const vnode = buildOgLayout({
        title,
        ownerDisplayName,
        avatarDataUri,
        locale,
        fontFamily,
        weights,
    });

    const { default: satori } = await import('satori');
    const svg = await satori(vnode as any, {
        width: dimensions.width,
        height: dimensions.height,
        fonts,
    });

    const resvg = new Resvg(svg, {
        fitTo: { mode: 'width', value: dimensions.width },
    });
    const pngBuffer = resvg.render().asPng();

    return sharp(pngBuffer).jpeg({ quality: 82 }).toBuffer();
};
