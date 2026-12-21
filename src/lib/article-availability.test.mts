import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { isIndexableArticle, isPubliclyAvailable } from './article-availability.ts'

const past = new Date('2026-09-30T07:00:00.000Z')
const future = new Date('2026-10-20T07:00:00.000Z')

test('drafts stay hidden even when publishedAt is in the past', () => {
  assert.equal(
    isPubliclyAvailable({ status: 'draft', publishedAt: '2026-09-01T09:00:00.000+02:00' }, future),
    false,
  )
})

test('published articles are public at publishedAt and after, hidden before', () => {
  const article = { status: 'published' as const, publishedAt: '2026-10-07T09:00:00.000+02:00' }
  const atInstant = new Date('2026-10-07T07:00:00.000Z')

  assert.equal(isPubliclyAvailable(article, new Date(atInstant.getTime() - 1)), false)
  assert.equal(isPubliclyAvailable(article, atInstant), true)
  assert.equal(isPubliclyAvailable(article, future), true)
})

test('published articles without a parseable publishedAt stay hidden', () => {
  assert.equal(isPubliclyAvailable({ status: 'published' }, past), false)
  assert.equal(isPubliclyAvailable({ status: 'published', publishedAt: '' }, past), false)
  assert.equal(isPubliclyAvailable({ status: 'published', publishedAt: 'not-a-date' }, past), false)
})

function loadArticle(slug: string) {
  return JSON.parse(
    readFileSync(new URL(`../content/articles/${slug}.json`, import.meta.url), 'utf8'),
  ) as {
    status: 'draft' | 'published'
    publishedAt?: string
    updatedAt?: string
    cover?: string
    seo?: { noIndex?: boolean }
  }
}

test('scheduled published articles stay hidden until their publishedAt instant', () => {
  for (const slug of [
    'smartphone-a-scuola-cosa-funziona',
    'fomo-jomo-social-senza-sparire',
    'videogiochi-e-ragazzi-quando-preoccuparsi',
    'compiti-e-ai-senza-delegare-il-pensiero',
    'sharenting-foto-dei-figli-online',
  ]) {
    const article = loadArticle(slug)
    assert.equal(article.status, 'published')
    const publishedAt = new Date(article.publishedAt ?? '')
    assert.equal(Number.isNaN(publishedAt.getTime()), false)
    assert.equal(isPubliclyAvailable(article, new Date(publishedAt.getTime() - 1)), false)
    assert.equal(isPubliclyAvailable(article, publishedAt), true)
  }
})

test('month-2 articles stay hidden until their publishedAt', () => {
  for (const slug of [
    'doomscrolling-perche-il-pollice-non-si-ferma',
    'controllo-genitori-smartphone-proteggere-senza-spiare',
    'cyberbullismo-a-scuola-oltre-la-denuncia',
    'multitasking-digitale-scuola-e-compiti',
  ]) {
    const article = loadArticle(slug)
    assert.equal(article.status, 'published')
    assert.equal(article.seo?.noIndex, false)
    const publishedAt = new Date(article.publishedAt ?? '')
    assert.equal(Number.isNaN(publishedAt.getTime()), false)
    assert.equal(isPubliclyAvailable(article, new Date(publishedAt.getTime() - 1)), false)
    assert.equal(isPubliclyAvailable(article, publishedAt), true)
    assert.equal(isPubliclyAvailable(article, future), false)
  }
})

test('noIndex keeps a published article out of sitemap and llms.txt', () => {
  const article = {
    status: 'published' as const,
    publishedAt: '2026-09-01T09:00:00.000+02:00',
    seo: { noIndex: true },
  }
  assert.equal(isPubliclyAvailable(article, future), true)
  assert.equal(isIndexableArticle(article, future), false)
  assert.equal(isIndexableArticle({ ...article, seo: { noIndex: false } }, future), true)
})

test('november scheduled articles stay off pages, listings, sitemap and llms.txt until publishedAt', () => {
  for (const slug of [
    'chatbot-amici-compagni-ai-adolescenti',
    'chat-di-classe-whatsapp-regole-genitori-docenti',
    'acquisti-in-app-microtransazioni-loot-box',
    'primo-smartphone-eta-e-regole',
    'black-friday-influencer-pubblicita-ragazzi',
    'controllo-prime-relazioni-adolescenti',
    'sextortion-foto-intime-primi-minuti',
    'primo-regalo-tech-natale',
  ]) {
    const article = loadArticle(slug)
    assert.equal(article.status, 'published')
    assert.equal(article.seo?.noIndex, false)
    const publishedAt = new Date(article.publishedAt ?? '')
    assert.equal(Number.isNaN(publishedAt.getTime()), false)
    const before = new Date(publishedAt.getTime() - 1)
    assert.equal(isPubliclyAvailable(article, before), false)
    assert.equal(isPubliclyAvailable(article, publishedAt), true)
    assert.equal(isIndexableArticle(article, before), false)
    assert.equal(isIndexableArticle(article, publishedAt), true)
    assert.equal(isPubliclyAvailable(article, future), false)
    assert.equal(isIndexableArticle(article, future), false)
  }
})

test('friday articles stay hidden until their publishedAt', () => {
  const publishedAtBySlug = {
    'password-passkey-una-chiave-per-account': '2026-10-23T09:00:00.000+02:00',
    'verificare-una-notizia-prima-di-inoltrarla': '2026-10-30T09:00:00.000+01:00',
    'permessi-app-fotocamera-microfono-posizione': '2026-11-06T09:00:00.000+01:00',
    'leggere-su-carta-o-su-schermo': '2026-11-13T09:00:00.000+01:00',
  } as const

  for (const [slug, expectedPublishedAt] of Object.entries(publishedAtBySlug)) {
    const article = loadArticle(slug)
    assert.equal(article.status, 'published')
    assert.equal(article.publishedAt, expectedPublishedAt)
    assert.equal(article.seo?.noIndex, undefined)
    assert.equal(article.cover, `/images/covers/${slug}.png`)
    assert.equal(
      existsSync(new URL(`../../public/images/covers/${slug}.png`, import.meta.url)),
      true,
    )
    const publishedAt = new Date(article.publishedAt ?? '')
    assert.equal(Number.isNaN(publishedAt.getTime()), false)
    assert.equal(isPubliclyAvailable(article, new Date(publishedAt.getTime() - 1)), false)
    assert.equal(isPubliclyAvailable(article, publishedAt), true)
    assert.equal(isPubliclyAvailable(article, future), false)
    assert.equal(isIndexableArticle(article, new Date(publishedAt.getTime() - 1)), false)
    assert.equal(isIndexableArticle(article, publishedAt), true)
    assert.equal(isIndexableArticle(article, future), false)
  }
})

test('approved november and december articles stay hidden until their publishedAt', () => {
  const today = new Date('2026-10-22T08:00:00.000Z')
  const publishedAtBySlug = {
    'diritti-dei-bambini-online-commento-generale-25': '2026-11-20T09:00:00.000+01:00',
    'sms-truffa-falsi-corrieri-premi-whatsapp': '2026-11-27T09:00:00.000+01:00',
    'parental-control-console-switch-playstation-xbox': '2026-12-11T09:00:00.000+01:00',
  } as const

  for (const [slug, expectedPublishedAt] of Object.entries(publishedAtBySlug)) {
    const article = loadArticle(slug)
    assert.equal(article.status, 'published')
    assert.equal(article.publishedAt, expectedPublishedAt)
    assert.equal(article.seo?.noIndex, false)
    assert.equal(article.cover, `/images/covers/${slug}.png`)
    assert.equal(
      existsSync(new URL(`../../public/images/covers/${slug}.png`, import.meta.url)),
      true,
    )
    const publishedAt = new Date(article.publishedAt ?? '')
    assert.equal(Number.isNaN(publishedAt.getTime()), false)
    const before = new Date(publishedAt.getTime() - 1)
    assert.equal(isPubliclyAvailable(article, before), false)
    assert.equal(isPubliclyAvailable(article, publishedAt), true)
    assert.equal(isIndexableArticle(article, before), false)
    assert.equal(isIndexableArticle(article, publishedAt), true)
    assert.equal(isPubliclyAvailable(article, today), false)
    assert.equal(isIndexableArticle(article, today), false)
    assert.equal(isPubliclyAvailable(article, future), false)
    assert.equal(isIndexableArticle(article, future), false)
  }
})

test('christmas articles with covers are published on the realigned dates', () => {
  const updatedAt = '2026-12-21T09:00:00+01:00'
  const publishedAtBySlug = {
    'telefono-a-tavola-feste-phubbing': '2026-12-21T09:00:00+01:00',
    'film-e-serie-in-famiglia-vacanze-eta-profili-autoplay': '2026-12-22T09:00:00+01:00',
    'nonni-e-nipoti-competenze-digitali-feste': '2026-12-23T09:00:00+01:00',
  } as const

  for (const [slug, expectedPublishedAt] of Object.entries(publishedAtBySlug)) {
    const article = loadArticle(slug)
    assert.equal(article.status, 'published')
    assert.equal(article.publishedAt, expectedPublishedAt)
    assert.equal(article.updatedAt, updatedAt)
    assert.equal(article.cover, `/images/covers/${slug}.png`)
    assert.equal(
      existsSync(new URL(`../../public/images/covers/${slug}.png`, import.meta.url)),
      true,
    )
    const publishedAt = new Date(article.publishedAt ?? '')
    assert.equal(Number.isNaN(publishedAt.getTime()), false)
    assert.equal(isPubliclyAvailable(article, new Date(publishedAt.getTime() - 1)), false)
    assert.equal(isPubliclyAvailable(article, publishedAt), true)
  }
})

test('december hidden drafts stay off the site even after their date', () => {
  const after = new Date('2026-12-22T08:00:00.000Z')
  const publishedAtBySlug = {
    'smartwatch-gps-bambini-privacy-e-alternative': '2026-12-04T09:00:00.000+01:00',
    'eta-minima-social-australia-under-16': '2026-12-07T09:00:00.000+01:00',
    'sfide-virali-parlarne-senza-amplificarle': '2026-12-09T09:00:00.000+01:00',
    'telefono-nuovo-natale-primo-giorno': '2026-12-21T09:00:00.000+01:00',
  } as const

  for (const [slug, expectedPublishedAt] of Object.entries(publishedAtBySlug)) {
    const article = loadArticle(slug)
    assert.equal(article.status, 'draft')
    assert.equal(article.publishedAt, expectedPublishedAt)
    assert.equal(article.seo?.noIndex, true)
    assert.equal(article.cover, `/images/covers/${slug}.png`)
    assert.equal(isPubliclyAvailable(article, after), false)
    assert.equal(isIndexableArticle(article, after), false)
  }
})

test('christmas absence draft stays hidden and has no cover', () => {
  const article = loadArticle('natale-fuori-casa-storie-posizione-assenza')
  assert.equal(article.status, 'draft')
  assert.equal(article.publishedAt, '2026-12-25T09:00:00.000+01:00')
  assert.equal(article.seo?.noIndex, true)
  assert.equal(article.cover, '')
  const atPublishedAt = new Date('2026-12-25T09:00:00.000+01:00')
  assert.equal(isPubliclyAvailable(article, atPublishedAt), false)
  assert.equal(isIndexableArticle(article, atPublishedAt), false)
})

test('capodanno consent draft stays hidden and has no cover', () => {
  const article = loadArticle('capodanno-foto-video-consenso-ragazzi')
  assert.equal(article.status, 'draft')
  assert.equal(article.publishedAt, '2026-12-30T09:00:00.000+01:00')
  assert.equal(article.seo?.noIndex, true)
  assert.equal(article.cover, '')
  const atPublishedAt = new Date('2026-12-30T09:00:00.000+01:00')
  assert.equal(isPubliclyAvailable(article, atPublishedAt), false)
  assert.equal(isIndexableArticle(article, atPublishedAt), false)
})

test('safer internet day 2027 draft stays hidden and has no cover', () => {
  const article = loadArticle('safer-internet-day-2027-scuola-famiglia')
  assert.equal(article.status, 'draft')
  assert.equal(article.publishedAt, '2027-02-09T09:00:00.000+01:00')
  assert.equal(article.seo?.noIndex, true)
  assert.equal(article.cover, '')
  const atPublishedAt = new Date('2027-02-09T09:00:00.000+01:00')
  assert.equal(isPubliclyAvailable(article, atPublishedAt), false)
  assert.equal(isIndexableArticle(article, atPublishedAt), false)
})

test('family emergency scam draft stays off listings, sitemap, index and the public page', () => {
  const article = loadArticle('truffa-emergenza-familiare-voce-clonata')
  assert.equal(article.status, 'draft')
  assert.equal(article.publishedAt, '2027-01-20T09:00:00.000+01:00')
  assert.equal(article.seo?.noIndex, true)
  assert.equal(article.cover, '')
  const atPublishedAt = new Date('2027-01-20T09:00:00.000+01:00')
  const after = new Date('2027-02-01T09:00:00.000+01:00')
  assert.equal(isPubliclyAvailable(article, atPublishedAt), false)
  assert.equal(isPubliclyAvailable(article, after), false)
  assert.equal(isIndexableArticle(article, atPublishedAt), false)
  assert.equal(isIndexableArticle(article, after), false)
})

test('january 2027 headphone draft stays off listings, sitemap, index and the public page', () => {
  const article = loadArticle('cuffie-volume-ascolto-sicuro-gennaio')
  assert.equal(article.status, 'draft')
  assert.equal(article.publishedAt, '2027-01-11T09:00:00.000+01:00')
  assert.equal(article.seo?.noIndex, true)
  assert.equal(article.cover, '')
  const atPublishedAt = new Date('2027-01-11T09:00:00.000+01:00')
  const after = new Date('2027-02-01T09:00:00.000+01:00')
  assert.equal(isPubliclyAvailable(article, atPublishedAt), false)
  assert.equal(isPubliclyAvailable(article, after), false)
  assert.equal(isIndexableArticle(article, atPublishedAt), false)
  assert.equal(isIndexableArticle(article, after), false)
})

test('january 18 2027 filters draft stays off listings, sitemap, index and the public page', () => {
  const article = loadArticle('filtri-ritocco-foto-non-e-uno-specchio')
  assert.equal(article.status, 'draft')
  assert.equal(article.publishedAt, '2027-01-18T09:00:00.000+01:00')
  assert.equal(article.seo?.noIndex, true)
  assert.equal(article.cover, '')
  const atPublishedAt = new Date('2027-01-18T09:00:00.000+01:00')
  const after = new Date('2027-02-01T09:00:00.000+01:00')
  assert.equal(isPubliclyAvailable(article, atPublishedAt), false)
  assert.equal(isPubliclyAvailable(article, after), false)
  assert.equal(isIndexableArticle(article, atPublishedAt), false)
  assert.equal(isIndexableArticle(article, after), false)
})

test('january 27 2027 myopia draft stays off listings, sitemap, index and the public page', () => {
  const article = loadArticle('miopia-schermi-tempo-all-aperto')
  assert.equal(article.status, 'draft')
  assert.equal(article.publishedAt, '2027-01-27T09:00:00.000+01:00')
  assert.equal(article.seo?.noIndex, true)
  assert.equal(article.cover, '')
  const atPublishedAt = new Date('2027-01-27T09:00:00.000+01:00')
  const after = new Date('2027-02-01T09:00:00.000+01:00')
  assert.equal(isPubliclyAvailable(article, atPublishedAt), false)
  assert.equal(isPubliclyAvailable(article, after), false)
  assert.equal(isIndexableArticle(article, atPublishedAt), false)
  assert.equal(isIndexableArticle(article, after), false)
})

test('january 2027 notification draft stays off listings, sitemap, index and the public page', () => {
  const article = loadArticle('notifiche-smartphone-meno-interruzioni')
  assert.equal(article.status, 'draft')
  assert.equal(article.publishedAt, '2027-01-13T09:00:00.000+01:00')
  assert.equal(article.seo?.noIndex, true)
  assert.equal(article.cover, '')
  const atPublishedAt = new Date('2027-01-13T09:00:00.000+01:00')
  const after = new Date('2027-02-01T09:00:00.000+01:00')
  assert.equal(isPubliclyAvailable(article, atPublishedAt), false)
  assert.equal(isPubliclyAvailable(article, after), false)
  assert.equal(isIndexableArticle(article, atPublishedAt), false)
  assert.equal(isIndexableArticle(article, after), false)
})

test('an already-due published article is public', () => {
  const article = loadArticle('accordi-di-schermo-ragazzi-8-14')
  assert.equal(article.status, 'published')
  const publishedAt = new Date(article.publishedAt ?? '')
  assert.equal(isPubliclyAvailable(article, publishedAt), true)
  assert.equal(isPubliclyAvailable(article, past), true)
})
