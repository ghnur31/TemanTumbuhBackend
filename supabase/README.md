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
```

Port 4000, bukan 5000 (di Windows 5000 sering dipakai sistem).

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
