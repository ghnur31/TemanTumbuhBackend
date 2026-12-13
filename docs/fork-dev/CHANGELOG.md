# Changelog fork dev

Perbaikan di fork, dikelompokkan per batch. ID mengacu ke laporan Gap Backend.

## Batch 1 — Bug kecil, dampak besar

### N19 — Login & refresh acak gagal 500 karena refresh token kembar

**Masalah.** Refresh token adalah JWT `{ id, type }` dengan `iat` per detik dan tanpa id unik.
Dua token untuk user yang sama dalam detik yang sama identik, hash-nya bentrok di unique index
`refresh_tokens_token_hash_idx` → `500 duplicate key`. Di server dev: 5 dari 8 login berurutan gagal.
Di `rotate()` token lama dihapus sebelum token baru dibuat, jadi saat bentrok sesi user ikut hilang.

**Perbaikan.**
- `utils/jwt.js` — `signRefreshToken` memberi `jwtid: crypto.randomUUID()`.
- `services/refreshTokenService.js` — `rotate()` menerbitkan token baru dulu, lalu mengklaim token
  lama lewat delete atomik. Bila token lama sudah diklaim request lain (refresh bersamaan), token baru
  dibatalkan dan dibalas `401`. Satu refresh token tetap sekali pakai, dan sesi tidak hilang bila
  penerbitan gagal.
- `models/refreshTokenModel.js` — `removeByTokenHash` mengembalikan `true` bila ada row terhapus.

**Migrasi.** Tidak ada.

**Hasil uji (lokal).**

| Skenario | Sebelum | Sesudah |
|---|---|---|
| 15 login berurutan cepat | ±50% gagal 500 | 15/15 sukses |
| 10 login bersamaan | sebagian gagal | 10/10 sukses |
| Refresh berurutan 3× | 200 | 200 |
| Token lama dipakai ulang | 401 | 401, token baru tetap valid |
| 6 refresh bersamaan, token sama | 500 / sesi hilang | 1× 200, 5× 401, tidak ada token yatim |

**Dampak ke FE.** Tidak ada perubahan kontrak. Workaround FE (ulang login/register sekali saat
`500 duplicate key`, `client/src/services/authService.ts`) aman dibiarkan dan bisa dicabut setelah
server dev memakai perbaikan ini.

**Token lama.** Refresh token yang sudah terbit sebelum perbaikan tetap valid sampai kedaluwarsa.

### N20 — Refresh token diterima sebagai access token

**Masalah.** Access dan refresh token ditandatangani `JWT_SECRET` yang sama, dan `authenticate` tidak
mengecek jenis token. Refresh token (`{ id, type: "refresh" }`, umur 30 hari) lolos sebagai access
token di semua endpoint, dan tetap berlaku walaupun sudah di-logout (middleware tidak mengecek DB).

**Perbaikan.**
- `middlewares/authenticate.js` — token dengan `type: "refresh"` ditolak `401` di `authenticate`,
  dan diperlakukan anonim di `optionalAuthenticate`.

**Migrasi.** Tidak ada.

**Hasil uji (lokal).**

| Skenario | Sebelum | Sesudah |
|---|---|---|
| `GET /auth/me` pakai access token | 200 | 200 |
| `GET /auth/me` pakai refresh token | 200 | 401 |
| Feed (auth opsional) pakai refresh token | dianggap login | dianggap anonim (200) |

**Dampak ke FE.** Tidak ada; FE selalu mengirim access token.

### N3 — User nonaktif masih bisa login dan memakai aplikasi

**Masalah.** `is_active = false` hanya menyembunyikan user dari daftar. Login, refresh, Google
exchange, dan semua endpoint ber-auth tetap jalan untuk akun nonaktif.

**Perbaikan.**
- `services/authService.js` — `login`, `refresh`, callback Google, dan `exchange` menolak akun
  nonaktif dengan `403 "Akun Anda dinonaktifkan. Hubungi admin."`. Cek dilakukan setelah password
  terverifikasi, jadi status akun tidak bocor ke yang salah password (tetap `401`).
- `services/rbacService.js` — `getUserAccess` ikut membaca `is_active` (masuk cache RBAC yang sama).
  `is_active NULL` dianggap aktif.
- `middlewares/authenticate.js` — akun nonaktif ditolak `401` (supaya client mencoba refresh, gagal,
  lalu mengakhiri sesi). `optionalAuthenticate` memperlakukannya sebagai anonim.
- `services/userService.js` — saat admin mengubah `is_active`, cache RBAC user dibuang; saat
  dinonaktifkan, semua refresh token user dicabut. Efeknya langsung, tidak menunggu TTL cache.

**Migrasi.** Tidak ada.

**Hasil uji (lokal).**

| Skenario | Sebelum | Sesudah |
|---|---|---|
| Access token lama setelah dinonaktifkan | 200 | 401 "Akun Anda dinonaktifkan" |
| Refresh setelah dinonaktifkan | 200 | 401 (token sudah dicabut) |
| Login ulang, password benar | 200 | 403 "Akun Anda dinonaktifkan" |
| Login, password salah | 401 | 401 |
| Diaktifkan lagi → login → `/auth/me` | 200 | 200 |

**Dampak ke FE.** Tidak ada perubahan kontrak. Pesan `403` dari login tampil apa adanya di form login.

### N5 — Secret JWT diam-diam jatuh ke nilai bawaan

**Masalah.** `JWT_SECRET || "default_secret"` (di `utils/jwt.js` dan dua kali di `authenticate.js`)
dan `OAUTH_STATE_SECRET || "oauth_state_secret"`. Bila env lupa diisi, server tetap jalan dengan
secret yang tertulis di kode publik, jadi siapa pun bisa membuat token admin palsu.

**Perbaikan.**
- `config/secrets.js` (baru) — `JWT_SECRET` dan `OAUTH_STATE_SECRET` wajib ada, minimal 32
  karakter, dan bukan nilai contoh (`default_secret`, `oauth_state_secret`, placeholder
  `.env.example`). Kalau tidak, server berhenti saat start dengan pesan cara membuat secret.
- `utils/jwt.js`, `services/authService.js` memakai secret dari `config/secrets.js`.
- `middlewares/authenticate.js` memakai `verifyAccessToken` (tidak lagi menulis secret sendiri).

**Migrasi.** Tidak ada. **Env:** `JWT_SECRET` dan `OAUTH_STATE_SECRET` harus string acak ≥ 32
karakter. Mengganti `JWT_SECRET` membuat semua sesi lama tidak valid (user login ulang).

**Hasil uji (lokal).**

| Skenario | Sebelum | Sesudah |
|---|---|---|
| Start tanpa `JWT_SECRET` | jalan pakai `default_secret` | berhenti, exit 1 |
| Start dengan `JWT_SECRET=default_secret` | jalan | berhenti, exit 1 |
| Start dengan secret < 32 karakter | jalan | berhenti, exit 1 |
| Token palsu ditandatangani `default_secret` | diterima (bila env kosong) | 403 |
| Login, refresh, `/auth/me`, feed, admin | 200 | 200 |

**Dampak ke FE.** Tidak ada.

### G6 — Endpoint publik membocorkan DATABASE_KEY

**Masalah.** `GET /api/realtime/config` (tanpa login) mengirim `DATABASE_URL` dan `DATABASE_KEY`
apa adanya. `DATABASE_KEY` adalah key yang dipakai server; bila isinya `service_role` (seperti di
lokal dan lazimnya di produksi), siapa pun dapat akses penuh ke database, melewati RLS. Di server dev
tim kebetulan berisi key `anon`, tetapi tetap menyingkap seluruh skema lewat OpenAPI PostgREST.

**Perbaikan.**
- `services/realtimeService.js` — key untuk client diambil dari env baru `SUPABASE_ANON_KEY`
  (URL dari `SUPABASE_PUBLIC_URL`, default `DATABASE_URL`), tidak pernah dari `DATABASE_KEY`.
  Key dicek: hanya `anon` (JWT) atau `sb_publishable_…` yang diterima; `service_role` /
  `sb_secret_…` ditolak. Bila kosong atau ditolak, respons berisi `enabled: false` dan key `null`.
- `supabase/migrations/20261213000000_realtime_public_read.sql` — realtime menghormati RLS, jadi
  anon diberi `SELECT` + policy baca publik khusus `likes` dan `comments` (memang tampil publik di
  feed). Tabel lain tetap tertutup untuk anon.
- `docs/swagger.js` — skema `RealtimeConfig` menambah `enabled`, key/URL nullable.

**Migrasi.** `20261213000000_realtime_public_read.sql`. **Env:** `SUPABASE_ANON_KEY` (wajib bila
realtime dipakai), `SUPABASE_PUBLIC_URL` (opsional).

**Hasil uji (lokal).**

| Skenario | Sebelum | Sesudah |
|---|---|---|
| `/api/realtime/config` tanpa `SUPABASE_ANON_KEY` | kirim `DATABASE_KEY` (service_role) | `enabled: false`, key `null` |
| `SUPABASE_ANON_KEY` diisi service_role / `sb_secret_` | — | ditolak, `enabled: false` |
| `SUPABASE_ANON_KEY` diisi anon | — | `enabled: true`, key role `anon` |
| Anon baca `users`, `refresh_tokens`, `posts` | — | 0 baris (RLS) |
| Realtime anon: like, unlike, komentar | — | event INSERT/DELETE diterima |

**Dampak ke FE.** FE belum memakai endpoint ini. Saat dipakai: cek `enabled` dulu, dan jangan
mengandalkan key yang dikirim untuk membaca tabel selain `likes`/`comments`.

## Setup lokal

### BE lokal terisolasi dari `.env` tim; Google & R2 opsional

**Masalah.** `server.js` memanggil `dotenv/config`, yang selalu membaca `.env`. Saat `dev:local`
jalan dengan `--env-file=.env.development.local`, variabel yang tidak ada di file lokal diambil
dari `.env` milik tim: `JWT_SECRET`, Google OAuth, dan kredensial R2. Upload gambar dari lokal
masuk ke bucket R2 tim. Sebaliknya, tanpa env Google/R2 server langsung `process.exit(1)`.

**Perbaikan.**
- `.env.development.local` memakai `DOTENV_CONFIG_PATH=.env.development.local`, jadi `dotenv`
  membaca file lokal yang sama, bukan `.env` tim. Template ada di `supabase/README.md`.
- `config/google.js` — tanpa env Google server tetap jalan; `GET /auth/google` dan callback
  membalas `503 "Login Google belum dikonfigurasi di server."`.
- `config/r2.js`, `services/mediaService.js` — tanpa env R2 server tetap jalan; upload gambar
  membalas `503 "Upload gambar belum dikonfigurasi di server."`, hapus file di-skip.

**Catatan.** Post bergambar yang gagal upload tetap meninggalkan post tanpa gambar (Gap N12).
