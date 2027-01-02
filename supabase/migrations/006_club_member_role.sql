-- ============================================================================
-- GAÜ Teknoloji Kulübü — 3 Rol (Admin / TEKNOFEST Takımı / Kulüp Üyesi)
-- ve Bölüm + Kategori Bazlı Salt-Okunur Görüntüleme İzinleri
-- Migration: 006_club_member_role.sql
--
-- Roller (profiles.rol):
--   - 'admin'       : Admin (tam yetki)
--   - 'uye'         : TEKNOFEST Takımı (tüm bölümlerde ekleme/düzenleme)
--   - 'kulup_uyesi' : Kulüp Üyesi (yalnızca Admin'in izin verdiği bölüm ve
--                     kategorileri salt-okunur görüntüler; yazma yetkisi yok)
-- ============================================================================

begin;

-- 1) profiles.rol kısıtını 3 role genişlet
alter table public.profiles drop constraint if exists profiles_rol_check;
alter table public.profiles
  add constraint profiles_rol_check check (rol in ('admin', 'uye', 'kulup_uyesi'));

-- 2) Varsayılan Kulüp Üyesi izinleri (varsayılan olarak her şey kapalı; Admin açar)
insert into public.site_settings (anahtar, deger)
values (
  'kulup_izinleri',
  jsonb_build_object(
    'gorevler', false,
    'projeler', false,
    'takvim', false,
    'dokumanlar', false,
    'analiz', false,
    'envanter_butce', false,
    'dokuman_kategorileri', '[]'::jsonb,
    'etkinlik_turleri', '[]'::jsonb
  )
)
on conflict (anahtar) do nothing;

-- 3) Yetki yardımcı fonksiyonları (security definer + search_path = '')
create or replace function private.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and aktif = true
      and rol in ('admin', 'uye')
  );
$$;

create or replace function private.club_can_view(p_bolum text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    private.is_team_member()
    or (
      exists (
        select 1
        from public.profiles
        where id = (select auth.uid())
          and aktif = true
          and rol = 'kulup_uyesi'
      )
      and coalesce(
        (
          select (deger ->> p_bolum)::boolean
          from public.site_settings
          where anahtar = 'kulup_izinleri'
        ),
        false
      )
    );
$$;

create or replace function private.club_can_view_cat(p_bolum text, p_dizi_anahtari text, p_slug text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    private.is_team_member()
    or (
      private.club_can_view(p_bolum)
      and exists (
        select 1
        from public.site_settings s
        where s.anahtar = 'kulup_izinleri'
          and jsonb_typeof(s.deger -> p_dizi_anahtari) = 'array'
          and (s.deger -> p_dizi_anahtari) ? coalesce(p_slug, '')
      )
    );
$$;

revoke all on function private.is_team_member() from public, anon;
revoke all on function private.club_can_view(text) from public, anon;
revoke all on function private.club_can_view_cat(text, text, text) from public, anon;

grant usage on schema private to authenticated;
grant execute on function private.is_team_member() to authenticated;
grant execute on function private.club_can_view(text) to authenticated;
grant execute on function private.club_can_view_cat(text, text, text) to authenticated;

-- 4) RLS Politikalarını Güncelle (Kulüp Üyesi yalnızca izin verilenleri OKUR, asla YAZAMAZ)

-- site_settings: aktif üyeler genel + kulup_izinleri okuyabilir, admin yazar
drop policy if exists site_settings_anon_read on public.site_settings;
create policy site_settings_anon_read on public.site_settings
  for select to anon using (anahtar = 'genel');

drop policy if exists site_settings_member_read on public.site_settings;
create policy site_settings_member_read on public.site_settings
  for select to authenticated
  using (anahtar in ('genel', 'kulup_izinleri') and (select private.is_active_member()));

-- projects & project_members
drop policy if exists projects_member_read on public.projects;
create policy projects_member_read on public.projects
  for select to authenticated
  using (public = true or (select private.club_can_view('projeler')));

drop policy if exists project_members_read on public.project_members;
create policy project_members_read on public.project_members
  for select to authenticated
  using ((select private.club_can_view('projeler')));

-- Jira: board_columns, sprints, epics, issues, issue_subtasks, issue_comments
drop policy if exists board_columns_read on public.board_columns;
create policy board_columns_read on public.board_columns
  for select to authenticated using ((select private.club_can_view('gorevler')));

drop policy if exists sprints_read on public.sprints;
create policy sprints_read on public.sprints
  for select to authenticated using ((select private.club_can_view('gorevler')));

drop policy if exists epics_read on public.epics;
create policy epics_read on public.epics
  for select to authenticated using ((select private.club_can_view('gorevler')));

drop policy if exists issues_read on public.issues;
create policy issues_read on public.issues
  for select to authenticated using ((select private.club_can_view('gorevler')));

drop policy if exists issues_insert on public.issues;
create policy issues_insert on public.issues
  for insert to authenticated with check ((select private.is_team_member()));

drop policy if exists issues_update on public.issues;
create policy issues_update on public.issues
  for update to authenticated
  using ((select private.is_team_member())) with check ((select private.is_team_member()));

drop policy if exists subtasks_member_all on public.issue_subtasks;
drop policy if exists subtasks_read on public.issue_subtasks;
create policy subtasks_read on public.issue_subtasks
  for select to authenticated using ((select private.club_can_view('gorevler')));

drop policy if exists subtasks_team_write on public.issue_subtasks;
create policy subtasks_team_write on public.issue_subtasks
  for all to authenticated
  using ((select private.is_team_member())) with check ((select private.is_team_member()));

drop policy if exists comments_read on public.issue_comments;
create policy comments_read on public.issue_comments
  for select to authenticated using ((select private.club_can_view('gorevler')));

drop policy if exists comments_insert on public.issue_comments;
create policy comments_insert on public.issue_comments
  for insert to authenticated
  with check ((select private.is_team_member()) and yazar = (select auth.uid()));

drop policy if exists comments_delete on public.issue_comments;
create policy comments_delete on public.issue_comments
  for delete to authenticated
  using ((yazar = (select auth.uid()) and (select private.is_team_member())) or (select private.is_admin()));

-- events & event_attendance (kategori bazlı görüntüleme + yalnızca takım yazar)
drop policy if exists events_member_read on public.events;
create policy events_member_read on public.events
  for select to authenticated
  using (
    gorunurluk = 'herkese_acik'
    or (select private.club_can_view_cat('takvim', 'etkinlik_turleri', tur_slug))
  );

drop policy if exists events_member_insert on public.events;
create policy events_member_insert on public.events
  for insert to authenticated with check ((select private.is_team_member()));

drop policy if exists events_member_update on public.events;
create policy events_member_update on public.events
  for update to authenticated
  using ((select private.is_team_member())) with check ((select private.is_team_member()));

drop policy if exists events_owner_or_admin_delete on public.events;
create policy events_owner_or_admin_delete on public.events
  for delete to authenticated
  using ((created_by = (select auth.uid()) and (select private.is_team_member())) or (select private.is_admin()));

drop policy if exists event_attendance_read on public.event_attendance;
create policy event_attendance_read on public.event_attendance
  for select to authenticated using ((select private.club_can_view('takvim')));

drop policy if exists event_attendance_member_write on public.event_attendance;
create policy event_attendance_member_write on public.event_attendance
  for all to authenticated
  using ((select private.is_team_member())) with check ((select private.is_team_member()));

-- documents & document_files (kategori bazlı görüntüleme + yalnızca takım yazar)
drop policy if exists documents_read on public.documents;
create policy documents_read on public.documents
  for select to authenticated
  using ((select private.club_can_view_cat('dokumanlar', 'dokuman_kategorileri', klasor_slug)));

drop policy if exists documents_insert on public.documents;
create policy documents_insert on public.documents
  for insert to authenticated with check ((select private.is_team_member()));

drop policy if exists documents_update on public.documents;
create policy documents_update on public.documents
  for update to authenticated
  using ((yazar = (select auth.uid()) and (select private.is_team_member())) or (select private.is_admin()))
  with check ((yazar = (select auth.uid()) and (select private.is_team_member())) or (select private.is_admin()));

drop policy if exists documents_delete on public.documents;
create policy documents_delete on public.documents
  for delete to authenticated
  using ((yazar = (select auth.uid()) and (select private.is_team_member())) or (select private.is_admin()));

drop policy if exists document_files_read on public.document_files;
create policy document_files_read on public.document_files
  for select to authenticated
  using (
    exists (
      select 1
      from public.documents d
      where d.id = document_files.document_id
        and (select private.club_can_view_cat('dokumanlar', 'dokuman_kategorileri', d.klasor_slug))
    )
  );

drop policy if exists document_files_insert on public.document_files;
create policy document_files_insert on public.document_files
  for insert to authenticated with check ((select private.is_team_member()));

drop policy if exists document_files_delete on public.document_files;
create policy document_files_delete on public.document_files
  for delete to authenticated
  using ((yukleyen = (select auth.uid()) and (select private.is_team_member())) or (select private.is_admin()));

-- Storage: club-files (izin verilen kulüp üyeleri okuyabilir, yalnızca takım/admin yükleyip silebilir)
drop policy if exists storage_club_files_member_read on storage.objects;
create policy storage_club_files_member_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'club-files'
    and (
      (select private.is_team_member())
      or (select private.club_can_view('dokumanlar'))
      or (select private.club_can_view('gorevler'))
    )
  );

drop policy if exists storage_club_files_member_insert on storage.objects;
create policy storage_club_files_member_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'club-files' and (select private.is_team_member()));

drop policy if exists storage_club_files_owner_or_admin_update on storage.objects;
create policy storage_club_files_owner_or_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'club-files' and ((owner_id = (select auth.uid())::text and (select private.is_team_member())) or (select private.is_admin())))
  with check (bucket_id = 'club-files' and ((owner_id = (select auth.uid())::text and (select private.is_team_member())) or (select private.is_admin())));

drop policy if exists storage_club_files_owner_or_admin_delete on storage.objects;
create policy storage_club_files_owner_or_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'club-files' and ((owner_id = (select auth.uid())::text and (select private.is_team_member())) or (select private.is_admin())));

-- Pro tablolar (varsa): inventory_items, budget_entries, milestones, activity_logs
do $$
begin
  if to_regclass('public.inventory_items') is not null then
    execute 'drop policy if exists inventory_read on public.inventory_items';
    execute 'create policy inventory_read on public.inventory_items for select to authenticated using ((select private.club_can_view(''envanter_butce'')))';
    execute 'drop policy if exists inventory_insert on public.inventory_items';
    execute 'create policy inventory_insert on public.inventory_items for insert to authenticated with check ((select private.is_team_member()))';
    execute 'drop policy if exists inventory_update on public.inventory_items';
    execute 'create policy inventory_update on public.inventory_items for update to authenticated using ((select private.is_team_member())) with check ((select private.is_team_member()))';
    execute 'drop policy if exists inventory_delete on public.inventory_items';
    execute 'create policy inventory_delete on public.inventory_items for delete to authenticated using ((created_by = (select auth.uid()) and (select private.is_team_member())) or (select private.is_admin()))';
  end if;

  if to_regclass('public.budget_entries') is not null then
    execute 'drop policy if exists budget_read on public.budget_entries';
    execute 'create policy budget_read on public.budget_entries for select to authenticated using ((select private.club_can_view(''envanter_butce'')))';
    execute 'drop policy if exists budget_insert on public.budget_entries';
    execute 'create policy budget_insert on public.budget_entries for insert to authenticated with check ((select private.is_team_member()))';
    execute 'drop policy if exists budget_update on public.budget_entries';
    execute 'create policy budget_update on public.budget_entries for update to authenticated using ((created_by = (select auth.uid()) and (select private.is_team_member())) or (select private.is_admin())) with check ((created_by = (select auth.uid()) and (select private.is_team_member())) or (select private.is_admin()))';
    execute 'drop policy if exists budget_delete on public.budget_entries';
    execute 'create policy budget_delete on public.budget_entries for delete to authenticated using ((created_by = (select auth.uid()) and (select private.is_team_member())) or (select private.is_admin()))';
  end if;

  if to_regclass('public.milestones') is not null then
    execute 'drop policy if exists milestones_member_update on public.milestones';
    execute 'create policy milestones_member_update on public.milestones for update to authenticated using ((select private.is_team_member())) with check ((select private.is_team_member()))';
  end if;

  if to_regclass('public.activity_logs') is not null then
    execute 'drop policy if exists activity_logs_insert on public.activity_logs';
    execute 'create policy activity_logs_insert on public.activity_logs for insert to authenticated with check ((select private.is_team_member()))';
  end if;
end $$;

commit;
