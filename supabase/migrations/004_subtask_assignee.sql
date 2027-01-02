-- ============================================================================
-- GAÜ Teknoloji Kulübü — Alt Görev Kişi Etiketleme (Subtask Assignee)
-- Migration: 004_subtask_assignee.sql
--
-- Özellikler:
--   1) public.issue_subtasks.sorumlu (uuid -> public.profiles.id, on delete set null)
--   2) Yabancı anahtar indeksi (idx_issue_subtasks_sorumlu)
--   3) Alt göreve kişi atandığında otomatik bildirim tetikleyicisi
-- ============================================================================

begin;

alter table public.issue_subtasks
  add column if not exists sorumlu uuid references public.profiles(id) on delete set null;

create index if not exists idx_issue_subtasks_sorumlu
  on public.issue_subtasks(sorumlu);

create or replace function private.on_subtask_assigned()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_kod text;
begin
  if to_regclass('public.notifications') is null then
    return new;
  end if;

  if new.sorumlu is not null
     and new.sorumlu is distinct from v_actor
     and (tg_op = 'INSERT' or new.sorumlu is distinct from old.sorumlu) then
    select kod into v_kod from public.issues where id = new.issue_id;
    insert into public.notifications (user_id, actor_id, baslik, detay, hedef_yol)
    values (
      new.sorumlu,
      v_actor,
      'Alt göreve etiketlendin: ' || coalesce(v_kod, 'Görev'),
      new.baslik,
      '/gorevler'
    );
  end if;

  return new;
end;
$$;

revoke all on function private.on_subtask_assigned() from public, anon, authenticated;

drop trigger if exists trg_subtask_assigned on public.issue_subtasks;
create trigger trg_subtask_assigned
  after insert or update of sorumlu on public.issue_subtasks
  for each row execute function private.on_subtask_assigned();

commit;
