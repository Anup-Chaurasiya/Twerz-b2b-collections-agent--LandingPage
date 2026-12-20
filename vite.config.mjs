import { resolve } from 'node:path'
import { createServer, defineConfig, loadEnv } from 'vite'
import { pages } from './src/pages.ts'
import { publicSettings, discoveryFiles } from './scripts/discovery.mjs'
import { earlyAccess } from './server/early-access.mjs'
import { sqliteStore } from './server/store.mjs'

const entries = Object.entries(pages).map(([key, page]) => ({
  key, path: page.path, file: resolve('.' + page.path, 'index.html'),
}))

// Only explicitly public addresses belong in HTML. Never use the worker's inbox settings.
function publicInbox(value = '') {
  const address = value.trim()
  if (address && !/^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(address)) {
    throw new Error('Public contact settings must be plain email addresses.')
  }
  return address
}

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), [
    'NEXT_PUBLIC_SITE_URL', 'DEMO_CONTACT_URL', 'PUBLIC_MEASURE', 'PUBLIC_SUPPORT_EMAIL', 'PUBLIC_DELETION_EMAIL',
  ])
  const settings = {
    ...publicSettings(env, command === 'build', mode === 'launch'),
    support: publicInbox(env.PUBLIC_SUPPORT_EMAIL) || 'support@twerz.com',
    deletion: publicInbox(env.PUBLIC_DELETION_EMAIL) || 'privacy@twerz.com',
  }
  function attachLocalRoutes(server) {
    // Match directory-index hosting when someone types a page without its trailing slash.
    server.middlewares.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next()
      const [pathname] = req.url.split('?')
      const entry = entries.find(page => page.path === pathname + '/')
      if (!entry || entry.path === '/') return next()
      res.writeHead(308, { Location: entry.path + req.url.slice(pathname.length) })
      res.end()
    })
    const { PILOT_DATA_DIR } = loadEnv(mode, process.cwd(), 'PILOT_DATA_DIR')
    server.middlewares.use(earlyAccess(sqliteStore(PILOT_DATA_DIR)))
  }
  let staticPages
  return {
    define: { 'import.meta.env.PUBLIC_MEASURE': JSON.stringify(env.PUBLIC_MEASURE === 'true') },
    appType: 'mpa',
    build: {
      modulePreload: { polyfill: false },
      rolldownOptions: { input: entries.map(entry => entry.file) },
    },
    plugins: [{
      name: 'static-landing-pages',
      async buildStart() {
        if (command !== 'build') return
        const loader = await createServer({
          configFile: false,
          appType: 'custom',
          optimizeDeps: { noDiscovery: true },
          server: { middlewareMode: true, hmr: false, ws: false, watch: null },
        })
        try {
          const { render } = await loader.ssrLoadModule('/src/render.tsx')
          staticPages = new Map(entries.map(({ key }) => [key, render(key, settings)]))
        } finally {
          await loader.close()
        }
      },
      transformIndexHtml: {
        order: 'pre',
        async handler(html, context) {
          const entry = entries.find(e => e.file === resolve(context.filename))
          if (!entry) return html
          const { head, body } = context.server
            ? (await context.server.ssrLoadModule('/src/render.tsx')).render(entry.key, settings)
            : staticPages.get(entry.key)
          return html.replace('<!--head-->', () => head).replace('<!--page-->', () => body)
        },
      },
      generateBundle() {
        for (const [fileName, source] of Object.entries(discoveryFiles(settings.origin, entries))) {
          this.emitFile({ type: 'asset', fileName, source })
        }
      },
      configureServer(server) {
        attachLocalRoutes(server)
        server.middlewares.use('/robots.txt', (_, res) => {
          res.setHeader('Content-Type', 'text/plain')
          res.end('User-agent: *\nDisallow: /\n')
        })
      },
      configurePreviewServer: attachLocalRoutes,
    }],
  }
})
