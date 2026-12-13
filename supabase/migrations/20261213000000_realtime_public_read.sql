-- Gap G6: client berlangganan realtime memakai key publik (anon), bukan service_role.
-- Realtime postgres_changes menghormati RLS, jadi anon butuh izin SELECT pada tabel
-- yang disiarkan. likes & comments memang tampil publik di feed; tabel lain tetap
-- tertutup (RLS aktif tanpa policy).

grant select on public.likes, public.comments to anon, authenticated;

create policy "likes dapat dibaca publik" on public.likes
    for select to anon, authenticated using (true);

create policy "comments dapat dibaca publik" on public.comments
    for select to anon, authenticated using (true);
