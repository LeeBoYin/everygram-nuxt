/** Draws the share image of a trip photo: the preview is the exported file */
import { drawBackdrop } from './share-backdrop';
import {
    CARD_WIDTH,
    INSIDE_LABEL_HEIGHT,
    LIST_COLUMN_WIDTH,
    getCardContent,
    getCardFooter,
    getCardHeight,
    getLinesPhoto,
    layoutInside,
    layoutList,
    placeLogo,
    wrapLabel,
    type ShareAnchor,
    type ShareFormat,
    type ShareLayout,
    type ShareRect,
} from './share-image-layout';

/** `detail` is the smaller text, empty if not shown */
export type ShareCardTag = ShareAnchor & { name: string; detail: string };

/** `photo`: the photo itself, blurred. Not for the original format */
export type ShareTheme = 'light' | 'dark' | 'photo';

export type ShareCard = {
    format: ShareFormat;
    layout: ShareLayout;
    theme: ShareTheme;
    /** Empty if not shown */
    title: string;
    tags: ShareCardTag[];
    hiddenTags: ShareAnchor[];
};

/** In card pixels, for the buttons on top of the canvas */
export type ShareGeometry = {
    width: number;
    height: number;
    hits: { id: string; rect: ShareRect }[];
    hidden: { id: string; x: number; y: number }[];
};

export const SHARE_COLORS: Record<
    ShareTheme,
    {
        ink: string;
        muted: string;
        background: string;
        /** Behind the text on the photo */
        pill: string;
        pillMuted: string;
        /** The dots and the edge of the lines: nothing shines through */
        marker: string;
        /** The lines, the edge of the dots and their numbers */
        line: string;
    }
> = {
    light: {
        ink: '#2b2622',
        muted: '#665f58',
        background: '#f7f6f3',
        pill: '#ffffff',
        pillMuted: '#665f58',
        marker: '#ffffff',
        line: '#3d3630',
    },
    dark: {
        ink: '#f2efe9',
        muted: '#c2bbb2',
        background: '#1b1917',
        pill: 'rgb(61 54 48 / 0.75)',
        pillMuted: '#f0ede8',
        marker: '#3d3630',
        line: '#f2efe9',
    },
    photo: {
        ink: '#ffffff',
        muted: '#e6e2dc',
        background: '#1b1917',
        pill: 'rgb(61 54 48 / 0.75)',
        pillMuted: '#f0ede8',
        marker: '#3d3630',
        line: '#ffffff',
    },
};

const FONT =
    "-apple-system, BlinkMacSystemFont, 'PingFang TC', 'Noto Sans TC', sans-serif";
const INSIDE_NAME_MAX_WIDTH = 420;
// a longer name takes two lines
const INSIDE_LABEL_MAX_WIDTH = 290;
const INSIDE_LINE_HEIGHT = 34;
const INSIDE_DETAIL_MAX_WIDTH = 260;
const LIST_DETAIL_MAX_WIDTH = 190;

export const drawShareImage = (
    canvas: HTMLCanvasElement,
    card: ShareCard,
    photo: HTMLImageElement,
    logo: HTMLImageElement,
): ShareGeometry => {
    const { format, tags } = card;
    const isOriginal = format === 'original';
    const ratio = photo.naturalHeight / photo.naturalWidth;
    const height = getCardHeight(format, ratio);
    // the original keeps the size of the photo
    canvas.width = isOriginal ? photo.naturalWidth : CARD_WIDTH;
    canvas.height = isOriginal ? photo.naturalHeight : height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not supported');
    context.setTransform(
        canvas.width / CARD_WIDTH,
        0,
        0,
        canvas.height / height,
        0,
        0,
    );
    const colors = SHARE_COLORS[card.theme];

    const setFont = (size: number, weight = 400) =>
        (context.font = `${weight} ${size}px ${FONT}`);
    const measure = (text: string, size: number, weight = 400) => {
        setFont(size, weight);
        return context.measureText(text).width;
    };
    /** Cut with "…" if wider than `maxWidth` */
    const fit = (
        text: string,
        maxWidth: number,
        size: number,
        weight = 400,
    ) => {
        if (measure(text, size, weight) <= maxWidth) return text;
        const characters = Array.from(text);
        while (
            characters.length &&
            measure(`${characters.join('')}…`, size, weight) > maxWidth
        ) {
            characters.pop();
        }
        return `${characters.join('')}…`;
    };
    const write = (
        text: string,
        x: number,
        y: number,
        size: number,
        color: string,
        { weight = 400, align = 'left' as CanvasTextAlign } = {},
    ) => {
        setFont(size, weight);
        context.fillStyle = color;
        context.textAlign = align;
        context.fillText(text, x, y);
    };
    const circle = (
        x: number,
        y: number,
        radius: number,
        lineWidth: number,
        fill = colors.marker,
    ) => {
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fillStyle = fill;
        context.fill();
        context.strokeStyle = colors.line;
        context.lineWidth = lineWidth;
        context.stroke();
    };
    /** A line with a halo, to be seen on any photo */
    const lead = (points: (readonly [number, number])[]) => {
        context.beginPath();
        points.forEach(([x, y], index) =>
            index ? context.lineTo(x, y) : context.moveTo(x, y),
        );
        context.lineJoin = 'round';
        context.strokeStyle = colors.marker;
        context.lineWidth = 9;
        context.globalAlpha = 0.7;
        context.stroke();
        context.globalAlpha = 1;
        context.strokeStyle = colors.line;
        context.lineWidth = 3;
        context.stroke();
    };
    const drawPhoto = ({ x, y, w, h }: ShareRect) =>
        context.drawImage(photo, x, y, w, h);
    const drawLogo = ({ x, y, w, h }: ShareRect) =>
        context.drawImage(logo, x, y, w, h);
    const hiddenOn = (rect: ShareRect) =>
        card.hiddenTags.map(({ id, x, y }) => ({
            id,
            x: rect.x + x * rect.w,
            y: rect.y + y * rect.h,
        }));

    context.textBaseline = 'alphabetic';
    context.fillStyle = colors.background;
    context.fillRect(0, 0, CARD_WIDTH, height);
    if (card.theme === 'photo') {
        drawBackdrop(context, photo, CARD_WIDTH, height);
    }
    const geometry: ShareGeometry = {
        width: CARD_WIDTH,
        height,
        hits: [],
        hidden: [],
    };

    /** Next to their items on the photo, connected with a line */
    const drawLabels = (photoRect: ShareRect, logoOnPhoto?: ShareRect) => {
        const texts = new Map(
            tags.map((tag) => {
                const detail = fit(tag.detail, INSIDE_DETAIL_MAX_WIDTH, 25);
                const extra = detail ? measure(detail, 25) + 12 : 0;
                const widthOf = (lines: string[]) =>
                    Math.max(
                        ...lines.map(
                            (line, k) =>
                                measure(line, 27, 500) +
                                (k === lines.length - 1 ? extra : 0),
                        ),
                    );
                const lines = wrapLabel(
                    tag.name,
                    INSIDE_LABEL_MAX_WIDTH,
                    widthOf,
                ).map((line) => fit(line, INSIDE_NAME_MAX_WIDTH, 27, 500));
                return [tag.id, { lines, detail, width: widthOf(lines) + 36 }];
            }),
        );
        const placed = layoutInside(
            tags.map((tag) => {
                const { lines, width } = texts.get(tag.id)!;
                return {
                    ...tag,
                    width,
                    height:
                        INSIDE_LABEL_HEIGHT +
                        (lines.length - 1) * INSIDE_LINE_HEIGHT,
                };
            }),
            [...tags, ...card.hiddenTags],
            { width: photoRect.w, height: photoRect.h },
            logoOnPhoto,
        );
        // from the photo to the card
        const labels = placed.map(({ id, dot, end, rect }) => ({
            id,
            dot: [photoRect.x + dot[0], photoRect.y + dot[1]] as const,
            end: [photoRect.x + end[0], photoRect.y + end[1]] as const,
            rect: { ...rect, x: photoRect.x + rect.x, y: photoRect.y + rect.y },
        }));
        labels.forEach(({ dot, end }) => lead([dot, end]));
        labels.forEach(({ dot }) => circle(...dot, 11, 4));
        for (const { id, rect } of labels) {
            const { lines, detail } = texts.get(id)!;
            context.beginPath();
            context.roundRect(rect.x, rect.y, rect.w, rect.h, 24);
            context.fillStyle = colors.pill;
            context.fill();
            lines.forEach((line, k) =>
                write(
                    line,
                    rect.x + 18,
                    rect.y + 34 + k * INSIDE_LINE_HEIGHT,
                    27,
                    colors.ink,
                    { weight: 500 },
                ),
            );
            const last = lines[lines.length - 1]!;
            write(
                detail,
                rect.x + 18 + measure(last, 27, 500) + 12,
                rect.y + 34 + (lines.length - 1) * INSIDE_LINE_HEIGHT,
                25,
                colors.pillMuted,
            );
            geometry.hits.push({ id, rect });
        }
    };

    if (format === 'original') {
        const full = { x: 0, y: 0, w: CARD_WIDTH, h: height };
        drawPhoto(full);
        geometry.hidden = hiddenOn(full);
        const all = [...tags, ...card.hiddenTags];
        const logoPill = placeLogo(all, { width: CARD_WIDTH, height });
        drawLabels(full, logoPill);
        context.beginPath();
        context.roundRect(
            logoPill.x,
            logoPill.y,
            logoPill.w,
            logoPill.h,
            logoPill.h / 2,
        );
        context.fillStyle = colors.pill;
        context.fill();
        drawLogo({
            x: logoPill.x + (logoPill.w - 197) / 2,
            y: logoPill.y + 13,
            w: 197,
            h: 34,
        });
        return geometry;
    }

    const content = getCardContent(format, !!card.title, card.layout);
    const drawFooter = (contentEnd: number) => {
        const footer = getCardFooter(height, !!card.title, contentEnd);
        if (card.title) {
            write(
                fit(card.title, CARD_WIDTH - 120, 44, 600),
                CARD_WIDTH / 2,
                footer.titleY,
                44,
                colors.ink,
                { weight: 600, align: 'center' },
            );
        }
        drawLogo(footer.logo);
    };

    if (card.layout === 'lines') {
        const photoRect = getLinesPhoto(ratio, content);
        drawPhoto(photoRect);
        geometry.hidden = hiddenOn(photoRect);
        drawLabels(photoRect);
        drawFooter(photoRect.y + photoRect.h);
        return geometry;
    }

    const layout = layoutList(tags, ratio, content);
    drawPhoto(layout.photo);
    drawFooter(layout.end);
    geometry.hidden = hiddenOn(layout.photo);
    for (const { id, number, marker, row } of layout.entries) {
        const tag = tags.find((item) => item.id === id)!;
        circle(...marker, 24, 3, colors.pill);
        write(`${number}`, marker[0], marker[1] + 10, 27, colors.line, {
            weight: 600,
            align: 'center',
        });
        const [x, y] = row;
        write(`${number}`, x, y, 28, colors.muted);
        const detail = fit(tag.detail, LIST_DETAIL_MAX_WIDTH, 28);
        write(detail, x + LIST_COLUMN_WIDTH, y, 28, colors.muted, {
            align: 'right',
        });
        const nameWidth =
            LIST_COLUMN_WIDTH - 46 - (detail ? measure(detail, 28) + 16 : 0);
        write(fit(tag.name, nameWidth, 32, 500), x + 46, y, 32, colors.ink, {
            weight: 500,
        });
        geometry.hits.push({
            id,
            rect: { x: x - 10, y: y - 38, w: LIST_COLUMN_WIDTH + 20, h: 54 },
        });
    }
    return geometry;
};
