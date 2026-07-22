import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import axios from 'axios'
import HyperExpress from 'hyper-express'

import { config } from './config.js'
import { ayahCount, recitations } from './recitations.js'

const server = new HyperExpress.Server()

const upstreamBase = config.upstreamBase

function pad(n: number, len: number): string {
  return String(n).padStart(len, '0')
}

function getContentType(ext: string): string {
  const map: Record<string, string> = {
    '.mp3': 'audio/mpeg',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
  }
  return map[ext] || 'application/octet-stream'
}

async function fetchAndCache(
  localPath: string,
  url: string,
): Promise<void> {
  console.log(`[FETCH] ${url}`)
  const res = await axios.get(url, {
    responseType: 'stream',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
  })
  const writer = fs.createWriteStream(localPath)
  res.data.pipe(writer)
  await new Promise<void>((resolve, reject) => {
    writer.on('finish', resolve)
    writer.on('error', reject)
  })
  console.log(`[CACHE_WRITE] ${localPath}`)
}

async function serveFile(
  response: HyperExpress.Response,
  localPath: string,
): Promise<void> {
  const stat = await fsp.stat(localPath)
  const ext = path.extname(localPath)

  response.header('Content-Type', getContentType(ext))
  response.header('Accept-Ranges', 'bytes')
  response.header('Cache-Control', 'public, max-age=31536000, immutable')

  const stream = fs.createReadStream(localPath)
  response.stream(stream)
}

async function proxyAndServe(
  response: HyperExpress.Response,
  localPath: string,
  url: string,
): Promise<void> {
  const dir = path.dirname(localPath)
  await fsp.mkdir(dir, { recursive: true })
  await fetchAndCache(localPath, url)
  await serveFile(response, localPath)
}

async function handleAudio(
  request: HyperExpress.Request,
  response: HyperExpress.Response,
): Promise<void> {
  const reciterId = parseInt(request.path_parameters.reciterId as string, 10)
  const surah = parseInt(request.path_parameters.surah as string, 10)
  const verse = parseInt(request.path_parameters.verse as string, 10)

  const rec = recitations[reciterId]
  if (!rec) {
    response.status(404)
    response.json({ error: 'Reciter not found' })
    return
  }

  if (surah < 1 || surah > 114) {
    response.status(400)
    response.json({ error: 'Surah must be 1-114' })
    return
  }

  const maxAyah = ayahCount[surah - 1]
  if (verse < 1 || verse > maxAyah) {
    response.status(400)
    response.json({ error: `Verse must be 1-${maxAyah} for surah ${surah}` })
    return
  }

  const filename = `${pad(surah, 3)}${pad(verse, 3)}.mp3`
  const recDir = rec.subfolder.replace(/\//g, '_')
  const localPath = path.join(config.mediaDir, 'audio', recDir, filename)
  const url = `${upstreamBase}/${rec.subfolder}/${filename}`

  try {
    await fsp.access(localPath)
  } catch {
    await proxyAndServe(response, localPath, url)
    return
  }

  console.log(`[CACHE_HIT] ${localPath}`)
  await serveFile(response, localPath)
}

async function handleImage(
  request: HyperExpress.Request,
  response: HyperExpress.Response,
  format: 'jpg' | 'png',
): Promise<void> {
  const surah = parseInt(request.path_parameters.surah as string, 10)
  const verse = parseInt(request.path_parameters.verse as string, 10)

  if (surah < 1 || surah > 114) {
    response.status(400)
    response.json({ error: 'Surah must be 1-114' })
    return
  }

  const maxAyah = ayahCount[surah - 1]
  if (verse < 1 || verse > maxAyah) {
    response.status(400)
    response.json({ error: `Verse must be 1-${maxAyah} for surah ${surah}` })
    return
  }

  const filename = `${surah}_${verse}.${format}`
  const subdir = format === 'jpg' ? 'QuranText_jpg' : 'quranpngs'
  const localPath = path.join(config.mediaDir, 'images', format, filename)
  const url = `${upstreamBase}/${subdir}/${filename}`

  try {
    await fsp.access(localPath)
  } catch {
    await proxyAndServe(response, localPath, url)
    return
  }

  console.log(`[CACHE_HIT] ${localPath}`)
  await serveFile(response, localPath)
}

server.get('/audio/:reciterId/:surah/:verse', handleAudio)
server.get('/images/jpg/:surah/:verse', (req, res) => handleImage(req, res, 'jpg'))
server.get('/images/png/:surah/:verse', (req, res) => handleImage(req, res, 'png'))

server.get('/recitations', (_req, res) => {
  res.json(recitations)
})

server.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

;(async () => {
  try {
    await server.listen(config.port)
    console.log(`EveryAyah Proxy listening on http://localhost:${config.port}`)
  } catch (err) {
    console.error('Failed to start server:', err)
    process.exit(1)
  }
})()
