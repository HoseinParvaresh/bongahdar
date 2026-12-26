import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const storeFlavor = process.env.VITE_STORE_FLAVOR === 'myket' ? 'myket' : 'bazaar';

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@store-billing': path.resolve(__dirname, `./src/billing/${storeFlavor}.js`)
    }
  },
  define: {
    __STORE_FLAVOR__: JSON.stringify(storeFlavor)
  },
  server: {
    port: 3000
  },
  build: {
    outDir: 'dist',
    assetsDir: 'bundle'
  }
});
