import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const MAX_HTML_BYTES = 2_000_000

function assertStandaloneHtmlSize() {
  return {
    name: 'assert-standalone-html-size',
    apply: 'build',
    writeBundle(_, bundle) {
      const html = bundle['index.html']
      if (!html || html.type !== 'asset') {
        this.error('Le build single-file ne contient pas index.html.')
      }

      const source = typeof html.source === 'string'
        ? html.source
        : Buffer.from(html.source).toString('utf8')
      if (/<script\b[^>]*\bsrc\s*=|<link\b(?=[^>]*\brel=["']stylesheet["'])[^>]*>/i.test(source)) {
        this.error('docs/index.html ne doit pas dépendre de fichiers JavaScript ou CSS externes.')
      }

      const size = Buffer.byteLength(source)
      if (size >= MAX_HTML_BYTES) {
        this.error(`docs/index.html doit peser moins de 2 Mo (taille générée : ${size} octets).`)
      }
    },
  }
}

export default defineConfig({
  plugins: [tailwindcss(), viteSingleFile(), assertStandaloneHtmlSize()],
  build: {
    outDir: 'docs',
  },
})