import { defineConfig, loadEnv, Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Custom plugin to inline critical CSS directly into HTML <head>
// Completely eliminates render-blocking stylesheet requests (170ms latency savings)
function inlineCssPlugin(configuredSiteUrl = '', configuredSupabaseUrl = ''): Plugin {
  const cleanUrl = configuredSiteUrl.trim().replace(/\/+$/, '');
  let supabasePreconnect = '';
  try {
    if (configuredSupabaseUrl.trim()) {
      const origin = new URL(configuredSupabaseUrl.trim()).origin;
      supabasePreconnect = `<link rel="preconnect" href="${origin}" crossorigin />\n    `;
    }
  } catch {
    // Ignore invalid URL
  }
  return {
    name: 'inline-css-plugin',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml(html, { bundle }) {
      let nextHtml = html;
      if (cleanUrl && /^https?:\/\//i.test(cleanUrl)) {
        nextHtml = nextHtml.replace(/https:\/\/alfaratha\.store/gi, cleanUrl);
      }
      if (supabasePreconnect) {
        nextHtml = nextHtml.replace(
          '<!-- Preconnect & Preload Critical Hero LCP Image -->',
          `<!-- Preconnect & Preload Critical Hero LCP Image -->\n    ${supabasePreconnect}`.trimEnd()
        );
      }
      if (!bundle) return nextHtml;
      let css = '';
      for (const [fileName, file] of Object.entries(bundle)) {
        if (fileName.endsWith('.css') && file.type === 'asset') {
          css += file.source.toString();
          delete bundle[fileName];
        }
      }
      if (css) {
        // Inline only local Vite CSS bundle links; preserve external font stylesheets
        const cleanedHtml = nextHtml.replace(
          /<link[^>]+rel=["']stylesheet["'][^>]*href=["']\/assets\/[^"']+\.css["'][^>]*>\s*/gi,
          ''
        );
        return cleanedHtml.replace('</head>', `<style>${css}</style></head>`);
      }
      return nextHtml;
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), inlineCssPlugin(env.VITE_SITE_URL || '', env.VITE_SUPABASE_URL || '')],
    optimizeDeps: {
      include: ['framer-motion', 'recharts', 'exceljs'],
    },
    build: {
      target: 'es2020',
      cssCodeSplit: false,
      minify: 'esbuild',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('/node_modules/react/') ||
              id.includes('\\node_modules\\react\\') ||
              id.includes('/node_modules/react-dom/') ||
              id.includes('\\node_modules\\react-dom\\') ||
              id.includes('/node_modules/scheduler/') ||
              id.includes('\\node_modules\\scheduler\\')
            ) {
              return 'vendor-react';
            }
            if (
              id.includes('node_modules/react-router') ||
              id.includes('node_modules/@remix-run')
            ) {
              return 'vendor-router';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
          },
        },
      },
    },
    server: {
      port: 5173,
      host: true,
    },
    preview: {
      port: 5173,
      host: true,
    },
  };
})
