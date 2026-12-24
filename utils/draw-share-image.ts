/** Draws the share image of a trip photo: the preview is the exported file */
import {
    CARD_WIDTH,
    INSIDE_LABEL_HEIGHT,
    LIST_COLUMN_WIDTH,
    getCardFrame,
    getCardHeight,
    layoutInside,
    layoutLines,
    layoutList,
    placeLogo,
    type ShareAnchor,
    type ShareFormat,
    type ShareLayout,
    type ShareRect,
} from './share-image-layout';

export type ShareCardTag = ShareAnchor & { name: string; weightText: string };

export type ShareCard = {
    format: ShareFormat;
    layout: ShareLayout;
    isDark: boolean;
    /** Empty if not shown */
    title: string;
    totalText: string;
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

export const SHARE_COLORS = {
    light: {
        ink: '#2b2622',
        muted: '#665f58',
        background: '#f7f6f3',
        pill: '#ffffff',
    },
    dark: {
        ink: '#f2efe9',
        muted: '#c2bbb2',
        background: '#1b1917',
        pill: '#1b1917',
    },
};

const FONT =
    "-apple-system, BlinkMacSystemFont, 'PingFang TC', 'Noto Sans TC', sans-serif";
const INSIDE_NAME_MAX_WIDTH = 420;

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
    const colors = SHARE_COLORS[card.isDark ? 'dark' : 'light'];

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
    ) => {
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fillStyle = colors.pill;
        context.fill();
        context.strokeStyle = colors.ink;
        context.lineWidth = lineWidth;
        context.stroke();
    };
    /** A line with a halo, to be seen on any photo */
    const lead = (points: [number, number][]) => {
        context.beginPath();
        points.forEach(([x, y], index) =>
            index ? context.lineTo(x, y) : context.moveTo(x, y),
        );
        context.lineJoin = 'round';
        context.strokeStyle = colors.pill;
        context.lineWidth = 9;
        context.globalAlpha = 0.7;
        context.stroke();
        context.globalAlpha = 1;
        context.strokeStyle = colors.ink;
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
    const geometry: ShareGeometry = {
        width: CARD_WIDTH,
        height,
        hits: [],
        hidden: [],
    };

    if (format === 'original') {
        const full = { x: 0, y: 0, w: CARD_WIDTH, h: height };
        drawPhoto(full);
        geometry.hidden = hiddenOn(full);
        const all = [...tags, ...card.hiddenTags];
        const size = { width: CARD_WIDTH, height };
        const logoPill = placeLogo(all, size);
        const texts = new Map(
            tags.map((tag) => [
                tag.id,
                {
                    name: fit(tag.name, INSIDE_NAME_MAX_WIDTH, 27, 500),
                    weight: tag.weightText,
                },
            ]),
        );
        const labels = layoutInside(
            tags.map((tag) => {
                const { name, weight } = texts.get(tag.id)!;
                return {
                    ...tag,
                    width: measure(name, 27, 500) + measure(weight, 25) + 48,
                };
            }),
            all,
            size,
            logoPill,
        );
        labels.forEach(({ dot, end }) => lead([dot, end]));
        labels.forEach(({ dot }) => circle(...dot, 11, 4));
        for (const { id, rect } of labels) {
            const { name, weight } = texts.get(id)!;
            context.beginPath();
            context.roundRect(rect.x, rect.y, rect.w, rect.h, rect.h / 2);
            context.fillStyle = colors.pill;
            context.fill();
            const baseline = rect.y + INSIDE_LABEL_HEIGHT - 14;
            write(name, rect.x + 18, baseline, 27, colors.ink, { weight: 500 });
            write(weight, rect.x + rect.w - 18, baseline, 25, colors.muted, {
                align: 'right',
            });
            geometry.hits.push({ id, rect });
        }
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

    const frame = getCardFrame(format, !!(card.title || card.totalText));
    const { header } = frame;
    let titleWidth = CARD_WIDTH - header.x * 2;
    if (card.totalText) {
        titleWidth -= measure(card.totalText, 38) + 40;
        write(
            card.totalText,
            card.title ? CARD_WIDTH - header.x : header.x,
            header.y - 2,
            38,
            colors.muted,
            { align: card.title ? 'right' : 'left' },
        );
    }
    if (card.title) {
        write(
            fit(card.title, titleWidth, 50, 600),
            header.x,
            header.y,
            50,
            colors.ink,
            { weight: 600 },
        );
    }
    drawLogo(frame.logo);

    if (card.layout === 'lines') {
        const layout = layoutLines(tags, ratio, frame.content);
        drawPhoto(layout.photo);
        geometry.hidden = hiddenOn(layout.photo);
        layout.labels.forEach(({ line }) => lead(line));
        layout.labels.forEach(({ dot }) => circle(...dot, 11, 4));
        for (const label of layout.labels) {
            const tag = tags.find(({ id }) => id === label.id)!;
            const align = label.isRight ? 'left' : 'right';
            write(
                fit(tag.name, label.maxWidth, 32, 500),
                label.textX,
                label.y + 4,
                32,
                colors.ink,
                { weight: 500, align },
            );
            write(tag.weightText, label.textX, label.y + 40, 28, colors.muted, {
                align,
            });
            const x = label.isRight ? label.textX - 8 : 12;
            geometry.hits.push({
                id: label.id,
                rect: { x, y: label.y - 34, w: label.maxWidth + 8, h: 78 },
            });
        }
        return geometry;
    }

    const layout = layoutList(tags, ratio, frame.content);
    drawPhoto(layout.photo);
    geometry.hidden = hiddenOn(layout.photo);
    for (const { id, number, marker, row } of layout.entries) {
        const tag = tags.find((item) => item.id === id)!;
        circle(...marker, 24, 3);
        write(`${number}`, marker[0], marker[1] + 10, 27, colors.ink, {
            weight: 600,
            align: 'center',
        });
        const [x, y] = row;
        write(`${number}`, x, y, 28, colors.muted);
        write(tag.weightText, x + LIST_COLUMN_WIDTH, y, 28, colors.muted, {
            align: 'right',
        });
        const nameWidth =
            LIST_COLUMN_WIDTH - 46 - measure(tag.weightText, 28) - 16;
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
