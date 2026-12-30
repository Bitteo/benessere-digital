import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { authors } from '../../content/catalog.ts'
import { CANONICAL_ORIGIN, absoluteUrl, websiteOpenGraph } from './site.ts'

const WWW = 'https://www.benessere.digital'

test('canonical origin and absoluteUrl stay on www', () => {
  assert.equal(CANONICAL_ORIGIN, WWW)
  assert.equal(absoluteUrl('/'), WWW)
  assert.equal(absoluteUrl('/articoli'), `${WWW}/articoli`)
  assert.equal(absoluteUrl('/articoli/brain-rot'), `${WWW}/articoli/brain-rot`)
  assert.equal(absoluteUrl('/categoria/genitori-e-scuola'), `${WWW}/categoria/genitori-e-scuola`)
  assert.equal(absoluteUrl('/images/og-image.png'), `${WWW}/images/og-image.png`)
})

test('author website link uses the www origin', () => {
  const website = authors[0]?.socialLinks?.find((link) => link.platform === 'website')
  assert.equal(website?.url, WWW)
})

test('root layout pins metadataBase to CANONICAL_ORIGIN, not the apex env host', () => {
  const layout = readFileSync(new URL('../../app/layout.tsx', import.meta.url), 'utf8')
  assert.match(layout, /metadataBase:\s*new URL\(CANONICAL_ORIGIN\)/)
  assert.doesNotMatch(layout, /process\.env\.NEXT_PUBLIC_SERVER_URL/)
  assert.match(layout, /absoluteUrl\(DEFAULT_OG_IMAGE_PATH\)/)
})

test('website Open Graph keeps www url and default image together', () => {
  const og = websiteOpenGraph('/articoli')
  assert.equal(og.url, `${WWW}/articoli`)
  assert.equal(og.images[0]?.url, `${WWW}/images/og-image.png`)
})
