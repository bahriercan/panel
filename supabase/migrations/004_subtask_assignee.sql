-- ============================================================================
-- GAÜ Teknoloji Kulübü — Alt Görev Çoklu Kişi Etiketleme (Subtask Assignees)
-- Migration: 004_subtask_assignee.sql
--
-- Özellikler:
--   1) public.issue_subtasks.sorumlular (uuid[] not null default '{}')
--   2) Eski tekli sorumlu kolonu varsa veriyi sorumlular dizisine taşır
--   3) GIN indeksi (idx_issue_subtasks_sorumlular)
--   4) Alt göreve yeni etiketlenen her üye için otomatik bildirim tetikleyicisi
-- ============================================================================

begin;

alter table public.issue_subtasks
  add column if not exists sorumlular uuid[] not null default '{}';

-- Eğer daha önce tekli sorumlu sütunu eklenmişse mevcut atamaları sorumlular dizisine aktar
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'issue_subtasks'
      and column_name = 'sorumlu'
  ) then
    execute $q$
      update public.issue_subtasks
      set sorumlular = array[sorumlu]
      where sorumlu is not null
        and coalesce(array_length(sorumlular, 1), 0) = 0
    $q$;
  end if;
end $$;

create index if not exists idx_issue_subtasks_sorumlular
  on public.issue_subtasks using gin (sorumlular);

create or replace function private.on_subtask_assigned()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_kod text;
  v_eski uuid[] := case when tg_op = 'UPDATE' then coalesce(old.sorumlular, '{}') else '{}' end;
  v_yeni uuid[] := coalesce(new.sorumlular, '{}');
  v_uid uuid;
begin
  if to_regclass('public.notifications') is null then
    return new;
  end if;

  if coalesce(array_length(v_yeni, 1), 0) = 0 then
    return new;
  end if;

  select kod into v_kod from public.issues where id = new.issue_id;

  foreach v_uid in array v_yeni loop
    if v_uid is not null
       and v_uid is distinct from v_actor
       and not (v_uid = any(v_eski)) then
      insert into public.notifications (user_id, actor_id, baslik, detay, hedef_yol)
      values (
        v_uid,
        v_actor,
        'Alt göreve etiketlendin: ' || coalesce(v_kod, 'Görev'),
        new.baslik,
        '/gorevler'
      );
    end if;
  end loop;

  return new;
end;
$$;

revoke all on function private.on_subtask_assigned() from public, anon, authenticated;

drop trigger if exists trg_subtask_assigned on public.issue_subtasks;
create trigger trg_subtask_assigned
  after insert or update of sorumlular on public.issue_subtasks
  for each row execute function private.on_subtask_assigned();

commit;
