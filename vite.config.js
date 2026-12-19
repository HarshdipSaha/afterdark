import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  optimizeDeps: { include: ['three', 'three/addons/renderers/CSS3DRenderer.js', 'three/addons/loaders/GLTFLoader.js'] },
});
