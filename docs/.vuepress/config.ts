import { defineUserConfig } from "vuepress";
import { viteBundler } from "@vuepress/bundler-vite";
import { createRequire } from 'node:module';
import recoTheme from 'vuepress-theme-reco'
import themeConfig from './config/themeConfig'

const require = createRequire(import.meta.url);

export default defineUserConfig({
  title: 'Blog',
  description: 'zhaoyifan Blog',
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['meta', { name: 'viewport', content: 'width=device-width,initial-scale=1' }],
    ['meta', { name: 'baidu-site-verification', content: 'codeva-35wm7P5Tff' }],
  ],
  bundler: viteBundler(),
  plugins: [{
    name: 'waline-public-subpaths',
    // Reco rc.22 imports Waline 2 paths; resolve Waline 3 public exports.
    alias: {
      '@waline/client/dist/component.mjs': require.resolve('@waline/client/component'),
      '@waline/client/dist/waline.css': require.resolve('@waline/client/waline.css'),
    },
  }],
  theme: recoTheme({
    ...themeConfig,
    viteBundlerOptions: {
      viteOptions: {
        // Reco replaces the bundler options; configure SSR through the theme.
        // Bundle each marked copy used by Valine and Waline separately.
        ssr: { noExternal: ['marked'] },
      },
    },
  }),
  lang: 'zh-CN',
})
