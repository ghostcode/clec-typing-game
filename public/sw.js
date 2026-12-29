/* CLEC 键韵 Service Worker：预缓存应用外壳与题库，支持离线练习 */
const VERSION = 'v3'
const CACHE = `clec-typing-${VERSION}`
const CORE = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg']

/** 缓存首页 HTML 及其引用的带 hash 构建产物，保证离线与线上版本一致 */
async function cacheShell(html) {
  const cache = await caches.open(CACHE)
  await cache.put(
    '/index.html',
    new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }),
  )
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1])
  await Promise.all([...new Set(assets)].map((url) => cache.add(url).catch(() => {})))
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(CORE)
      try {
        const res = await fetch('/index.html', { cache: 'no-store' })
        if (res.ok) await cacheShell(await res.text())
      } catch {
        // 首次安装时网络异常仍保留核心缓存
      }
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((k) => k.startsWith('clec-typing-') && k !== CACHE).map((k) => caches.delete(k)),
      )
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // 导航：网络优先，同步更新外壳缓存；离线回退到缓存首页
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request)
          if (fresh.ok) {
            const html = await fresh.clone().text()
            await cacheShell(html)
          }
          return fresh
        } catch {
          return (await caches.match('/index.html')) || (await caches.match('/'))
        }
      })(),
    )
    return
  }

  // 构建产物与静态资源：缓存优先，未命中再联网
  event.respondWith(
    (async () => {
      const cached = await caches.match(request)
      if (cached) return cached
      const fresh = await fetch(request)
      if (fresh.ok) {
        const cache = await caches.open(CACHE)
        cache.put(request, fresh.clone())
      }
      return fresh
    })(),
  )
})
