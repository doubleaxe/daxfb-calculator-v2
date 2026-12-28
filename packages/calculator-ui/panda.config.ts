import { defineConfig } from '@pandacss/dev';

// only css generation options, because we have external '@daxfb/styles'
// panda is somewhat broken with this setup (external styles module, ./node_modules/... imports) and watch mode
// while classes are regenerated, styles css is not updated if submodule was changed, it only reacts to main project changes
// to fix this we use panda cli here, because it is much more reliable than panda postcss plugin
export default defineConfig({
    outdir: 'generated/styled-system',
    logLevel: 'warn',

    designSystem: '@daxfb/styles',
    include: [
        // we do not include 'core' as dependency but must generate styles
        // hence we use relative module paths
        '../calculator-core/src/**/*.{ts,vue}',
        '../calculator-games/*/src/**/*.{ts,vue}',
        '../calculator-ui-shared/src/**/*.{ts,vue}',
        './src/**/*.{ts,vue}',
    ],
});
