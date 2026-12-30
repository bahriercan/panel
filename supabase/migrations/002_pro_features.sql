-- ============================================================================
-- GAÜ Teknoloji Kulübü — Faz 2: Profesyonel Kulüp & TEKNOFEST Modülleri
-- Modüller:
--   1. public.inventory_items (Atölye Envanter & Zimmet Takibi)
--   2. public.budget_entries  (Bütçe, Sponsorluk Geliri & Harcama Takibi)
--   3. public.milestones      (TEKNOFEST Kritik Teslim Geri Sayımı: ÖTR/KTR/Video)
--   4. public.activity_logs   (Otomatik Kulüp İçi Son Hareketler Akışı)
--   5. public.notifications   (Üye Bildirim Zili — Görev Atama & Yorum Uyarıları)
-- ============================================================================

begin;

-- 1. Atölye Envanter & Malzeme Tablosu
create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  ad text not null,
  kategori text not null default 'Elektronik',
  adet integer not null default 1 check (adet >= 0),
  durum text not null default 'atolyede' check (durum in ('atolyede', 'emanette', 'sipariste', 'arizali')),
  project_id uuid references public.projects(id) on delete set null,
  zimmetli_uye uuid references public.profiles(id) on delete set null,
  konum_not text not null default '',
  birim_fiyat numeric(12, 2) not null default 0 check (birim_fiyat >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Bütçe (Gelir & Gider) Tablosu
create table if not exists public.budget_entries (
  id uuid primary key default gen_random_uuid(),
  tur text not null check (tur in ('gelir', 'gider')),
  baslik text not null,
  kategori text not null default 'Malzeme',
  tutar numeric(12, 2) not null check (tutar >= 0),
  tarih date not null default current_date,
  project_id uuid references public.projects(id) on delete set null,
  notlar text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 3. TEKNOFEST Kritik Teslim & Kilometre Taşları (ÖTR, KTR, Video, Final)
create table if not exists public.milestones (
  id uuid primary key default gen_random_uuid(),
  baslik text not null,
  asama_kodu text not null default 'OTR',
  project_id uuid references public.projects(id) on delete cascade,
  hedef_tarih timestamptz not null,
  ilerleme integer not null default 0 check (ilerleme >= 0 and ilerleme <= 100),
  durum text not null default 'aktif' check (durum in ('aktif', 'teslim_edildi')),
  notlar text not null default '',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Kulüp İçi Aktivite Akışı
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  tur text not null default 'gorev',
  ozet text not null,
  hedef_yol text not null default '/gorevler',
  created_at timestamptz not null default now()
);

-- 5. Üye Bildirimleri (Zil Menüsü)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  baslik text not null,
  detay text not null default '',
  hedef_yol text not null default '/gorevler',
  okundu boolean not null default false,
  created_at timestamptz not null default now()
);

-- 6. Yabancı Anahtar ve Sorgu İndeksleri (Postgres Best Practices)
create index if not exists idx_inventory_project_id on public.inventory_items(project_id);
create index if not exists idx_inventory_zimmetli_uye on public.inventory_items(zimmetli_uye);
create index if not exists idx_inventory_created_by on public.inventory_items(created_by);

create index if not exists idx_budget_project_id on public.budget_entries(project_id);
create index if not exists idx_budget_created_by on public.budget_entries(created_by);
create index if not exists idx_budget_tarih on public.budget_entries(tarih desc);

create index if not exists idx_milestones_project_id on public.milestones(project_id);
create index if not exists idx_milestones_created_by on public.milestones(created_by);
create index if not exists idx_milestones_hedef_tarih on public.milestones(hedef_tarih asc);

create index if not exists idx_activity_logs_actor_id on public.activity_logs(actor_id);
create index if not exists idx_activity_logs_created_at on public.activity_logs(created_at desc);

create index if not exists idx_notifications_user_unread on public.notifications(user_id, created_at desc) where okundu = false;
create index if not exists idx_notifications_user_all on public.notifications(user_id, created_at desc);
create index if not exists idx_notifications_actor_id on public.notifications(actor_id);

-- 7. Yetkiler (Yalnızca giriş yapmış aktif üyeler — anon ziyaretçilere kapalı!)
grant select, insert, update, delete on
  public.inventory_items,
  public.budget_entries,
  public.milestones,
  public.activity_logs,
  public.notifications
to authenticated;

alter table public.inventory_items enable row level security;
alter table public.budget_entries enable row level security;
alter table public.milestones enable row level security;
alter table public.activity_logs enable row level security;
alter table public.notifications enable row level security;

-- RLS: inventory_items (tüm aktif üyeler okur, ekler, günceller; oluşturan veya admin siler)
drop policy if exists inventory_read on public.inventory_items;
create policy inventory_read on public.inventory_items
  for select to authenticated using ((select private.is_active_member()));

drop policy if exists inventory_insert on public.inventory_items;
create policy inventory_insert on public.inventory_items
  for insert to authenticated with check ((select private.is_active_member()));

drop policy if exists inventory_update on public.inventory_items;
create policy inventory_update on public.inventory_items
  for update to authenticated
  using ((select private.is_active_member()))
  with check ((select private.is_active_member()));

drop policy if exists inventory_delete on public.inventory_items;
create policy inventory_delete on public.inventory_items
  for delete to authenticated
  using ((created_by = (select auth.uid()) and (select private.is_active_member())) or (select private.is_admin()));

-- RLS: budget_entries (tüm aktif üyeler okur ve harcama girebilir; oluşturan veya admin düzenler/siler)
drop policy if exists budget_read on public.budget_entries;
create policy budget_read on public.budget_entries
  for select to authenticated using ((select private.is_active_member()));

drop policy if exists budget_insert on public.budget_entries;
create policy budget_insert on public.budget_entries
  for insert to authenticated with check ((select private.is_active_member()));

drop policy if exists budget_update on public.budget_entries;
create policy budget_update on public.budget_entries
  for update to authenticated
  using ((created_by = (select auth.uid()) and (select private.is_active_member())) or (select private.is_admin()))
  with check ((created_by = (select auth.uid()) and (select private.is_active_member())) or (select private.is_admin()));

drop policy if exists budget_delete on public.budget_entries;
create policy budget_delete on public.budget_entries
  for delete to authenticated
  using ((created_by = (select auth.uid()) and (select private.is_active_member())) or (select private.is_admin()));

-- RLS: milestones (tüm aktif üyeler okur ve ilerleme yüzdesi güncelleyebilir; admin ekler/siler)
drop policy if exists milestones_read on public.milestones;
create policy milestones_read on public.milestones
  for select to authenticated using ((select private.is_active_member()));

drop policy if exists milestones_member_update on public.milestones;
create policy milestones_member_update on public.milestones
  for update to authenticated
  using ((select private.is_active_member()))
  with check ((select private.is_active_member()));

drop policy if exists milestones_admin_write on public.milestones;
create policy milestones_admin_write on public.milestones
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- RLS: activity_logs (tüm aktif üyeler okur)
drop policy if exists activity_logs_read on public.activity_logs;
create policy activity_logs_read on public.activity_logs
  for select to authenticated using ((select private.is_active_member()));

drop policy if exists activity_logs_insert on public.activity_logs;
create policy activity_logs_insert on public.activity_logs
  for insert to authenticated with check ((select private.is_active_member()));

-- RLS: notifications (her üye yalnızca kendine gelen bildirimleri okur/günceller/siler)
drop policy if exists notifications_own_read on public.notifications;
create policy notifications_own_read on public.notifications
  for select to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active_member()));

drop policy if exists notifications_own_update on public.notifications;
create policy notifications_own_update on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active_member()))
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));

drop policy if exists notifications_own_delete on public.notifications;
create policy notifications_own_delete on public.notifications
  for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active_member()));

-- 8. Otomatik Aktivite & Bildirim Tetikleyicileri (Sunucu tarafında güvenli üretim)

-- 8a) Görev oluşturulduğunda veya sorumlusu/sütunu değiştiğinde
create or replace function private.on_issue_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_col_name text;
begin
  if tg_op = 'INSERT' then
    insert into public.activity_logs (actor_id, tur, ozet, hedef_yol)
    values (coalesce(v_actor, new.olusturan), 'gorev', new.kod || ' görevi oluşturuldu: ' || new.baslik, '/gorevler');

    if new.sorumlu is not null and new.sorumlu is distinct from v_actor then
      insert into public.notifications (user_id, actor_id, baslik, detay, hedef_yol)
      values (new.sorumlu, v_actor, 'Sana yeni görev atandı: ' || new.kod, new.baslik, '/gorevler');
    end if;
  elsif tg_op = 'UPDATE' then
    if new.sorumlu is not null and new.sorumlu is distinct from old.sorumlu and new.sorumlu is distinct from v_actor then
      insert into public.notifications (user_id, actor_id, baslik, detay, hedef_yol)
      values (new.sorumlu, v_actor, 'Sana görev atandı: ' || new.kod, new.baslik, '/gorevler');
    end if;

    if new.column_id is distinct from old.column_id then
      select ad into v_col_name from public.board_columns where id = new.column_id;
      insert into public.activity_logs (actor_id, tur, ozet, hedef_yol)
      values (v_actor, 'gorev', new.kod || ' → ' || coalesce(v_col_name, new.column_id) || ' durumuna taşındı', '/gorevler');
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_issue_activity on public.issues;
create trigger trg_issue_activity
after insert or update on public.issues
for each row execute function private.on_issue_activity();

-- 8b) Göreve yorum yazıldığında
create or replace function private.on_comment_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_issue record;
begin
  select id, kod, baslik, sorumlu, olusturan into v_issue
    from public.issues where id = new.issue_id;

  if v_issue.id is not null then
    insert into public.activity_logs (actor_id, tur, ozet, hedef_yol)
    values (new.yazar, 'yorum', v_issue.kod || ' görevine yorum eklendi', '/gorevler');

    if v_issue.sorumlu is not null and v_issue.sorumlu is distinct from new.yazar then
      insert into public.notifications (user_id, actor_id, baslik, detay, hedef_yol)
      values (v_issue.sorumlu, new.yazar, v_issue.kod || ' görevine yeni yorum', left(new.metin, 120), '/gorevler');
    end if;

    if v_issue.olusturan is not null
       and v_issue.olusturan is distinct from new.yazar
       and v_issue.olusturan is distinct from v_issue.sorumlu then
      insert into public.notifications (user_id, actor_id, baslik, detay, hedef_yol)
      values (v_issue.olusturan, new.yazar, v_issue.kod || ' görevine yeni yorum', left(new.metin, 120), '/gorevler');
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_comment_activity on public.issue_comments;
create trigger trg_comment_activity
after insert on public.issue_comments
for each row execute function private.on_comment_activity();

-- 8c) Toplantı veya doküman eklendiğinde aktivite kaydı
create or replace function private.on_event_or_doc_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'events' then
    insert into public.activity_logs (actor_id, tur, ozet, hedef_yol)
    values (new.created_by, 'takvim', 'Yeni toplantı planlandı: ' || new.baslik, '/takvim');
  elsif tg_table_name = 'documents' then
    insert into public.activity_logs (actor_id, tur, ozet, hedef_yol)
    values (new.yazar, 'dokuman', 'Yeni doküman paylaşıldı: ' || new.baslik, '/genel');
  end if;
  return new;
end;
$$;

drop trigger if exists trg_event_activity on public.events;
create trigger trg_event_activity
after insert on public.events
for each row execute function private.on_event_or_doc_activity();

drop trigger if exists trg_document_activity on public.documents;
create trigger trg_document_activity
after insert on public.documents
for each row execute function private.on_event_or_doc_activity();

revoke execute on function private.on_issue_activity() from public, anon, authenticated;
revoke execute on function private.on_comment_activity() from public, anon, authenticated;
revoke execute on function private.on_event_or_doc_activity() from public, anon, authenticated;

commit;
