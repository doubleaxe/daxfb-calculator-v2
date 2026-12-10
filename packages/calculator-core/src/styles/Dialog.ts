import { cva } from '@daxfb/styles/css';

export const dialogClass = cva({
    base: {
        maxWidth: '[100vw]',
        height: { base: '[100vh]', md: '[100vh]', lg: 'auto' },
        maxHeight: '[100vh]',
        margin: '0',
        display: 'flex',
        flexDirection: 'column',
    },
    variants: {
        size: {
            default: {
                width: { base: '[100vw]', md: '[100vw]', lg: '[42rem]' },
            },
            wide: {
                width: { base: '[100vw]', md: '[100vw]', lg: '[52rem]' },
            },
        },
    },
    defaultVariants: {
        size: 'default',
    },
});
