import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Resolve cacheable third-party vendor chunks for production builds. */
function resolveVendorChunk(id: string): string | undefined {
  if (!id.includes('node_modules')) return undefined;
  if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
    return 'vendor-react';
  }
  if (id.includes('/framer-motion/') || id.includes('/motion-dom/') || id.includes('/motion-utils/')) {
    return 'vendor-motion';
  }
  if (id.includes('/@dnd-kit/core') || id.includes('/@dnd-kit/sortable') || id.includes('/@dnd-kit/utilities') || id.includes('/@dnd-kit/accessibility')) {
    return 'vendor-dnd';
  }
  if (id.includes('/lucide-react/')) {
    return 'vendor-icons';
  }
  if (id.includes('/firebase/') || id.includes('/@firebase/')) {
    return 'vendor-firebase';
  }
  if (id.includes('/zod/')) {
    return 'vendor-zod';
  }
  return undefined;
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          return resolveVendorChunk(id.replace(/\\/g, '/'));
        },
      },
    },
  },
});
