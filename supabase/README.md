# Backend lokal (eksperimen, branch `dev` fork)

Menjalankan BE di localhost dengan Supabase lokal (Docker), tanpa menyentuh server dev tim.

```
Next.js :3000  →  /bff proxy  →  BE Express :4000  →  Supabase API :54321  →  Postgres :54322
                                                     Studio (dashboard) :54323
```

## Skema

`migrations/20261212000000_schema_server_dev.sql` disamakan dengan Supabase server dev
(kolom, tipe, nullability, default, PK, FK — dibaca dari OpenAPI PostgREST, 12 Des 2026).
Index unik, ON DELETE, check, trigger, isi fungsi RPC, RLS & grant **tidak terbaca** dari sana,
jadi disimpulkan dari kode BE. Cocokkan dengan `supabase db dump` dari server dev bila ada.

`seed.sql`: role (Admin = 1, User = 2) & permission dengan ID yang sama dengan server dev,
kategori/agenda/FAQ contoh, dan akun tes khusus lokal:

| Email | Password | Role |
|---|---|---|
| `admin-lokal@temantumbuh.test` | `admin-lokal-123` | Admin |
| `user-lokal@temantumbuh.test` | `user-lokal-123` | User |

## Setup sekali

Buat `.env.development.local` (sudah di-ignore git):

```
PORT=4000
CORS_ORIGINS=http://localhost:3000
DATABASE_URL=http://127.0.0.1:54321
DATABASE_KEY=<SERVICE_ROLE_KEY dari `npm run db:status`>

# Wajib: server.js memanggil dotenv/config yang defaultnya membaca .env milik tim.
# Tanpa baris ini BE lokal diam-diam memakai JWT_SECRET, Google OAuth, dan R2 tim.
DOTENV_CONFIG_PATH=.env.development.local
DOTENV_CONFIG_QUIET=true

# Wajib, min. 32 karakter acak (server menolak start bila kosong/lemah, Gap N5):
#   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
JWT_SECRET=<acak>
OAUTH_STATE_SECRET=<acak>

# Key PUBLIK untuk realtime di browser: ANON_KEY dari `npm run db:status` (Gap G6).
# Jangan isi service_role / sb_secret_ — server menolaknya dan mematikan realtime.
SUPABASE_ANON_KEY=<ANON_KEY>
# SUPABASE_PUBLIC_URL=…  (opsional; default DATABASE_URL)

# Opsional, isi dengan akun milik sendiri (bukan milik tim):
# GOOGLE_CLIENT_ID=… GOOGLE_CLIENT_SECRET=… GOOGLE_CALLBACK_URL=… FRONTEND_REDIRECT_URL=…
# R2_ACCOUNT_ID=… R2_ACCESS_KEY_ID=… R2_SECRET_ACCESS_KEY=… R2_BUCKET_NAME=… R2_PUBLIC_URL=…
```

Port 4000, bukan 5000 (di Windows 5000 sering dipakai sistem).

Tanpa env Google, `/auth/google` membalas `503`. Tanpa env R2, post bergambar membalas `503`
(post teks tetap jalan).

## Menjalankan

Docker Desktop harus menyala.

1. `npm run db:start` — Supabase lokal (pertama kali: menerapkan migrasi + seed)
2. `npm run dev:local` — BE di :4000 memakai `.env.development.local`
   (`npm run dev` biasa membaca `.env` → server tim)
3. FE (folder `client`), PowerShell:
   ```
   $env:API_PROXY_TARGET="http://localhost:4000"; npm run dev
   ```

| Perintah | Fungsi |
|---|---|
| `npm run db:stop` | Matikan Supabase lokal (data tetap) |
| `npm run db:reset` | Hapus data, terapkan ulang migrasi + seed |
| `npm run db:status` | URL & key lokal |

Container Supabase memakai restart policy `unless-stopped`: kalau Docker ditutup saat
container jalan, Docker menyalakannya lagi saat dibuka. Matikan dengan `npm run db:stop`,
bukan tombol stop di Docker Desktop. Analytics (vector) & edge runtime dimatikan di
`config.jsonc` karena tidak dipakai dan container vector sempat restart terus.
