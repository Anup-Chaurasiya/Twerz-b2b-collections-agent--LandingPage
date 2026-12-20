import { renderToStaticMarkup } from 'react-dom/server'
import { Header, Footer } from './Navigation'
import { App } from './App'
import { Guide } from './Guide'
import { Information } from './Information'
import { pages, type PageKey, type GuideKey } from './pages'

type Settings = { origin: string; contact: string; support: string; deletion: string }

function Metadata({ id, origin }: { id: PageKey; origin: string }) {
  const page = pages[id]
  const canonical = origin + page.path
  const image = origin + page.image
  const guide = 'heading' in page
  const publisher = { '@type': 'Organization', '@id': origin + '/#publisher', name: 'Twerz', url: origin + '/', logo: origin + '/icon-512.png' }
  const site = {
    '@type': 'WebSite', '@id': origin + '/#site', url: origin + '/',
    name: publisher.name, inLanguage: 'en-IN', publisher: { '@id': publisher['@id'] },
  }
  const webPage = {
    '@type': 'WebPage', '@id': canonical + '#page', name: page.title,
    url: canonical, description: page.description, inLanguage: 'en-IN',
    isPartOf: { '@id': site['@id'] }, image,
  }
  const graph: object[] = [publisher, site, webPage]
  if (id !== 'home') {
    const crumbs = [{ name: 'Twerz', item: origin + '/' }]
    if (guide) crumbs.push({ name: pages.resources.label, item: origin + pages.resources.path })
    crumbs.push({ name: guide ? page.heading : 'label' in page ? page.label : page.title, item: canonical })
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })),
    })
  }
  if (guide) {
    graph.push({
      '@type': 'Article', dateModified: '2026-12-20', headline: page.heading, description: page.description,
      author: { '@id': publisher['@id'] }, publisher: { '@id': publisher['@id'] },
      mainEntityOfPage: { '@id': webPage['@id'] }, image, inLanguage: 'en-IN',
    })
  }
  const schema = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')
  return (
    <>
      <title>{page.title}</title>
      <link rel="icon" href="/favicon.ico" sizes="any" />
      <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
      <link rel="manifest" href="/site.webmanifest" />
      <meta name="description" content={page.description} />
      <meta name="robots" content={origin ? 'index, follow, max-image-preview:large' : 'noindex, nofollow'} />
      <meta property="og:type" content={guide ? 'article' : 'website'} />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:site_name" content={publisher.name} />
      <meta property="og:title" content={page.title} />
      <meta property="og:description" content={page.description} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={page.title} />
      <meta name="twitter:description" content={page.description} />
      {origin && <>
        <link rel="canonical" href={canonical} />
        <meta property="og:url" content={canonical} />
        <meta property="og:image" content={image} />
        <meta property="og:image:type" content="image/png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content={page.alt} />
        <meta name="twitter:image" content={image} />
        <meta name="twitter:image:alt" content={page.alt} />
      </>}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schema }} />
    </>
  )
}

function isGuide(id: PageKey): id is GuideKey { return 'heading' in pages[id] }

export function render(id: PageKey, settings: Settings) {
  const page = id === 'home' ? <App contact={settings.contact} />
    : isGuide(id) ? <Guide id={id} />
    : <Information id={id} support={settings.support} deletion={settings.deletion} booking={settings.contact} />
  return {
    head: renderToStaticMarkup(<Metadata id={id} origin={settings.origin} />),
    body: renderToStaticMarkup(<><Header id={id} />{page}<Footer home={id === 'home'} booking={settings.contact} /></>),
  }
}
