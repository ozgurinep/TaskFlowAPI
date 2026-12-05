# TaskFlow API

Node.js ve **Express 4** kullanılarak geliştirilmiş, katmanlı mimariye sahip görev yönetimi (Task Management) REST API servisi.

## Gereksinimler

- **Node.js:** `>=22.9` (önerilen: `26` LTS — `.nvmrc` içinde tanımlıdır)
- **Framework:** Express 4 (`express: ^4`)

## Kurulum

```bash
git clone <repo-url>
cd taskflow
npm install
```

İsteğe bağlı olarak `.env.example` dosyasını kopyalayarak ortam değişkenlerini özelleştirebilirsiniz:

```bash
cp .env.example .env
```

## Çalıştırma ve Test

```bash
# Geliştirme modu (node --watch)
npm run dev

# Üretim / normal başlatma
npm start

# Otomatik testler (node:test + supertest)
npm test
```

## Endpointler

| Metot | Yol | Açıklama | Başarı | Hata |
|---|---|---|---|---|
| `GET` | `/health` | Servis sağlık kontrolü | `200` | — |
| `POST` | `/api/tasks` | Yeni görev oluşturur | `201` | `400`, `413` |
| `GET` | `/api/tasks` | Görevleri listeler (filtre/sıralama/sayfalama) | `200` | `400` |
| `GET` | `/api/tasks/:id` | Tek bir görevi getirir | `200` | `404` |
| `PATCH` | `/api/tasks/:id` | Görevi kısmen günceller | `200` | `400`, `404`, `413` |
| `DELETE` | `/api/tasks/:id` | Görevi siler | `200` | `404` |
| `GET` | `/api/reports/summary` | Toplam ve duruma göre görev sayıları | `200` | — |

### Query Parametreleri (`GET /api/tasks`)

- `status`: `pending` | `in-progress` | `completed`
- `priority`: `low` | `medium` | `high`
- `assignee`: Atanan kişi (büyük/küçük harf duyarsız, boş olamaz)
- `search`: `title` ve `description` içinde arama (en fazla 100 karakter, boş olamaz)
- `sort`: `createdAt`, `updatedAt`, `title` (azalan sıralama için başına `-` ekleyin, örn. `-createdAt`)
- `page` ve `limit`: Pozitif güvenli tam sayı (`limit` en fazla `100`). Gönderilmezse tüm kayıtlar döner; biri gönderilirse varsayılanlar `page=1`, `limit=10`.

### Örnek İstek ve Yanıt

**İstek (`POST /api/tasks`):**

```json
{
  "title": "Logger middleware geliştirilmesi",
  "description": "Tüm HTTP isteklerini loglar.",
  "priority": "high",
  "assignee": "Musa",
  "project": "TaskFlow API"
}
```

**Yanıt (`201 Created`):**

```json
{
  "success": true,
  "message": "Görev başarıyla oluşturuldu.",
  "data": {
    "id": "b7e1c1f2-6d57-4a8a-9d0e-3f9a2c1e5a10",
    "title": "Logger middleware geliştirilmesi",
    "description": "Tüm HTTP isteklerini loglar.",
    "status": "pending",
    "priority": "high",
    "assignee": "Musa",
    "project": "TaskFlow API",
    "createdAt": "2026-12-05T12:00:00.000Z",
    "updatedAt": "2026-12-05T12:00:00.000Z"
  }
}
```

## Klasör Yapısı ve Katmanlar

- `src/config/env.js`: Ortam değişkeni doğrulama ve konfigürasyon
- `src/constants/task.js`: Enum değerleri ve sınır sabitleri
- `src/validators/task.validator.js`: Body ve query şema doğrulaması
- `src/middlewares/`: Logger (`X-Request-Id`), validation (`req.validated`), 404 ve merkezi hata yakalayıcı
- `src/controllers/`: HTTP istek/yanıt yönetimi
- `src/services/`: İş mantığı, ID/zaman damgası üretimi, filtre/sıralama/sayfalama
- `src/repositories/`: Promise kuyruğu + geçici dosya `rename` ile JSON kalıcılığı (`src/data/tasks.json`)
- `src/routes/`: Express router tanımları
- `src/utils/`: `AppError` ve `asyncHandler`

## Hata Kodları

| HTTP | `error.code` | Açıklama |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Geçersiz alan değeri veya eksik zorunlu alan |
| `400` | `UNKNOWN_FIELDS` | İzin verilmeyen body alanı veya query parametresi |
| `400` | `INVALID_JSON` | Bozuk JSON gövdesi |
| `404` | `TASK_NOT_FOUND` | Belirtilen ID ile görev bulunamadı |
| `404` | `ROUTE_NOT_FOUND` | Tanımlı olmayan endpoint |
| `413` | `PAYLOAD_TOO_LARGE` | İstek gövdesi `100kb` sınırını aşıyor |
| `500` | `INTERNAL_ERROR` | Beklenmeyen sunucu hatası |

## Bilinen Sınırlılıklar

- Kimlik doğrulama ve yetkilendirme yoktur (kapsam dışıdır).
- Veri deposu tek bir JSON dosyasıdır (`src/data/tasks.json`). Kuyruk (okuma ve yazma dahil) yalnızca tek Node.js süreci içinde serileştirme sağlar; çoklu instance için PostgreSQL gibi bir veritabanı gerekir.
- `rename` ile yazma süreç çökmesine karşı dosya bütünlüğünü korur; ancak disk seviyesinde `fsync` garantisi vermez. Çökme anında geride `tasks.json.tmp` kalabilir.
- Rate limiting, CORS ve `helmet` yapılandırmaları eklenmemiştir.

## Postman Koleksiyonu

Hazır koleksiyon dosyası: [`docs/postman/TaskFlow.postman_collection.json`](docs/postman/TaskFlow.postman_collection.json)
