import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  mediaDir: path.resolve(process.env.MEDIA_DIR || './media'),
  upstreamBase: 'https://everyayah.com/data',
}

for (const dir of ['audio', 'images/jpg', 'images/png']) {
  const full = path.join(config.mediaDir, dir)
  if (!existsSync(full)) mkdirSync(full, { recursive: true })
}
