function publicUrl(raw, name) {
  if (!raw?.trim()) return ''
  const url = new URL(raw.trim())
  if (url.protocol !== 'https:' || url.username || url.password ||
      !url.hostname.includes('.') || /(^|\.)localhost$|\.local$|^\d+(\.\d+){3}$/.test(url.hostname)) {
    throw new Error(name + ' must use a public HTTPS domain without credentials.')
  }
  return url.href
}

export function publicSettings(env, build, launch) {
  const site = publicUrl(env.NEXT_PUBLIC_SITE_URL, 'NEXT_PUBLIC_SITE_URL')
  if (site && site !== new URL(site).origin + '/') {
    throw new Error('NEXT_PUBLIC_SITE_URL must be an origin without a path, query or fragment.')
  }
  if (launch && !site) throw new Error('Set NEXT_PUBLIC_SITE_URL before building for launch.')
  return {
    origin: site && build && launch ? new URL(site).origin : '',
    contact: publicUrl(env.DEMO_CONTACT_URL, 'DEMO_CONTACT_URL'),
  }
}

export function discoveryFiles(origin, entries) {
  if (!origin) return { 'robots.txt': 'User-agent: *\nDisallow: /\n' }
  const locations = entries.map(({ path }) => '  <url><loc>' + origin + path + '</loc></url>')
  return {
    'robots.txt': 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n',
    'sitemap.xml': [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...locations, '</urlset>', '',
    ].join('\n'),
  }
}
