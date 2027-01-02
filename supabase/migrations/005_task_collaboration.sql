-- ============================================================================
-- GAÜ Teknoloji Kulübü — Görev İçi Katkı, Dosya Yükleme & Kişi Bazlı Teslim
-- Migration: 005_task_collaboration.sql
--
-- Özellikler:
--   1) public.issue_subtasks.tamamlayanlar (uuid[] — hangi etiketlenen üye teslim etti)
--   2) public.issue_comments.subtask_id (paylaşımı ilgili alt göreve bağlar)
--   3) public.issue_comments.harici_link (Drive, GitHub, makale vb. link)
--   4) public.issue_comments.dosyalar (jsonb — club-files Storage ekleri)
--   5) Yabancı anahtar & GIN indeksleri
-- ============================================================================

begin;

-- 1) Alt görevlerde çoklu kişi ve kişi bazlı teslim dizileri
alter table public.issue_subtasks
  add column if not exists sorumlular uuid[] not null default '{}',
  add column if not exists tamamlayanlar uuid[] not null default '{}';

create index if not exists idx_issue_subtasks_sorumlular
  on public.issue_subtasks using gin (sorumlular);

create index if not exists idx_issue_subtasks_tamamlayanlar
  on public.issue_subtasks using gin (tamamlayanlar);

-- 2) Yorum / Paylaşım tablosuna alt görev bağlantısı, harici link ve dosya ekleri
alter table public.issue_comments
  add column if not exists subtask_id uuid references public.issue_subtasks(id) on delete set null,
  add column if not exists harici_link text not null default '',
  add column if not exists dosyalar jsonb not null default '[]'::jsonb;

create index if not exists idx_issue_comments_subtask_id
  on public.issue_comments(subtask_id);

commit;
