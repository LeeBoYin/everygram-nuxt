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
    layoutMoved,
    layoutList,
    placeLogo,
    wrapLabel,
    type ShareAnchor,
    type ShareFormat,
    type ShareLayout,
    type ShareMoves,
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
    /** Not set: every label is placed automatically */
    moves?: ShareMoves;
    /** While the user drags something */
    isMoving?: boolean;
};

/** In card pixels, for the buttons on top of the canvas */
export type ShareGeometry = {
    width: number;
    height: number;
    hits: { id: string; rect: ShareRect }[];
    hidden: { id: string; x: number; y: number }[];
    photo: ShareRect;
    dots: { id: string; x: number; y: number; radius: number }[];
    /** The rows of a list stay where they are */
    hasMovableLabels: boolean;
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
const DOT_RADIUS = 11;
const NUMBER_RADIUS = 24;
/** How far a moved label may stick out of the photo, on a card with a margin */
const LABEL_OVERHANG = 40;
const EDGE = 16;

/** The last one of a photo: too slow to make again for every step of a drag */
const backdrops = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
const getBackdrop = (
    photo: HTMLImageElement,
    width: number,
    height: number,
) => {
    const last = backdrops.get(photo);
    if (last?.width === width && last.height === height) return last;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not supported');
    context.fillStyle = SHARE_COLORS.photo.background;
    context.fillRect(0, 0, width, height);
    drawBackdrop(context, photo, width, height);
    backdrops.set(photo, canvas);
    return canvas;
};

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
        context.drawImage(getBackdrop(photo, CARD_WIDTH, height), 0, 0);
    }
    const geometry: ShareGeometry = {
        width: CARD_WIDTH,
        height,
        hits: [],
        hidden: [],
        photo: { x: 0, y: 0, w: CARD_WIDTH, h: height },
        dots: [],
        hasMovableLabels: isOriginal || card.layout === 'lines',
    };

    /** Next to their items on the photo, connected with a line */
    const drawLabels = (
        photoRect: ShareRect,
        /** Where a moved label can be */
        bounds: ShareRect,
        logoOnPhoto?: ShareRect,
    ) => {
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
        const sized = tags.map((tag) => {
            const { lines, width } = texts.get(tag.id)!;
            return {
                ...tag,
                width,
                height:
                    INSIDE_LABEL_HEIGHT +
                    (lines.length - 1) * INSIDE_LINE_HEIGHT,
            };
        });
        const all = [...tags, ...card.hiddenTags];
        const { moves } = card;
        // also for a label that was hidden while the others were moved
        const automatic =
            moves && tags.every(({ id }) => moves.labels[id])
                ? []
                : layoutInside(
                      sized,
                      all,
                      { width: photoRect.w, height: photoRect.h },
                      logoOnPhoto,
                  );
        const toPhoto = ({ x, y }: { x: number; y: number }) =>
            [x * photoRect.w, y * photoRect.h] as [number, number];
        const placed = moves
            ? layoutMoved(
                  sized.map((tag) => {
                      const { id, width: w, height: h } = tag;
                      const center = moves.labels[id];
                      const rect = automatic.find((l) => l.id === id)?.rect;
                      return {
                          id,
                          dot: toPhoto(tag),
                          center: center
                              ? toPhoto({ x: center[0], y: center[1] })
                              : [rect!.x + rect!.w / 2, rect!.y + rect!.h / 2],
                          w,
                          h,
                      };
                  }),
                  {
                      bounds: {
                          ...bounds,
                          x: bounds.x - photoRect.x,
                          y: bounds.y - photoRect.y,
                      },
                      dots: all.map((tag) => ({
                          point: toPhoto(tag),
                          isMoved: !!tag.origin,
                      })),
                      fixed: moves.fixed,
                      isMoving: !!card.isMoving,
                  },
              )
            : automatic;
        // from the photo to the card
        const labels = placed.map(({ id, dot, end, rect }) => ({
            id,
            dot: [photoRect.x + dot[0], photoRect.y + dot[1]] as const,
            end: [photoRect.x + end[0], photoRect.y + end[1]] as const,
            rect: { ...rect, x: photoRect.x + rect.x, y: photoRect.y + rect.y },
        }));
        labels.forEach(({ dot, end }) => lead([dot, end]));
        labels.forEach(({ id, dot }) => {
            circle(...dot, DOT_RADIUS, 4);
            geometry.dots.push({
                id,
                x: dot[0],
                y: dot[1],
                radius: DOT_RADIUS,
            });
        });
        geometry.hits.push(...labels.map(({ id, rect }) => ({ id, rect })));
        // the one that is dragged is on top
        const isOnTop = ({ id }: { id: string }) => id === moves?.fixed;
        for (const { id, rect } of [
            ...labels.filter((label) => !isOnTop(label)),
            ...labels.filter(isOnTop),
        ]) {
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
        }
    };

    if (format === 'original') {
        const full = { x: 0, y: 0, w: CARD_WIDTH, h: height };
        drawPhoto(full);
        geometry.hidden = hiddenOn(full);
        const all = [...tags, ...card.hiddenTags];
        const size = { width: CARD_WIDTH, height };
        // a label at the edge of the photo would be cut off
        const inside = {
            x: EDGE,
            y: EDGE,
            w: CARD_WIDTH - EDGE * 2,
            h: height - EDGE * 2,
        };
        drawLabels(full, inside, placeLogo(all, size));
        // makes room for moved labels, but not while one is dragged over it
        const logoPill = placeLogo(
            all,
            size,
            card.moves &&
                geometry.hits
                    .filter(
                        ({ id }) => !card.isMoving || id !== card.moves?.fixed,
                    )
                    .map(({ rect }) => rect),
        );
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
        return card.title ? footer.titleY - 38 : footer.logo.y;
    };

    if (card.layout === 'lines') {
        const photoRect = getLinesPhoto(ratio, content);
        drawPhoto(photoRect);
        geometry.hidden = hiddenOn(photoRect);
        geometry.photo = photoRect;
        const footerTop = drawFooter(photoRect.y + photoRect.h);
        const left = Math.max(EDGE, photoRect.x - LABEL_OVERHANG);
        const top = photoRect.y - LABEL_OVERHANG;
        drawLabels(photoRect, {
            x: left,
            y: top,
            w: CARD_WIDTH - left * 2,
            h:
                Math.min(
                    photoRect.y + photoRect.h + LABEL_OVERHANG,
                    footerTop - 12,
                ) - top,
        });
        return geometry;
    }

    const layout = layoutList(tags, ratio, content);
    drawPhoto(layout.photo);
    drawFooter(layout.end);
    geometry.hidden = hiddenOn(layout.photo);
    geometry.photo = layout.photo;
    for (const { id, number, marker, row } of layout.entries) {
        const tag = tags.find((item) => item.id === id)!;
        circle(...marker, NUMBER_RADIUS, 3, colors.pill);
        geometry.dots.push({
            id,
            x: marker[0],
            y: marker[1],
            radius: NUMBER_RADIUS,
        });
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
