# Fork dev — eksperimen backend versi sendiri

Dokumentasi khusus branch `dev` di fork `ghnur31/TemanTumbuhBackend`.
**Terpisah** dari `dev-CHANGELOG.md` milik tim dan dari laporan
[Gap Backend Teman Tumbuh](https://claude.ai/artifact/Sbe7RunziPiTuwTKHRwzuN).

- **Gap Backend** = daftar masalah di server dev tim (untuk tim BE). Tidak diisi progres fork.
- **Folder ini** = apa yang diperbaiki/ditambah di fork, cara menjalankannya, dan dampaknya ke FE.

## Isi

| File | Isi |
|---|---|
| [CHANGELOG.md](CHANGELOG.md) | Perbaikan per ID gap (N…/G…), migrasi yang perlu dijalankan, dampak ke FE |
| [../../supabase/README.md](../../supabase/README.md) | Menjalankan Supabase + BE lokal |

## Aturan main

1. Satu commit per gap, ID di judul: `fix(N19): …`, supaya bisa di-cherry-pick jadi PR ke upstream.
2. Perubahan skema = file migrasi baru di `supabase/migrations/` (jangan ubah migrasi lama).
3. Kontrak API diusahakan tetap kompatibel dengan FE `main` (yang memakai server dev tim).
4. Tidak memakai data, key, atau secret milik server dev tim. Akun & layanan (Supabase, R2,
   Google OAuth, hosting) memakai milik sendiri; env di `.env.*.local` (di-ignore git).

## Tahapan

| Tahap | Lingkungan | Status |
|---|---|---|
| 0 | Supabase lokal (Docker) + BE lokal + FE lokal | Berjalan |
| 1 | R2 & Google OAuth milik sendiri, disambungkan ke BE lokal | Belum |
| 2 | Online: Supabase Cloud + BE & FE di Vercel (upload via presigned URL) | Belum |
