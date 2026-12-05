# TaskFlow API — Proje Tanıtım Dokümanı

## 1. Amaç ve Senaryo
TaskFlow API, yazılım ekiplerinin görev (task), öncelik, durum, atanan kişi ve proje bilgilerini yönetebilmesi için tasarlanmış hafif ve bakımı kolay bir RESTful backend servisidir. Proje, katmanlı mimari, giriş doğrulama, merkezi hata yönetimi, istek izlenebilirliği (request ID loglaması) ve otomatik test pratiklerini tek bir referans API altında birleştirir.

## 2. Sistem Özellikleri
- **Tam Görev CRUD:** Görev oluşturma, listeleme, tekil sorgulama, kısmi güncelleme (`PATCH`) ve silme.
- **Gelişmiş Listeleme:** `status`, `priority`, `assignee` filtreleri, `title`/`description` araması, sıralama (`createdAt`, `updatedAt`, `title`) ve isteğe bağlı sayfalama (`page`, `limit`).
- **Raporlama:** `/api/reports/summary` üzerinden toplam ve duruma göre görev dağılımı.
- **Gözlemlenebilirlik:** Her istekte benzersiz `X-Request-Id` başlığı, zaman damgası, durum kodu ve yanıt süresi loglaması.
- **Güvenli Dosya Kalıcılığı:** Tek süreç içi Promise kuyruğu ve geçici dosya + atomik `rename` ile JSON kalıcılığı.

## 3. Mimari Özet
İstek akışı tek yönlü ve ayrıştırılmış sorumluluklarla ilerler:

`Route -> Middleware (Logger / Validate) -> Controller -> Service -> Repository (tasks.json)`

- **Route:** HTTP metodu, yol tanımı ve middleware sırası.
- **Middleware:** İstek loglama, şema doğrulama (`req.validated`), 404 ve merkezi hata yakalama.
- **Controller:** Yalnızca doğrulanmış `req.validated` verisini okuyup `service` katmanını çağırır ve standart JSON yanıt zarfı (`envelope`) döner.
- **Service:** İş kuralları (`id`, `createdAt`, `updatedAt` üretimi, filtreleme, sıralama, sayfalama, `404` kararları).
- **Repository:** `src/data/tasks.json` dosyasına seri kuyruk üzerinden güvenli okuma ve yazma.

## 4. Veri Modeli (`Task`)
| Alan | Tip | Zorunlu | Açıklama |
|---|---|---|---|
| `id` | string (UUID) | Otomatik | Sunucu üretir, değiştirilemez |
| `title` | string | Evet | Trim sonrası 1–120 karakter |
| `description` | string | Hayır | En fazla 1000 karakter, varsayılan `""` |
| `status` | enum | Hayır | `pending` (varsayılan), `in-progress`, `completed` |
| `priority` | enum | Hayır | `low`, `medium` (varsayılan), `high` |
| `assignee` | string \| null | Hayır | En fazla 60 karakter veya `null` |
| `project` | string \| null | Hayır | En fazla 60 karakter veya `null` |
| `createdAt` | ISO-8601 | Otomatik | Sunucu üretir, değiştirilemez |
| `updatedAt` | ISO-8601 | Otomatik | Her güncellemede sunucu yeniler |

## 5. Endpoint Listesi
- `GET /health` — Servis sağlık kontrolü
- `POST /api/tasks` — Yeni görev oluşturma (`201`)
- `GET /api/tasks` — Görev listeleme, filtreleme, arama, sıralama ve sayfalama (`200`)
- `GET /api/tasks/:id` — Tek görev getirme (`200` / `404`)
- `PATCH /api/tasks/:id` — Kısmi güncelleme (`200` / `400` / `404`)
- `DELETE /api/tasks/:id` — Görev silme (`200` / `404`)
- `GET /api/reports/summary` — Durum bazlı özet rapor (`200`)

## 6. Bilinçli Olarak Kapsam Dışı Bırakılanlar
- Kimlik doğrulama ve yetkilendirme (JWT / RBAC)
- Ayrı `User` ve `Project` kaynakları (bu sürümde görev içinde metin alanı olarak tutulur)
- Veritabanı motoru (kalıcılık katmanı yalnızca `task.repository.js` içinde izole edilmiştir; PostgreSQL geçişi üst katmanları etkilemez)
- Rate limiting, CORS ve `helmet` yapılandırmaları
