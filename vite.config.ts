import {defineConfig} from 'vite'
import tailwindcss from '@tailwindcss/vite'

const groups = {
  three: ['three'],
  renderer: ['@react-three/fiber', '@react-three/drei'],
  supabase: ['@supabase/supabase-js', '@supabase/auth-js', '@supabase/functions-js',
    '@supabase/postgrest-js', '@supabase/realtime-js', '@supabase/storage-js'],
}

export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        // Keep shared React dependencies out of the deferred renderer.
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          for (const [chunk, packages] of Object.entries(groups)) {
            if (packages.some(pkg => id.includes('/node_modules/' + pkg + '/'))) return chunk
          }
        },
      },
    },
  },
})
