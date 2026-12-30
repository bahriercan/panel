-- ============================================================================
-- GAÜ Teknoloji Kulübü — Faz 3: Çöp Kutusu (Geri Yükleme) & Denetim Günlüğü
-- İçerik:
--   1. public.trash_items         (BEFORE DELETE otomatik arşiv + çocuk kayıtlar)
--   2. public.audit_logs          (INSERT / UPDATE / DELETE / RESTORE tam geçmiş)
--   3. public.restore_trash_item  (Admin RPC — silinen kaydı tek tıkla geri yükle)
-- Güvenlik:
--   Her iki tablo ve geri yükleme RPC'si yalnızca Admin rolüne açıktır.
-- ============================================================================

begin;

-- 1. Tablolar
create table if not exists public.trash_items (
  id uuid primary key default gen_random_uuid(),
  tablo text not null,
  kayit_id uuid not null,
  ozet text not null,
  kayit_veri jsonb not null,
  iliskili_veri jsonb not null default '{}'::jsonb,
  silen_id uuid references public.profiles(id) on delete set null,
  silinme_zamani timestamptz not null default now(),
  geri_yuklendi_at timestamptz,
  geri_yukleyen uuid references public.profiles(id) on delete set null
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  tablo text not null,
  islem text not null check (islem in ('INSERT', 'UPDATE', 'DELETE', 'RESTORE')),
  kayit_id uuid,
  ozet text not null,
  eski_veri jsonb,
  yeni_veri jsonb,
  created_at timestamptz not null default now()
);

-- 2. İndeksler
create index if not exists idx_trash_items_active on public.trash_items(silinme_zamani desc) where geri_yuklendi_at is null;
create index if not exists idx_trash_items_tablo on public.trash_items(tablo, silinme_zamani desc);
create index if not exists idx_trash_items_silen_id on public.trash_items(silen_id);
create index if not exists idx_trash_items_geri_yukleyen on public.trash_items(geri_yukleyen);

create index if not exists idx_audit_logs_created_at on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_tablo_created on public.audit_logs(tablo, created_at desc);
create index if not exists idx_audit_logs_actor_id on public.audit_logs(actor_id);

-- 3. Yetkiler ve RLS (Yalnızca Admin okuyabilir / kalıcı silebilir)
revoke all on public.trash_items from public, anon;
revoke all on public.audit_logs from public, anon;
grant select, delete on public.trash_items to authenticated;
grant select on public.audit_logs to authenticated;

alter table public.trash_items enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists trash_items_admin_select on public.trash_items;
create policy trash_items_admin_select on public.trash_items
  for select to authenticated
  using ((select private.is_admin()));

drop policy if exists trash_items_admin_delete on public.trash_items;
create policy trash_items_admin_delete on public.trash_items
  for delete to authenticated
  using ((select private.is_admin()));

drop policy if exists audit_logs_admin_select on public.audit_logs;
create policy audit_logs_admin_select on public.audit_logs
  for select to authenticated
  using ((select private.is_admin()));

-- 4. Yardımcı özet fonksiyonu
create or replace function private.record_summary(p_tablo text, p_row jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_tablo
    when 'issues' then coalesce(nullif(p_row->>'kod', ''), 'Görev') || ' · ' || coalesce(nullif(p_row->>'baslik', ''), 'Görev')
    when 'epics' then coalesce(nullif(p_row->>'kod', ''), 'Epic') || ' · ' || coalesce(nullif(p_row->>'baslik', ''), 'Ana Hedef')
    when 'projects' then coalesce(nullif(p_row->>'kod', ''), 'Proje') || ' · ' || coalesce(nullif(p_row->>'ad', ''), 'Proje')
    when 'sprints' then coalesce(nullif(p_row->>'ad', ''), 'Sprint')
    when 'inventory_items' then coalesce(nullif(p_row->>'ad', ''), 'Malzeme')
    else coalesce(nullif(p_row->>'baslik', ''), p_tablo)
  end;
$$;

-- 5. BEFORE DELETE Çöp Kutusu Tetikleyicisi
create or replace function private.archive_before_delete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb := to_jsonb(old);
  v_rel jsonb := '{}'::jsonb;
  v_subtasks jsonb;
  v_comments jsonb;
  v_attendance jsonb;
  v_members jsonb;
  v_files jsonb;
begin
  if tg_table_name = 'issues' then
    select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb)
      into v_subtasks
      from public.issue_subtasks t
     where t.issue_id = old.id;

    select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb)
      into v_comments
      from public.issue_comments c
     where c.issue_id = old.id;

    v_rel := jsonb_build_object('subtasks', v_subtasks, 'comments', v_comments);
  elsif tg_table_name = 'events' then
    select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)
      into v_attendance
      from public.event_attendance a
     where a.event_id = old.id;

    v_rel := jsonb_build_object('attendance', v_attendance);
  elsif tg_table_name = 'projects' then
    select coalesce(jsonb_agg(to_jsonb(m)), '[]'::jsonb)
      into v_members
      from public.project_members m
     where m.project_id = old.id;

    v_rel := jsonb_build_object('members', v_members);
  elsif tg_table_name = 'documents' then
    select coalesce(jsonb_agg(to_jsonb(f)), '[]'::jsonb)
      into v_files
      from public.document_files f
     where f.document_id = old.id;

    v_rel := jsonb_build_object('files', v_files);
  end if;

  insert into public.trash_items (
    tablo,
    kayit_id,
    ozet,
    kayit_veri,
    iliskili_veri,
    silen_id
  )
  values (
    tg_table_name,
    old.id,
    private.record_summary(tg_table_name, v_old),
    v_old,
    v_rel,
    (select auth.uid())
  );

  return old;
end;
$$;

-- 6. AFTER INSERT OR UPDATE OR DELETE Denetim Günlüğü Tetikleyicisi
create or replace function private.write_audit_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_ref jsonb;
  v_id uuid;
begin
  if tg_op = 'INSERT' then
    v_old := null;
    v_new := to_jsonb(new);
    v_ref := v_new;
    v_id := new.id;
  elsif tg_op = 'UPDATE' then
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
    if (v_new - 'updated_at') = (v_old - 'updated_at') then
      return new;
    end if;
    v_ref := v_new;
    v_id := new.id;
  else
    v_old := to_jsonb(old);
    v_new := null;
    v_ref := v_old;
    v_id := old.id;
  end if;

  insert into public.audit_logs (
    actor_id,
    tablo,
    islem,
    kayit_id,
    ozet,
    eski_veri,
    yeni_veri
  )
  values (
    (select auth.uid()),
    tg_table_name,
    tg_op,
    v_id,
    private.record_summary(tg_table_name, v_ref),
    v_old,
    v_new
  );

  return null;
end;
$$;

revoke execute on function private.record_summary(text, jsonb) from public, anon, authenticated;
revoke execute on function private.archive_before_delete() from public, anon, authenticated;
revoke execute on function private.write_audit_log() from public, anon, authenticated;

-- Tetikleyicileri 10 çekirdek tabloya bağla (idempotent)
do $$
declare
  v_tbl text;
  v_tables text[] := array[
    'projects',
    'issues',
    'sprints',
    'epics',
    'events',
    'documents',
    'announcements',
    'inventory_items',
    'budget_entries',
    'milestones'
  ];
begin
  foreach v_tbl in array v_tables loop
    execute format('drop trigger if exists trg_trash_%I on public.%I', v_tbl, v_tbl);
    execute format(
      'create trigger trg_trash_%I before delete on public.%I for each row execute function private.archive_before_delete()',
      v_tbl,
      v_tbl
    );

    execute format('drop trigger if exists trg_audit_%I on public.%I', v_tbl, v_tbl);
    execute format(
      'create trigger trg_audit_%I after insert or update or delete on public.%I for each row execute function private.write_audit_log()',
      v_tbl,
      v_tbl
    );
  end loop;
end;
$$;

-- 7. Geri Yükleme RPC Fonksiyonu (Yalnızca Admin)
create or replace function public.restore_trash_item(p_trash_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.trash_items%rowtype;
  v_data jsonb;
  v_proj_id uuid;
  v_sprint_id uuid;
  v_epic_id uuid;
  v_col_id text;
  v_fallback_col text;
begin
  if not (select private.is_admin()) then
    raise exception 'Bu işlem için Admin yetkisi gerekiyor.';
  end if;

  select * into v_item
    from public.trash_items
   where id = p_trash_id
     and geri_yuklendi_at is null
   for update;

  if not found then
    raise exception 'Çöp kutusunda geri yüklenecek kayıt bulunamadı.';
  end if;

  v_data := v_item.kayit_veri;

  -- NOT NULL project_id bağımlılığı olan tablolarda proje yoksa anlaşılır uyarı ver
  if v_item.tablo in ('sprints', 'epics') then
    v_proj_id := nullif(v_data->>'project_id', '')::uuid;
    if v_proj_id is null or not exists (select 1 from public.projects where id = v_proj_id) then
      raise exception 'Önce bağlı olduğu projeyi Çöp Kutusu içinden geri yüklemelisiniz.';
    end if;
  end if;

  -- Nullable FK alanları artık mevcut değilse insert hatasını önlemek için null yap
  if v_item.tablo in ('issues', 'events', 'documents', 'inventory_items', 'budget_entries', 'milestones') then
    if nullif(v_data->>'project_id', '') is not null then
      v_proj_id := (v_data->>'project_id')::uuid;
      if not exists (select 1 from public.projects where id = v_proj_id) then
        v_data := jsonb_set(v_data, '{project_id}', 'null'::jsonb);
      end if;
    end if;
  end if;

  if v_item.tablo = 'issues' then
    if nullif(v_data->>'sprint_id', '') is not null then
      v_sprint_id := (v_data->>'sprint_id')::uuid;
      if not exists (select 1 from public.sprints where id = v_sprint_id) then
        v_data := jsonb_set(v_data, '{sprint_id}', 'null'::jsonb);
      end if;
    end if;
    if nullif(v_data->>'epic_id', '') is not null then
      v_epic_id := (v_data->>'epic_id')::uuid;
      if not exists (select 1 from public.epics where id = v_epic_id) then
        v_data := jsonb_set(v_data, '{epic_id}', 'null'::jsonb);
      end if;
    end if;
    v_col_id := v_data->>'column_id';
    if v_col_id is null or not exists (select 1 from public.board_columns where id = v_col_id) then
      select id into v_fallback_col from public.board_columns order by sira asc limit 1;
      if v_fallback_col is not null then
        v_data := jsonb_set(v_data, '{column_id}', to_jsonb(v_fallback_col));
      end if;
    end if;
  end if;

  case v_item.tablo
    when 'projects' then
      insert into public.projects
      select * from jsonb_populate_record(null::public.projects, v_data)
      on conflict (id) do nothing;

      if jsonb_typeof(v_item.iliskili_veri->'members') = 'array' then
        insert into public.project_members
        select r.*
          from jsonb_populate_recordset(null::public.project_members, v_item.iliskili_veri->'members') r
         where exists (select 1 from public.projects p where p.id = r.project_id)
           and exists (select 1 from public.profiles u where u.id = r.user_id)
        on conflict do nothing;
      end if;

    when 'issues' then
      insert into public.issues
      select * from jsonb_populate_record(null::public.issues, v_data)
      on conflict (id) do nothing;

      if jsonb_typeof(v_item.iliskili_veri->'subtasks') = 'array' then
        insert into public.issue_subtasks
        select r.*
          from jsonb_populate_recordset(null::public.issue_subtasks, v_item.iliskili_veri->'subtasks') r
         where exists (select 1 from public.issues i where i.id = r.issue_id)
        on conflict (id) do nothing;
      end if;

      if jsonb_typeof(v_item.iliskili_veri->'comments') = 'array' then
        insert into public.issue_comments
        select r.*
          from jsonb_populate_recordset(null::public.issue_comments, v_item.iliskili_veri->'comments') r
         where exists (select 1 from public.issues i where i.id = r.issue_id)
        on conflict (id) do nothing;
      end if;

    when 'sprints' then
      insert into public.sprints
      select * from jsonb_populate_record(null::public.sprints, v_data)
      on conflict (id) do nothing;

    when 'epics' then
      insert into public.epics
      select * from jsonb_populate_record(null::public.epics, v_data)
      on conflict (id) do nothing;

    when 'events' then
      insert into public.events
      select * from jsonb_populate_record(null::public.events, v_data)
      on conflict (id) do nothing;

      if jsonb_typeof(v_item.iliskili_veri->'attendance') = 'array' then
        insert into public.event_attendance
        select r.*
          from jsonb_populate_recordset(null::public.event_attendance, v_item.iliskili_veri->'attendance') r
         where exists (select 1 from public.events e where e.id = r.event_id)
           and exists (select 1 from public.profiles u where u.id = r.user_id)
        on conflict do nothing;
      end if;

    when 'documents' then
      insert into public.documents
      select * from jsonb_populate_record(null::public.documents, v_data)
      on conflict (id) do nothing;

      if jsonb_typeof(v_item.iliskili_veri->'files') = 'array' then
        insert into public.document_files
        select r.*
          from jsonb_populate_recordset(null::public.document_files, v_item.iliskili_veri->'files') r
         where exists (select 1 from public.documents d where d.id = r.document_id)
        on conflict (id) do nothing;
      end if;

    when 'announcements' then
      insert into public.announcements
      select * from jsonb_populate_record(null::public.announcements, v_data)
      on conflict (id) do nothing;

    when 'inventory_items' then
      insert into public.inventory_items
      select * from jsonb_populate_record(null::public.inventory_items, v_data)
      on conflict (id) do nothing;

    when 'budget_entries' then
      insert into public.budget_entries
      select * from jsonb_populate_record(null::public.budget_entries, v_data)
      on conflict (id) do nothing;

    when 'milestones' then
      insert into public.milestones
      select * from jsonb_populate_record(null::public.milestones, v_data)
      on conflict (id) do nothing;

    else
      raise exception 'Bu tablo için geri yükleme desteklenmiyor: %', v_item.tablo;
  end case;

  update public.trash_items
     set geri_yuklendi_at = now(),
         geri_yukleyen = (select auth.uid())
   where id = p_trash_id;

  insert into public.audit_logs (actor_id, tablo, islem, kayit_id, ozet, yeni_veri)
  values ((select auth.uid()), v_item.tablo, 'RESTORE', v_item.kayit_id, v_item.ozet, v_item.kayit_veri);

  return jsonb_build_object('ok', true, 'tablo', v_item.tablo, 'ozet', v_item.ozet);
end;
$$;

revoke execute on function public.restore_trash_item(uuid) from public, anon;
grant execute on function public.restore_trash_item(uuid) to authenticated;

commit;
