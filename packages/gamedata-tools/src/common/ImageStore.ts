import fs from 'node:fs/promises';
import path from 'node:path';

import {
    BlendMode,
    ColorActionName,
    intToRGBA,
    Jimp,
    type JimpInstance,
    JimpMime,
    loadFont,
    measureText,
    ResizeStrategy,
} from 'jimp';
import {
    SANS_8_BLACK,
    SANS_10_BLACK,
    SANS_12_BLACK,
    SANS_14_BLACK,
    SANS_16_BLACK,
    SANS_32_BLACK,
    SANS_64_BLACK,
    SANS_128_BLACK,
} from 'jimp/fonts';
import tinycolor from 'tinycolor2';

type ImageReader = () => Promise<JimpInstance>;
type SignleImage = { name: string; reader: ImageReader };
type ImageSource = {
    parse: () => Promise<SignleImage[]>;
};
export type NameMapper = (name: string) => string;
export type ImageOffset = [number, number];

const SUPPORTED_IMAGES = new Set(['.bpm', '.gif', '.ico', '.jpeg', '.jpg', '.png', '.tif', '.tiff']);

const TOO_WHITE = 0.75;
const TOO_BLACK = 0.1;

export function createImageSourceDir(dir: string, recursive?: boolean): ImageSource {
    async function enumerateDir() {
        const images: SignleImage[] = [];
        const entries = await fs.readdir(dir, { withFileTypes: true, recursive });
        for (const entry of entries) {
            if (!entry.isFile()) continue;
            const ext = path.extname(entry.name);
            if (!SUPPORTED_IMAGES.has(ext.toLowerCase())) continue;
            const name = path.basename(entry.name, ext);
            const filepath = path.join(entry.parentPath, entry.name);
            images.push({ name, reader: () => Jimp.read(filepath) });
        }
        return images;
    }
    return {
        parse: enumerateDir,
    };
}

export function createImageSourceFile(file: string): ImageSource {
    return {
        parse: () => {
            const ext = path.extname(file);
            if (!SUPPORTED_IMAGES.has(ext.toLowerCase())) throw new Error(`Image not supported ${file}`);
            const name = path.basename(file, ext);
            const images = [{ name, reader: () => Jimp.read(file) }];
            return Promise.resolve(images);
        },
    };
}

export function createImageSourceBuffer(image: Buffer | JimpInstance, name: string): ImageSource {
    return {
        parse: () => {
            const images = [
                { name, reader: () => (Buffer.isBuffer(image) ? Jimp.read(image) : Promise.resolve(image.clone())) },
            ];
            return Promise.resolve(images);
        },
    };
}

export function createImageSourceAtlas(
    image: Buffer | JimpInstance | string,
    atlas: { name: string; offset: ImageOffset }[],
    resolution: number
): ImageSource {
    let parsedImage: JimpInstance | undefined;
    async function readImage(index: number) {
        let _parsedImage = parsedImage;
        if (!_parsedImage) {
            _parsedImage = Buffer.isBuffer(image) || typeof image === 'string' ? await Jimp.read(image) : image;
            parsedImage = _parsedImage;
        }
        if (_parsedImage.bitmap.height % resolution) throw new Error('Invalid collection resolution');
        const offset = atlas[index]!.offset;
        const imgx = resolution * offset[0];
        const imgy = resolution * offset[1];
        if (imgx >= _parsedImage.bitmap.width || imgy >= _parsedImage.bitmap.height)
            throw new Error('Invalid collection location');
        return _parsedImage.clone().crop({ x: imgx, y: imgy, w: resolution, h: resolution });
    }
    return {
        parse: () => {
            const images = atlas.map((val, index) => ({ name: val.name, reader: () => readImage(index) }));
            return Promise.resolve(images);
        },
    };
}

const FONT_RESOLUTION: [number, string][] = [
    [128, SANS_128_BLACK],
    [64, SANS_64_BLACK],
    [32, SANS_32_BLACK],
    [16, SANS_16_BLACK],
    [14, SANS_14_BLACK],
    [12, SANS_12_BLACK],
    [10, SANS_10_BLACK],
    [8, SANS_8_BLACK],
];

export function createPlaceholderBuilder({ RESOLUTION = 32, LETTERS = 1 } = {}) {
    const fonts = new Map<number, Awaited<ReturnType<typeof loadFont>>>();

    function abbreviate(text: string) {
        const words = text.trim().split(/\s+/);
        const result = words.map(() => '');

        let length = 0;
        for (let i = 0; ; i++) {
            let added = false;

            for (let j = 0; j < words.length; j++) {
                if (i < words[j]!.length) {
                    result[j]! += words[j]![i];
                    length++;
                    if (length >= LETTERS) break;
                    added = true;
                }
            }

            if (length >= LETTERS) break;
            if (!added) break;
        }

        return result.join('');
    }

    async function buildPlaceholder(text: string) {
        const letters = abbreviate(text);
        const letterSize = Math.floor(RESOLUTION / letters.length);
        const fontData = FONT_RESOLUTION.find(([size]) => size <= letterSize);
        if (!fontData) throw new Error(`Unsupported font size, text too large: ${letters}`);

        const [fontSize, fontName] = fontData;
        let font = fonts.get(fontSize);
        if (!font) {
            font = await loadFont(fontName);
            fonts.set(fontSize, font);
        }

        const offsety = (RESOLUTION - fontSize) >> 1;
        const width = measureText(font, letters);
        const offsetx = (RESOLUTION - width) >> 1;

        const placeholderImage = new Jimp({ width: RESOLUTION, height: RESOLUTION, color: 0xffffff00 });
        placeholderImage.print({ font, x: offsetx, y: offsety, text: letters });
        return placeholderImage;
    }

    return {
        buildPlaceholder,
    };
}

export function createImageStore({ RESOLUTION = 32, COLUMNS = 10, LETTERS = 1, FIX_COLORS = true } = {}) {
    const images = new Map<string, SignleImage>();
    const caseInsensitiveNames = new Map<string, SignleImage>();
    const caseSensitiveNames = new Set<string>();
    const { buildPlaceholder } = createPlaceholderBuilder({ RESOLUTION, LETTERS });

    type CachedImage = {
        dominantColor: string;
        image: JimpInstance;
        luminance: number;
    };
    const imageCache = new Map<string, CachedImage>();

    type ActiveImageProps = {
        dominantColor: string;
        offset: ImageOffset;
    };
    type ActiveImage = ActiveImageProps & CachedImage;
    const activeImages = new Map<string, ActiveImage>();

    async function addImageSource(source: ImageSource, mapper?: NameMapper) {
        const _images = await source.parse();
        for (const image of _images) {
            const name = mapper ? mapper(image.name) : image.name;
            images.set(name, image);
            if (!caseSensitiveNames.has(name)) {
                const ciName = name.toLowerCase();
                if (caseInsensitiveNames.has(ciName)) {
                    caseSensitiveNames.add(name);
                    caseInsensitiveNames.delete(ciName);
                } else {
                    caseInsensitiveNames.set(ciName, image);
                }
            }
        }
    }

    async function _readImage(name: string, text?: string) {
        const cachedImageData = imageCache.get(name);
        if (cachedImageData) return cachedImageData;

        const imageReader = images.get(name) ?? caseInsensitiveNames.get(name.toLowerCase());

        let image: JimpInstance;
        if (imageReader) {
            image = await imageReader.reader();
            image.toColorSpace('srgb');
        } else {
            if (!text) throw new Error(`Image not found ${name}`);
            image = await buildPlaceholder(text);
        }

        if (image.bitmap.height !== RESOLUTION || image.bitmap.width !== RESOLUTION) {
            console.warn(`Invalid image resolution: ${image.bitmap.width} x ${image.bitmap.height} => ${name}`);
            image.resize({ w: RESOLUTION, h: RESOLUTION, mode: ResizeStrategy.BEZIER });
        }

        let dominantColor = tinycolor(intToRGBA(image.dominantColor() ?? 0));
        let dominantColorCss = dominantColor.toHex8String();
        const luminance = dominantColor.getLuminance();

        let changed = false;
        if (FIX_COLORS) {
            if (luminance > TOO_WHITE) {
                console.warn(`Image is too white: ${luminance} => ${name}`);
                const amount = Math.round(((luminance - TOO_WHITE) / (1 - TOO_WHITE)) * 30) + 10;
                image.color([{ apply: ColorActionName.DARKEN, params: [amount] }]);
                changed = true;
            } else if (luminance < TOO_BLACK) {
                console.warn(`Image is too black: ${luminance} => ${name}`);
                const amount = Math.round(((TOO_BLACK - luminance) / TOO_BLACK) * 30) + 10;
                image.color([{ apply: ColorActionName.LIGHTEN, params: [amount] }]);
                changed = true;
            }
        }

        if (changed) {
            dominantColor = tinycolor(intToRGBA(image.dominantColor() ?? 0));
            dominantColorCss = dominantColor.toHex8String();
        }

        const imageData = { image, dominantColor: dominantColorCss, luminance };
        imageCache.set(name, imageData);
        return imageData;
    }

    async function readImage(name: string, text?: string): Promise<JimpInstance> {
        return (await _readImage(name, text)).image;
    }

    async function getImageProps(name: string, text?: string): Promise<ActiveImageProps> {
        let activeImage = activeImages.get(name);
        if (activeImage) {
            return {
                offset: activeImage.offset,
                dominantColor: activeImage.dominantColor,
            };
        }

        const imageData = await _readImage(name, text);

        const offsetx = activeImages.size % COLUMNS;
        const offsety = Math.floor(activeImages.size / COLUMNS);
        const offset: ImageOffset = [offsetx, offsety];

        activeImage = {
            ...imageData,
            offset,
        };
        activeImages.set(name, activeImage);
        return {
            offset: activeImage.offset,
            dominantColor: activeImage.dominantColor,
        };
    }

    async function composeImageAtlas(): Promise<Buffer> {
        const width = RESOLUTION * COLUMNS;
        const rows = Math.ceil(activeImages.size / COLUMNS);
        const height = rows * RESOLUTION;
        const resultImage = new Jimp({ width, height, color: 0xffffff00 });

        for (const imageObject of activeImages.values()) {
            const imgx = imageObject.offset[0] * RESOLUTION;
            const imgy = imageObject.offset[1] * RESOLUTION;
            resultImage.composite(imageObject.image, imgx, imgy, {
                mode: BlendMode.SRC_OVER,
                opacitySource: 1,
                opacityDest: 1,
            });
        }

        const image: Buffer = await resultImage.getBuffer(JimpMime.png);
        return image;
    }

    return {
        addImageSource,
        readImage,
        getImageProps,
        composeImageAtlas,
        resolution: RESOLUTION,
    };
}

export type ImageStore = ReturnType<typeof createImageStore>;
