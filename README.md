# proxy-everyayah

> Caching proxy server for [EveryAyah.com](https://everyayah.com) — Quran recitation audio & verse images.

## Base URL

```
{BASE_URL}
```

Replace `{BASE_URL}` with your server address.

| Environment | Example                     |
| ----------- | --------------------------- |
| Development | `http://localhost:3000`     |
| Production  | `https://proxy.example.com` |

---

## Endpoints

### Audio

```
GET {BASE_URL}/audio/{reciterId}/{surah}/{verse}
```

Get ayah-by-ayah recitation audio (MP3).

| Field       | Type     | Range                 | Description                     |
| ----------- | -------- | --------------------- | ------------------------------- |
| `reciterId` | `number` | 1–79                  | Reciter ID. See `/recitations`. |
| `surah`     | `number` | 1–114                 | Surah number.                   |
| `verse`     | `number` | 1–{max ayah of surah} | Verse number.                   |

```
GET {BASE_URL}/audio/{reciterId}/{surah}/{verse}
Accept-Ranges: bytes
Cache-Control: public, max-age=31536000, immutable
```

**Response:** `audio/mpeg`

---

### Image — JPG

```
GET {BASE_URL}/images/jpg/{surah}/{verse}
```

Get verse text image in JPG format.

**Response:** `image/jpeg`

### Image — PNG (High Res)

```
GET {BASE_URL}/images/png/{surah}/{verse}
```

Get verse text image in high resolution PNG.

**Response:** `image/png`

| Field   | Type     | Range                 | Description   |
| ------- | -------- | --------------------- | ------------- |
| `surah` | `number` | 1–114                 | Surah number. |
| `verse` | `number` | 1–{max ayah of surah} | Verse number. |

---

### Recitations

```
GET {BASE_URL}/recitations
```

Returns all available reciters (qari).

**Response:**

```json
{
  "5": {
    "id": 5,
    "subfolder": "Abdullah_Basfar_64kbps",
    "name": "Abdullah Basfar",
    "bitrate": "64kbps"
  },
  "14": {
    "id": 14,
    "subfolder": "Alafasy_64kbps",
    "name": "Alafasy",
    "bitrate": "64kbps"
  }
}
```

---

### Health Check

```
GET {BASE_URL}/health
```

**Response:**

```json
{
  "status": "ok"
}
```

---

## Errors

All endpoints return 4xx with JSON body on validation failure.

```json
// Reciter not found
{ "error": "Reciter not found" }

// Surah out of range
{ "error": "Surah must be 1-114" }

// Verse out of range
{ "error": "Verse must be 1-7 for surah 1" }
```

| Status | Reason               |
| ------ | -------------------- |
| 400    | Invalid surah/verse. |
| 404    | Reciter not found.   |

---

## Data

### Ayah count per surah

```javascript
[
  7, // 1   Al-Fatihah
  286, // 2   Al-Baqarah
  200, // 3   Ali 'Imran
  176, // 4   An-Nisa'
  120, // 5   Al-Ma'idah
  165, // 6   Al-An'am
  206, // 7   Al-A'raf
  75, // 8   Al-Anfal
  129, // 9   At-Tawbah
  109, // 10  Yunus
  // ... see src/recitations.ts for full list
];
```

---

## Caching

| Request | Source                      | Latency  |
| ------- | --------------------------- | -------- |
| 1st     | Download from everyayah.com | ~0.5–5s  |
| Next    | Local disk (`media/`)       | ~20–30ms |

Files are served with `Cache-Control: public, max-age=31536000, immutable`.

---

## Client Example

### TypeScript

```typescript
const BASE_URL = import.meta.env.VITE_PROXY_URL; // or hardcode

interface Recitation {
  id: number;
  name: string;
  bitrate: string;
}

async function getRecitations(): Promise<Record<number, Recitation>> {
  const res = await fetch(`${BASE_URL}/recitations`);
  return res.json();
}

function getAudioUrl(reciterId: number, surah: number, verse: number): string {
  return `${BASE_URL}/audio/${reciterId}/${surah}/${verse}`;
}

function getImageUrl(
  surah: number,
  verse: number,
  format: "jpg" | "png" = "jpg",
): string {
  return `${BASE_URL}/images/${format}/${surah}/${verse}`;
}
```

### React

```tsx
function AyahDisplay({
  surah,
  verse,
  reciterId,
}: {
  surah: number;
  verse: number;
  reciterId: number;
}) {
  return (
    <div>
      <img src={getImageUrl(surah, verse)} alt={`${surah}:${verse}`} />
      <audio controls src={getAudioUrl(reciterId, surah, verse)} />
    </div>
  );
}
```

---

## Deployment

### Build

```bash
npm run build
```

### PM2

```bash
pm2 start ecosystem.config.cjs
```

### Environment Variables

| Variable    | Default   | Description            |
| ----------- | --------- | ---------------------- |
| `PORT`      | `3000`    | Server port.           |
| `MEDIA_DIR` | `./media` | Media cache directory. |
