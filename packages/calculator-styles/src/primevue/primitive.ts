import { token } from '@daxfb/styles/tokens';

// typescript complains
function tokenVar(color: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return token.var(color as any);
}
const colorScale = (color: string) => ({
    50: tokenVar(`colors.${color}.50`),
    100: tokenVar(`colors.${color}.100`),
    200: tokenVar(`colors.${color}.200`),
    300: tokenVar(`colors.${color}.300`),
    400: tokenVar(`colors.${color}.400`),
    500: tokenVar(`colors.${color}.500`),
    600: tokenVar(`colors.${color}.600`),
    700: tokenVar(`colors.${color}.700`),
    800: tokenVar(`colors.${color}.800`),
    900: tokenVar(`colors.${color}.900`),
    950: tokenVar(`colors.${color}.950`),
});

const primevuePrimitiveColorKeys = [
    'emerald',
    'green',
    'lime',
    'red',
    'orange',
    'amber',
    'yellow',
    'teal',
    'cyan',
    'sky',
    'blue',
    'indigo',
    'violet',
    'purple',
    'fuchsia',
    'pink',
    'rose',
    'slate',
    'gray',
    'zinc',
    'neutral',
    'stone',
];

const primitiveColors = Object.fromEntries(primevuePrimitiveColorKeys.map((key) => [key, colorScale(key)]));

const primitive = {
    borderRadius: {
        none: '0',
        xs: token.var('radii.xs'),
        sm: token.var('radii.sm'),
        md: token.var('radii.md'),
        lg: token.var('radii.lg'),
        xl: token.var('radii.xl'),
    },
    ...primitiveColors,
};

export default primitive;
