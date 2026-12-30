-- ============================================================================
-- GAÜ Teknoloji Kulübü — Ortak Veritabanı Şeması, İndeksler, RLS ve Storage
-- Proje: gautech (aatvuhalhnrperjrnipd)
-- Başlangıç: Tamamen boş veri (yalnızca yapısal varsayılan sütun/kategoriler).
-- İlk oluşturulan Auth kullanıcısı (örn. bahri@uye.gautech.local) otomatik Admin olur.
-- ============================================================================

begin;

-- 1. Özel yardımcı şema (RLS performans ve yetki kontrolleri için)
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

-- 2. Çekirdek Tablolar
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  kullanici_adi text not null unique check (kullanici_adi ~ '^[a-z0-9._-]+$'),
  ad_soyad text not null,
  ekip text not null default 'Yazılım',
  rol text not null default 'uye' check (rol in ('admin', 'uye')),
  aktif boolean not null default true,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  anahtar text primary key,
  deger jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  kapsam text not null check (kapsam in ('etkinlik', 'dokuman', 'duyuru')),
  slug text not null,
  ad text not null,
  renk text not null default 'blue',
  sira integer not null default 0,
  arsiv boolean not null default false,
  created_at timestamptz not null default now(),
  unique (kapsam, slug)
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  baslik text not null,
  public boolean not null default true,
  menu_sira integer not null default 0
);

create table if not exists public.page_blocks (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  tip text not null,
  baslik text not null,
  icerik jsonb not null default '{}'::jsonb,
  sira integer not null default 0,
  gorunur boolean not null default true
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  kod text not null unique check (kod ~ '^[A-Z0-9]{2,8}$'),
  slug text not null unique,
  ad text not null,
  alan text not null default 'Genel',
  sezon integer not null default 2027,
  durum text not null default 'Aktif',
  renk text not null default 'blue',
  ozet text not null default '',
  public boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.project_members (
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  gorev text not null default '',
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- Jira Modülü Tabloları
create table if not exists public.board_columns (
  id text primary key,
  ad text not null,
  renk text not null default 'slate',
  sira integer not null default 0,
  is_done boolean not null default false
);

create table if not exists public.sprints (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  ad text not null,
  hedef text not null default '',
  baslangic date not null,
  bitis date not null,
  durum text not null default 'planlandi' check (durum in ('planlandi', 'aktif', 'tamamlandi')),
  created_at timestamptz not null default now()
);

create table if not exists public.epics (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  kod text not null unique,
  baslik text not null,
  renk text not null default 'blue',
  baslangic date not null,
  bitis date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  kod text not null unique,
  project_id uuid references public.projects(id) on delete cascade,
  sprint_id uuid references public.sprints(id) on delete set null,
  epic_id uuid references public.epics(id) on delete set null,
  column_id text not null references public.board_columns(id) on update cascade,
  baslik text not null,
  aciklama text not null default '',
  tur text not null default 'gorev' check (tur in ('gorev', 'donanim', 'arastirma', 'rapor', 'hata')),
  oncelik text not null default 'orta' check (oncelik in ('acil', 'yuksek', 'orta', 'dusuk')),
  sorumlu uuid references public.profiles(id) on delete set null,
  olusturan uuid references public.profiles(id) on delete set null,
  son_tarih date,
  puan integer not null default 3 check (puan >= 0 and puan <= 100),
  etiketler text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.issue_subtasks (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  baslik text not null,
  tamam boolean not null default false,
  sira integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.issue_comments (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues(id) on delete cascade,
  yazar uuid references public.profiles(id) on delete set null,
  metin text not null,
  created_at timestamptz not null default now()
);

-- Takvim & Toplantı Tutanakları
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  tur_slug text not null default 'toplanti',
  baslik text not null,
  baslangic timestamptz not null,
  bitis timestamptz,
  yer text not null default '',
  gorunurluk text not null default 'ekip_ici' check (gorunurluk in ('herkese_acik', 'ekip_ici')),
  durum text not null default 'planlandi' check (durum in ('planlandi', 'yapildi', 'iptal')),
  notlar text not null default '',
  kararlar text[] not null default '{}',
  public_ozet text not null default '',
  katilimci_sayisi integer not null default 0,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.event_attendance (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (event_id, user_id)
);

-- Dokümanlar & Dosyalar
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  klasor_slug text not null default 'raporlar',
  baslik text not null,
  ozet text not null default '',
  icerik_md text not null default '',
  harici_link text not null default '',
  yazar uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.document_files (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  storage_path text not null,
  dosya_adi text not null,
  boyut_bytes bigint not null default 0,
  yukleyen uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Vitrin Duyuruları & Galeri
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  kategori_slug text not null default 'duyuru',
  baslik text not null,
  ozet text not null default '',
  icerik_md text not null default '',
  tarih date not null default current_date,
  public boolean not null default true,
  yazar uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  baslik text not null,
  tarih date not null default current_date,
  gorsel_url text not null,
  storage_path text not null default '',
  public boolean not null default true,
  yukleyen uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. Yabancı Anahtar ve Sorgu İndeksleri (Postgres Best Practices)
create index if not exists idx_page_blocks_page_id on public.page_blocks(page_id);
create index if not exists idx_projects_created_by on public.projects(created_by);
create index if not exists idx_projects_public on public.projects(public) where public = true;
create index if not exists idx_project_members_user_id on public.project_members(user_id);
create index if not exists idx_sprints_project_id on public.sprints(project_id);
create index if not exists idx_epics_project_id on public.epics(project_id);
create index if not exists idx_issues_project_id on public.issues(project_id);
create index if not exists idx_issues_sprint_id on public.issues(sprint_id);
create index if not exists idx_issues_epic_id on public.issues(epic_id);
create index if not exists idx_issues_column_id on public.issues(column_id);
create index if not exists idx_issues_sorumlu on public.issues(sorumlu);
create index if not exists idx_issues_olusturan on public.issues(olusturan);
create index if not exists idx_issue_subtasks_issue_id on public.issue_subtasks(issue_id);
create index if not exists idx_issue_comments_issue_id on public.issue_comments(issue_id);
create index if not exists idx_issue_comments_yazar on public.issue_comments(yazar);
create index if not exists idx_events_project_id on public.events(project_id);
create index if not exists idx_events_category_id on public.events(category_id);
create index if not exists idx_events_created_by on public.events(created_by);
create index if not exists idx_events_public on public.events(baslangic desc) where gorunurluk = 'herkese_acik';
create index if not exists idx_event_attendance_user_id on public.event_attendance(user_id);
create index if not exists idx_documents_project_id on public.documents(project_id);
create index if not exists idx_documents_category_id on public.documents(category_id);
create index if not exists idx_documents_yazar on public.documents(yazar);
create index if not exists idx_document_files_document_id on public.document_files(document_id);
create index if not exists idx_document_files_yukleyen on public.document_files(yukleyen);
create index if not exists idx_announcements_yazar on public.announcements(yazar);
create index if not exists idx_gallery_yukleyen on public.gallery(yukleyen);

-- 4. Özel Yardımcı Fonksiyonlar & Tetikleyiciler
create or replace function private.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and aktif = true
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and aktif = true and rol = 'admin'
  );
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.is_active_member() to authenticated;
grant execute on function private.is_admin() to authenticated;

-- Üyenin kendi profilini güncellerken rol/aktif/kullanıcı adını değiştirmesini engelle
create or replace function private.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_user not in ('postgres', 'service_role', 'supabase_admin', 'supabase_auth_admin')
     and not (select private.is_admin()) then
    if new.rol is distinct from old.rol
       or new.aktif is distinct from old.aktif
       or new.kullanici_adi is distinct from old.kullanici_adi then
      raise exception 'Yetkisiz profil alan guncellemesi.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_update on public.profiles;
create trigger trg_guard_profile_update
before update on public.profiles
for each row execute function private.guard_profile_update();

-- Auth'da yeni kullanıcı açıldığında otomatik profil oluştur (ilk kullanıcı veya 'bahri' otomatik Admin olur)
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text;
  v_first_user boolean;
  v_is_bahri boolean;
  v_rol text;
  v_ad text;
  v_ekip text;
  v_must_change boolean;
begin
  v_username := lower(regexp_replace(split_part(coalesce(new.email, ''), '@', 1), '[^a-z0-9._-]', '', 'g'));
  if v_username = '' then
    v_username := 'uye_' || substr(new.id::text, 1, 8);
  end if;

  select not exists (select 1 from public.profiles) into v_first_user;
  v_is_bahri := (v_username = 'bahri');

  if v_first_user or v_is_bahri then
    v_rol := 'admin';
    v_ad := coalesce(nullif(new.raw_user_meta_data->>'ad_soyad', ''), 'Bahri Ercan');
    v_ekip := coalesce(nullif(new.raw_user_meta_data->>'ekip', ''), 'Yönetim');
    v_must_change := false;
  else
    v_rol := case when (new.raw_app_meta_data->>'rol') = 'admin' then 'admin' else 'uye' end;
    v_ad := coalesce(nullif(new.raw_user_meta_data->>'ad_soyad', ''), v_username);
    v_ekip := coalesce(nullif(new.raw_user_meta_data->>'ekip', ''), 'Yazılım');
    v_must_change := coalesce((new.raw_user_meta_data->>'must_change_password')::boolean, true);
  end if;

  insert into public.profiles (id, kullanici_adi, ad_soyad, ekip, rol, aktif, must_change_password)
  values (new.id, v_username, v_ad, v_ekip, v_rol, true, v_must_change)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_auth_user();

-- Otomatik Jira Görev Kodu Üretici (örn. IHA-1, SUA-2, KLP-1)
create or replace function private.assign_issue_key()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prefix text := 'KLP';
  v_next integer;
begin
  if new.kod is not null and btrim(new.kod) <> '' then
    return new;
  end if;

  if new.project_id is not null then
    select kod into v_prefix from public.projects where id = new.project_id;
    v_prefix := coalesce(v_prefix, 'KLP');
  end if;

  perform pg_advisory_xact_lock(hashtext('issue_key_' || v_prefix));

  select coalesce(max(nullif(regexp_replace(split_part(kod, '-', 2), '[^0-9]', '', 'g'), '')::integer), 0) + 1
    into v_next
    from public.issues
   where kod like v_prefix || '-%';

  new.kod := v_prefix || '-' || v_next::text;
  return new;
end;
$$;

drop trigger if exists trg_assign_issue_key on public.issues;
create trigger trg_assign_issue_key
before insert on public.issues
for each row execute function private.assign_issue_key();

-- Otomatik Epic Kodu Üretici (örn. IHA-E1)
create or replace function private.assign_epic_key()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_prefix text := 'KLP';
  v_next integer;
begin
  if new.kod is not null and btrim(new.kod) <> '' then
    return new;
  end if;

  select kod into v_prefix from public.projects where id = new.project_id;
  v_prefix := coalesce(v_prefix, 'KLP');

  perform pg_advisory_xact_lock(hashtext('epic_key_' || v_prefix));

  select coalesce(max(nullif(regexp_replace(split_part(kod, '-E', 2), '[^0-9]', '', 'g'), '')::integer), 0) + 1
    into v_next
    from public.epics
   where kod like v_prefix || '-E%';

  new.kod := v_prefix || '-E' || v_next::text;
  return new;
end;
$$;

drop trigger if exists trg_assign_epic_key on public.epics;
create trigger trg_assign_epic_key
before insert on public.epics
for each row execute function private.assign_epic_key();

-- Etkinlik yoklaması değişince katilimci_sayisi alanını senkron tut (herkese açık ilerleme sayfası için)
create or replace function private.sync_event_attendance_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_eid uuid;
begin
  v_eid := coalesce(new.event_id, old.event_id);
  update public.events
     set katilimci_sayisi = (select count(*) from public.event_attendance where event_id = v_eid)
   where id = v_eid;
  return null;
end;
$$;

drop trigger if exists trg_sync_event_attendance_count on public.event_attendance;
create trigger trg_sync_event_attendance_count
after insert or delete on public.event_attendance
for each row execute function private.sync_event_attendance_count();

revoke execute on function private.guard_profile_update() from public, anon, authenticated;
revoke execute on function private.handle_new_auth_user() from public, anon, authenticated;
revoke execute on function private.assign_issue_key() from public, anon, authenticated;
revoke execute on function private.assign_epic_key() from public, anon, authenticated;
revoke execute on function private.sync_event_attendance_count() from public, anon, authenticated;

-- 5. Data API Yetkileri (En Az Yetki İlkesi)
grant usage on schema public to anon, authenticated;

grant select on
  public.site_settings,
  public.categories,
  public.pages,
  public.page_blocks,
  public.projects,
  public.events,
  public.announcements,
  public.gallery
to anon;

grant select, insert, update, delete on all tables in schema public to authenticated;

-- 6. Row Level Security (RLS) Aktifleştirme ve Politikalar
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.categories enable row level security;
alter table public.pages enable row level security;
alter table public.page_blocks enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.board_columns enable row level security;
alter table public.sprints enable row level security;
alter table public.epics enable row level security;
alter table public.issues enable row level security;
alter table public.issue_subtasks enable row level security;
alter table public.issue_comments enable row level security;
alter table public.events enable row level security;
alter table public.event_attendance enable row level security;
alter table public.documents enable row level security;
alter table public.document_files enable row level security;
alter table public.announcements enable row level security;
alter table public.gallery enable row level security;

-- profiles
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated
  using ((select private.is_active_member()) or (select auth.uid()) = id);

drop policy if exists profiles_update_self_or_admin on public.profiles;
create policy profiles_update_self_or_admin on public.profiles
  for update to authenticated
  using (((select auth.uid()) = id and (select private.is_active_member())) or (select private.is_admin()))
  with check (((select auth.uid()) = id and (select private.is_active_member())) or (select private.is_admin()));

-- site_settings, categories, pages, page_blocks (herkes okur, yalnızca admin yazar)
drop policy if exists site_settings_read on public.site_settings;
create policy site_settings_read on public.site_settings for select to anon, authenticated using (true);
drop policy if exists site_settings_admin_write on public.site_settings;
create policy site_settings_admin_write on public.site_settings for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists categories_read on public.categories;
create policy categories_read on public.categories for select to anon, authenticated using (true);
drop policy if exists categories_admin_write on public.categories;
create policy categories_admin_write on public.categories for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists pages_read on public.pages;
drop policy if exists pages_anon_read on public.pages;
create policy pages_anon_read on public.pages for select to anon using (public = true);
drop policy if exists pages_member_read on public.pages;
create policy pages_member_read on public.pages for select to authenticated
  using (public = true or (select private.is_active_member()));
drop policy if exists pages_admin_write on public.pages;
create policy pages_admin_write on public.pages for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists page_blocks_read on public.page_blocks;
drop policy if exists page_blocks_anon_read on public.page_blocks;
create policy page_blocks_anon_read on public.page_blocks for select to anon
  using (
    gorunur = true
    and exists (
      select 1
      from public.pages
      where pages.id = page_blocks.page_id
        and pages.public = true
    )
  );
drop policy if exists page_blocks_member_read on public.page_blocks;
create policy page_blocks_member_read on public.page_blocks for select to authenticated
  using (
    exists (
      select 1
      from public.pages
      where pages.id = page_blocks.page_id
        and (pages.public = true or (select private.is_active_member()))
        and (page_blocks.gorunur = true or (select private.is_active_member()))
    )
  );
drop policy if exists page_blocks_admin_write on public.page_blocks;
create policy page_blocks_admin_write on public.page_blocks for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- projects & project_members
drop policy if exists projects_anon_read on public.projects;
create policy projects_anon_read on public.projects for select to anon using (public = true);
drop policy if exists projects_member_read on public.projects;
create policy projects_member_read on public.projects for select to authenticated using ((select private.is_active_member()));
drop policy if exists projects_admin_write on public.projects;
create policy projects_admin_write on public.projects for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists project_members_read on public.project_members;
create policy project_members_read on public.project_members for select to authenticated using ((select private.is_active_member()));
drop policy if exists project_members_admin_write on public.project_members;
create policy project_members_admin_write on public.project_members for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Jira: board_columns, sprints, epics (üyeler okur, yalnızca admin yazar)
drop policy if exists board_columns_read on public.board_columns;
create policy board_columns_read on public.board_columns for select to authenticated using ((select private.is_active_member()));
drop policy if exists board_columns_admin_write on public.board_columns;
create policy board_columns_admin_write on public.board_columns for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists sprints_read on public.sprints;
create policy sprints_read on public.sprints for select to authenticated using ((select private.is_active_member()));
drop policy if exists sprints_admin_write on public.sprints;
create policy sprints_admin_write on public.sprints for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists epics_read on public.epics;
create policy epics_read on public.epics for select to authenticated using ((select private.is_active_member()));
drop policy if exists epics_admin_write on public.epics;
create policy epics_admin_write on public.epics for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Jira: issues (tüm üyeler okur, ekler, günceller; yalnızca admin siler)
drop policy if exists issues_read on public.issues;
create policy issues_read on public.issues for select to authenticated using ((select private.is_active_member()));
drop policy if exists issues_insert on public.issues;
create policy issues_insert on public.issues for insert to authenticated with check ((select private.is_active_member()));
drop policy if exists issues_update on public.issues;
create policy issues_update on public.issues for update to authenticated
  using ((select private.is_active_member())) with check ((select private.is_active_member()));
drop policy if exists issues_admin_delete on public.issues;
create policy issues_admin_delete on public.issues for delete to authenticated using ((select private.is_admin()));

-- issue_subtasks & issue_comments
drop policy if exists subtasks_member_all on public.issue_subtasks;
create policy subtasks_member_all on public.issue_subtasks for all to authenticated
  using ((select private.is_active_member())) with check ((select private.is_active_member()));

drop policy if exists comments_read on public.issue_comments;
create policy comments_read on public.issue_comments for select to authenticated using ((select private.is_active_member()));
drop policy if exists comments_insert on public.issue_comments;
create policy comments_insert on public.issue_comments for insert to authenticated
  with check ((select private.is_active_member()) and yazar = (select auth.uid()));
drop policy if exists comments_delete on public.issue_comments;
create policy comments_delete on public.issue_comments for delete to authenticated
  using ((yazar = (select auth.uid()) and (select private.is_active_member())) or (select private.is_admin()));

-- events & event_attendance (tüm üyeler toplantı ekleyip düzenler; ziyaretçi yalnızca herkese_acik olanları görür)
drop policy if exists events_anon_read on public.events;
create policy events_anon_read on public.events for select to anon using (gorunurluk = 'herkese_acik');
drop policy if exists events_member_read on public.events;
create policy events_member_read on public.events for select to authenticated using ((select private.is_active_member()));
drop policy if exists events_member_insert on public.events;
create policy events_member_insert on public.events for insert to authenticated with check ((select private.is_active_member()));
drop policy if exists events_member_update on public.events;
create policy events_member_update on public.events for update to authenticated
  using ((select private.is_active_member())) with check ((select private.is_active_member()));
drop policy if exists events_admin_delete on public.events;
create policy events_admin_delete on public.events for delete to authenticated
  using ((created_by = (select auth.uid()) and (select private.is_active_member())) or (select private.is_admin()));

drop policy if exists attendance_member_all on public.event_attendance;
create policy attendance_member_all on public.event_attendance for all to authenticated
  using ((select private.is_active_member())) with check ((select private.is_active_member()));

-- documents & document_files (tüm üyeler okur ve ekler; yazarı veya admin düzenler/siler)
drop policy if exists documents_read on public.documents;
create policy documents_read on public.documents for select to authenticated using ((select private.is_active_member()));
drop policy if exists documents_insert on public.documents;
create policy documents_insert on public.documents for insert to authenticated
  with check ((select private.is_active_member()) and yazar = (select auth.uid()));
drop policy if exists documents_update on public.documents;
create policy documents_update on public.documents for update to authenticated
  using ((yazar = (select auth.uid()) and (select private.is_active_member())) or (select private.is_admin()))
  with check ((yazar = (select auth.uid()) and (select private.is_active_member())) or (select private.is_admin()));
drop policy if exists documents_delete on public.documents;
create policy documents_delete on public.documents for delete to authenticated
  using ((yazar = (select auth.uid()) and (select private.is_active_member())) or (select private.is_admin()));

drop policy if exists doc_files_read on public.document_files;
create policy doc_files_read on public.document_files for select to authenticated using ((select private.is_active_member()));
drop policy if exists doc_files_insert on public.document_files;
create policy doc_files_insert on public.document_files for insert to authenticated
  with check ((select private.is_active_member()) and yukleyen = (select auth.uid()));
drop policy if exists doc_files_delete on public.document_files;
create policy doc_files_delete on public.document_files for delete to authenticated
  using ((yukleyen = (select auth.uid()) and (select private.is_active_member())) or (select private.is_admin()));

-- announcements & gallery (herkese açık vitrin içerikleri; yalnızca admin yazar)
drop policy if exists announcements_anon_read on public.announcements;
create policy announcements_anon_read on public.announcements for select to anon using (public = true);
drop policy if exists announcements_member_read on public.announcements;
create policy announcements_member_read on public.announcements for select to authenticated using ((select private.is_active_member()));
drop policy if exists announcements_admin_write on public.announcements;
create policy announcements_admin_write on public.announcements for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists gallery_anon_read on public.gallery;
create policy gallery_anon_read on public.gallery for select to anon using (public = true);
drop policy if exists gallery_member_read on public.gallery;
create policy gallery_member_read on public.gallery for select to authenticated using ((select private.is_active_member()));
drop policy if exists gallery_admin_write on public.gallery;
create policy gallery_admin_write on public.gallery for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- 7. Supabase Storage Kovaları (public-media ve club-files)
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('public-media', 'public-media', true, 10485760),
  ('club-files', 'club-files', false, 52428800)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit;

drop policy if exists storage_public_media_read on storage.objects;
create policy storage_public_media_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'public-media');

drop policy if exists storage_public_media_admin_write on storage.objects;
create policy storage_public_media_admin_write on storage.objects
  for all to authenticated
  using (bucket_id = 'public-media' and (select private.is_admin()))
  with check (bucket_id = 'public-media' and (select private.is_admin()));

drop policy if exists storage_club_files_member_read on storage.objects;
create policy storage_club_files_member_read on storage.objects
  for select to authenticated
  using (bucket_id = 'club-files' and (select private.is_active_member()));

drop policy if exists storage_club_files_member_insert on storage.objects;
create policy storage_club_files_member_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'club-files' and (select private.is_active_member()));

drop policy if exists storage_club_files_owner_or_admin_update on storage.objects;
create policy storage_club_files_owner_or_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'club-files' and ((owner_id = (select auth.uid())::text and (select private.is_active_member())) or (select private.is_admin())))
  with check (bucket_id = 'club-files' and ((owner_id = (select auth.uid())::text and (select private.is_active_member())) or (select private.is_admin())));

drop policy if exists storage_club_files_owner_or_admin_delete on storage.objects;
create policy storage_club_files_owner_or_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'club-files' and ((owner_id = (select auth.uid())::text and (select private.is_active_member())) or (select private.is_admin())));

-- 8. Yapısal Varsayılanlar (Hiçbir sahte proje/görev/üye/duyuru/etkinlik eklenmez!)
insert into public.board_columns (id, ad, renk, sira, is_done) values
  ('todo', 'Yapılacak', 'slate', 0, false),
  ('in_progress', 'Devam Ediyor', 'blue', 1, false),
  ('review', 'İnceleme / Test', 'amber', 2, false),
  ('done', 'Tamamlandı', 'teal', 3, true)
on conflict (id) do nothing;

insert into public.categories (kapsam, slug, ad, renk, sira) values
  ('etkinlik', 'toplanti', 'Toplantı', 'blue', 0),
  ('etkinlik', 'atolye', 'Atölye', 'teal', 1),
  ('etkinlik', 'test', 'Test / Deneme', 'amber', 2),
  ('etkinlik', 'yarisma', 'Yarışma', 'rose', 3),
  ('etkinlik', 'teslim', 'Teslim', 'violet', 4),
  ('dokuman', 'raporlar', 'Raporlar', 'blue', 0),
  ('dokuman', 'tasarim', 'Tasarım', 'teal', 1),
  ('dokuman', 'yazilim', 'Yazılım', 'violet', 2),
  ('dokuman', 'notlar', 'Toplantı Notları', 'amber', 3),
  ('dokuman', 'kaynaklar', 'Kaynaklar', 'slate', 4),
  ('duyuru', 'duyuru', 'Duyuru', 'blue', 0),
  ('duyuru', 'gunluk', 'Yarışma Günlüğü', 'rose', 1),
  ('duyuru', 'teknik', 'Teknik Yazı', 'teal', 2)
on conflict (kapsam, slug) do nothing;

insert into public.site_settings (anahtar, deger) values
  ('genel', jsonb_build_object(
    'kulupAdi', 'GAÜ Teknoloji Kulübü',
    'kisaAd', 'GAÜ',
    'slogan', 'Okulumuzun teknoloji kulübü ve TEKNOFEST takımı',
    'aciklama', 'Birlikte tasarlıyor, kodluyor ve üretiyoruz. TEKNOFEST yolculuğumuzu, toplantılarımızı ve çalışmalarımızı burada takip edebilirsiniz.',
    'hedefSezon', '2027',
    'sosyal', jsonb_build_object(
      'github', 'https://github.com/bahriercan',
      'instagram', 'https://instagram.com/gauteknolojikulubu',
      'eposta', 'gauteknolojikulubu@gmail.com'
    )
  ))
on conflict (anahtar) do nothing;

commit;
