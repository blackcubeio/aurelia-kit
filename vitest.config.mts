import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';
import aurelia from '@aurelia/vite-plugin';

/**
 * The tests run IN A BROWSER (Chromium, by Playwright): the markup of the contract enhanced by Aurelia, the real DOM,
 * the real transitions, the real <dialog>, the real fetch — against a real server (PHP, started by
 * `test/global-setup.ts`) for what the kit asks it. The Aurelia plugin pairs the components of `src` with their
 * `.html` templates and transforms their decorators, as the build does; the tests define their elements without
 * decorators. In development the plugin imports the `/development` builds of Aurelia: they are optimized before the
 * tests start, or Vite would discover them during the run and reload the page under the tests. No mock.
 */
export default defineConfig({
    plugins: [aurelia()],
    optimizeDeps: {
        include: [
            'aurelia/development',
            '@aurelia/kernel/development',
            '@aurelia/metadata/development',
            '@aurelia/runtime-html/development',
        ],
    },
    test: {
        include: ['test/**/*.spec.ts'],
        globalSetup: ['test/global-setup.ts'],
        browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [
                { browser: 'chromium' },
            ],
        },
    },
});
