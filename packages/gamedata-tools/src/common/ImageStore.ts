import fs from 'node:fs/promises';
import path from 'node:path';

import { BlendMode, intToRGBA, Jimp, type JimpInstance, JimpMime, loadFont, measureText, ResizeStrategy } from 'jimp';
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

function transformPixels(
    image: JimpInstance,
    transform: (color: tinycolor.Instance) => tinycolor.Instance | undefined
) {
    const { data } = image.bitmap;
    image.scan((x, y, idx) => {
        const r = data[idx]!;
        const g = data[idx + 1]!;
        const b = data[idx + 2]!;
        const a = data[idx + 3]!;
        if (a === 0) return;
        const color = tinycolor({ r, g, b, a });
        const color2 = transform(color);
        if (color2) {
            const rgba = color2.toRgb();
            data[idx] = rgba.r;
            data[idx + 1] = rgba.g;
            data[idx + 2] = rgba.b;
            // data[idx + 3] = rgba.a;
        }
    });
}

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
        const textColor = tinycolor('#757575');
        placeholderImage.print({
            font,
            x: offsetx,
            y: offsety,
            text: letters,
        });
        transformPixels(placeholderImage, () => textColor);
        return placeholderImage;
    }

    return {
        buildPlaceholder,
    };
}

export function createImageStore({ RESOLUTION = 32, COLUMNS = 10, LETTERS = 1 } = {}) {
    const images = new Map<string, SignleImage>();
    const caseInsensitiveNames = new Map<string, SignleImage>();
    const caseSensitiveNames = new Set<string>();
    const { buildPlaceholder } = createPlaceholderBuilder({ RESOLUTION, LETTERS });

    type CachedImage = {
        colorData: {
            amountDarken?: number;
            amountLighten?: number;
            dominantColor?: string[];
            luminance?: number;
        };
        image: JimpInstance;
    };
    const imageCache = new Map<string, CachedImage>();

    type ActiveImageProps = {
        dominantColor?: string[];
        offset: ImageOffset;
    };
    type ActiveImage = ActiveImageProps & CachedImage;
    const activeImages = new Map<string, ActiveImage>();
    const imageKeys = new Map<string, string>();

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

    type WeightedColor = {
        color: tinycolor.Instance;
        weight: number;
    };
    function getWeightedLuminance(palette: WeightedColor[]): number | undefined {
        const totalWeight = palette.reduce((sum, color) => sum + color.weight, 0);
        if (totalWeight === 0) return undefined;
        return palette.reduce((sum, color) => sum + color.color.getLuminance() * color.weight, 0) / totalWeight;
    }

    async function _readImage(name: string, text?: string) {
        const cachedImageData = imageCache.get(name);
        if (cachedImageData) return cachedImageData;

        const imageReader = images.get(name) ?? caseInsensitiveNames.get(name.toLowerCase());

        let image: JimpInstance;
        let isPlaceholder = false;
        if (imageReader) {
            image = await imageReader.reader();
            image.toColorSpace('srgb');
        } else {
            if (!text) throw new Error(`Image not found ${name}`);
            image = await buildPlaceholder(text);
            isPlaceholder = true;
        }

        if (image.bitmap.height !== RESOLUTION || image.bitmap.width !== RESOLUTION) {
            console.warn(`Invalid image resolution: ${image.bitmap.width} x ${image.bitmap.height} => ${name}`);
            image.resize({ w: RESOLUTION, h: RESOLUTION, mode: ResizeStrategy.BEZIER });
        }

        let imageData: CachedImage = { image, colorData: {} };
        if (!isPlaceholder) {
            const palette: WeightedColor[] = image
                .palette(5)
                .map((color) => ({ color: tinycolor(intToRGBA(color.color)), weight: color.weight }));
            const luminance = getWeightedLuminance(palette);
            const dominantColor = palette[0]?.color;
            if (luminance && dominantColor) {
                let dominantColors = [dominantColor.toHexString()];
                let amountDarken: number | undefined;
                let amountLighten: number | undefined;
                if (luminance > TOO_WHITE) {
                    amountDarken = Math.round(((luminance - TOO_WHITE) / (1 - TOO_WHITE)) * 20) + 10;
                    dominantColors = [
                        dominantColor.clone().darken(amountLighten).toHexString(),
                        dominantColor.toHexString(),
                    ];
                }
                if (luminance < TOO_BLACK) {
                    amountLighten = Math.round(((TOO_BLACK - luminance) / TOO_BLACK) * 20) + 10;
                    dominantColors = [
                        dominantColor.toHexString(),
                        dominantColor.clone().lighten(amountLighten).toHexString(),
                    ];
                }
                imageData = {
                    image,
                    colorData: {
                        dominantColor: dominantColors,
                        luminance,
                        amountDarken,
                        amountLighten,
                    },
                };
            }
        }

        imageCache.set(name, imageData);
        return imageData;
    }

    async function readImage(name: string, text?: string): Promise<JimpInstance> {
        return (await _readImage(name, text)).image;
    }

    function activeImageProps(activeImage: ActiveImage): ActiveImageProps {
        return {
            offset: activeImage.offset,
            dominantColor: activeImage.dominantColor,
        };
    }

    async function getImageProps(name: string, text?: string): Promise<ActiveImageProps> {
        let activeImage = activeImages.get(name);
        if (activeImage) {
            return activeImageProps(activeImage);
        }

        const imageData = await _readImage(name, text);

        const offsetx = activeImages.size % COLUMNS;
        const offsety = Math.floor(activeImages.size / COLUMNS);
        const offset: ImageOffset = [offsetx, offsety];

        activeImage = {
            ...imageData,
            offset,
            dominantColor: imageData.colorData.dominantColor,
        };
        activeImages.set(name, activeImage);
        return activeImageProps(activeImage);
    }

    async function composeImageAtlas() {
        const width = RESOLUTION * COLUMNS;
        const rows = Math.ceil(activeImages.size / COLUMNS);
        const height = rows * RESOLUTION;
        const atlas = new Jimp({ width, height, color: 0xffffff00 });
        const atlasLight = new Jimp({ width, height, color: 0xffffff00 });
        const atlasDark = new Jimp({ width, height, color: 0xffffff00 });

        for (const [name, imageObject] of activeImages.entries()) {
            const imgx = imageObject.offset[0] * RESOLUTION;
            const imgy = imageObject.offset[1] * RESOLUTION;
            const {
                colorData: { luminance, amountDarken, amountLighten },
                image,
            } = imageObject;

            const applyImage = (source: JimpInstance, target: JimpInstance) => {
                target.composite(source, imgx, imgy, {
                    mode: BlendMode.SRC_OVER,
                    opacitySource: 1,
                    opacityDest: 1,
                });
            };

            if (amountDarken !== undefined) {
                console.warn(`Image is too white: ${luminance} => ${name} => ${amountDarken}`);
                const clone = image.clone();
                transformPixels(clone, (color) => color.darken(amountDarken));
                applyImage(clone, atlasLight);
            } else {
                applyImage(image, atlasLight);
            }
            if (amountLighten !== undefined) {
                console.warn(`Image is too black: ${luminance} => ${name} => ${amountLighten}`);
                const clone = image.clone();
                // just adds more shades
                // clone.color([{ apply: ColorActionName.LIGHTEN, params: [amount] }]);
                transformPixels(clone, (color) => color.lighten(amountLighten));
                applyImage(clone, atlasDark);
            } else {
                applyImage(image, atlasDark);
            }

            applyImage(image, atlas);
        }

        const image: Buffer = await atlas.getBuffer(JimpMime.png);
        const imageLight: Buffer = await atlasLight.getBuffer(JimpMime.png);
        const imageDark: Buffer = await atlasDark.getBuffer(JimpMime.png);
        return {
            image,
            imageLight,
            imageDark,
        };
    }

    function setImageKey(name: string, key: string) {
        imageKeys.set(name, key);
    }

    function getActiveImages() {
        return [...activeImages.entries()].map(
            ([name, image]) => [name, { ...activeImageProps(image), key: imageKeys.get(name) }] as const
        );
    }

    return {
        addImageSource,
        readImage,
        getImageProps,
        composeImageAtlas,
        resolution: RESOLUTION,
        setImageKey,
        getActiveImages,
    };
}

export type ImageStore = ReturnType<typeof createImageStore>;
