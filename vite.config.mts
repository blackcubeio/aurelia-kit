import { defineConfig } from 'vite';
import aurelia from '@aurelia/vite-plugin';

/**
 * The kit is a LIBRARY: Vite builds it in library mode with the Aurelia plugin, so that its components have real
 * `.html` templates paired by convention, and its TC39 decorators are transformed (Vite leaves them as they are).
 * One ESM bundle, `dist/index.es.js`; the declarations are emitted by `tsc` beside it (`dist/types`, `package.json`
 * → `build`).
 *
 * The framework and the API package stay EXTERNAL: the application brings its own `aurelia`, `@aurelia/*` and
 * `@blackcube/aurelia-api` — bundled here, there would be two copies of each, and two Aurelia containers.
 */
export default defineConfig({
    plugins: [aurelia()],
    build: {
        target: 'esnext',
        emptyOutDir: true,
        sourcemap: true,
        lib: {
            entry: 'src/index.ts',
            formats: ['es'],
            fileName: 'index.es',
        },
        rollupOptions: {
            external: (id: string): boolean => {
                return id === 'aurelia' || id.startsWith('@aurelia/') || id === '@blackcube/aurelia-api';
            },
        },
    },
});
