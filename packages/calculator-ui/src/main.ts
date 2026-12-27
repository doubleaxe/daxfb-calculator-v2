import './index.css';
import '../generated/styled-system/styles.css';

import MyPrimeVueTheme from '@daxfb/styles/primevue/my-theme-aura.js';
import { preInitApplication } from '@daxfb/ui-shared/ui/PreInitApplication.js';
import PrimeVue from 'primevue/config';
import { createApp } from 'vue';

import App from './App.vue';

const app = createApp(App);

preInitApplication(app);

app.use(PrimeVue, {
    theme: {
        preset: MyPrimeVueTheme,
        options: {
            darkModeSelector: '.daxfb-dark',
            cssLayer: { name: 'primevue', order: 'reset, flowchart, base, primevue, tokens, recipes, utilities' },
        },
    },
});

app.mount('#root');
