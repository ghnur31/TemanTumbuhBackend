-- Data awal Supabase LOKAL. Dijalankan otomatis oleh `supabase start`
-- (pertama kali) dan `supabase db reset`.
-- ID role & permission disamakan dengan server dev (12 Des 2026):
-- kode BE memakai ADMIN_ROLE_ID = 1 (constants/roles.js).

-- Katalog permission — HARUS sama dengan src/constants/permissions.js
insert into public.permissions (id, key, resource, description) overriding system value values
  ( 1, 'posts:create',        'posts',      'Membuat post'),
  ( 2, 'posts:update:own',    'posts',      'Mengubah post milik sendiri'),
  ( 3, 'posts:delete:own',    'posts',      'Menghapus post milik sendiri'),
  ( 4, 'posts:delete:any',    'posts',      'Menghapus post milik siapa saja'),
  ( 5, 'comments:create',     'comments',   'Menulis komentar'),
  ( 6, 'comments:delete:own', 'comments',   'Menghapus komentar milik sendiri'),
  ( 7, 'comments:delete:any', 'comments',   'Menghapus komentar milik siapa saja'),
  ( 8, 'likes:toggle',        'likes',      'Like / unlike post'),
  ( 9, 'users:read:inactive', 'users',      'Melihat user non-aktif pada daftar user'),
  (10, 'users:update:own',    'users',      'Mengubah profil sendiri'),
  (11, 'users:update:any',    'users',      'Mengubah profil user lain'),
  (12, 'users:delete:own',    'users',      'Menghapus akun sendiri'),
  (13, 'users:delete:any',    'users',      'Menghapus akun user lain'),
  (14, 'users:manage_status', 'users',      'Mengaktifkan / menonaktifkan user (is_active)'),
  (15, 'users:assign_role',   'users',      'Mengubah role milik user'),
  (19, 'roles:read',          'roles',      'Melihat daftar role dan permission'),
  (20, 'roles:manage',        'roles',      'Membuat, mengubah, menghapus role dan mengatur permission-nya'),
  (21, 'categories:create',   'categories', 'Membuat kategori'),
  (22, 'categories:update',   'categories', 'Mengubah kategori'),
  (23, 'categories:delete',   'categories', 'Menghapus kategori'),
  (24, 'agendas:create',      'agendas',    'Membuat agenda'),
  (25, 'agendas:update',      'agendas',    'Mengubah agenda'),
  (26, 'agendas:delete',      'agendas',    'Menghapus agenda');

-- Role bawaan, sama dengan server dev.
insert into public.roles (id, name, slug, description, is_system, is_default, is_superadmin) overriding system value values
  (1, 'Admin', 'admin', 'Akses penuh ke seluruh fitur (bypass semua permission)', true, false, true),
  (2, 'User',  'user',  'Role standar untuk pengguna terdaftar',                  true, true,  false);

-- Lanjutkan sequence identity setelah id eksplisit di atas.
select setval(pg_get_serial_sequence('public.permissions', 'id'), (select max(id) from public.permissions));
select setval(pg_get_serial_sequence('public.roles', 'id'), (select max(id) from public.roles));

-- Admin: semua permission (superadmin sebenarnya bypass, tapi disamakan dengan server dev).
insert into public.role_permissions (role_id, permission_id)
select 1, id from public.permissions;

-- User: izin dasar.
insert into public.role_permissions (role_id, permission_id)
select 2, id from public.permissions where key in (
  'posts:create', 'posts:update:own', 'posts:delete:own',
  'comments:create', 'comments:delete:own',
  'likes:toggle',
  'users:update:own', 'users:delete:own'
);

-- Kategori contoh (server dev saat ini hanya punya "Nature").
insert into public.categories (name, slug) values
  ('Nature',        'nature'),
  ('Cerita Harian', 'cerita-harian'),
  ('Self-Care',     'self-care');

-- Akun tes KHUSUS LOKAL (bukan akun server dev):
--   admin-lokal@temantumbuh.test / admin-lokal-123  (role Admin)
--   user-lokal@temantumbuh.test  / user-lokal-123   (role User)
insert into public.users (username, email, password_hash, role_id) values
  ('admin_lokal', 'admin-lokal@temantumbuh.test',
   '$2b$10$fYv4At7TQ6.EqUUj51RLvO2ZQBgBLX5jbpCF5xC27pGyxCQ7kKnTi', 1),
  ('user_lokal',  'user-lokal@temantumbuh.test',
   '$2b$10$3Y2qMePfwa7JyMqvFx8VrOfNPEzaCixbYwVp2nn6OprWDM5bFdL7e', 2);

-- Agenda & FAQ contoh.
insert into public.agendas (title, day, event_time, location, status) values
  ('Ngobrol Santai Mingguan', 'rabu',  '20:00', 'Discord Teman Tumbuh', 'published'),
  ('Sesi Journaling Bareng',  'sabtu', '09:00', 'Google Meet',          'published');

insert into public.faqs (question, answer) values
  ('Apa itu Teman Tumbuh?', 'Ruang aman untuk saling dukung dan tumbuh bareng.'),
  ('Apakah gratis?',        'Ya, semua fitur komunitas bisa dipakai gratis.');
