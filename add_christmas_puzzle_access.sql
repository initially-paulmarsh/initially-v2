-- Run after add_daily_puzzles_free_category.sql and before publishing the
-- updated scheduled function. This migration alone does not open any puzzles.
begin;

alter table public.daily_puzzles
  add column if not exists holiday_free boolean not null default false;

drop index if exists public.idx_daily_puzzles_one_free_per_date;

create unique index idx_daily_puzzles_one_free_per_date
  on public.daily_puzzles (puzzle_date)
  where is_free and not holiday_free;

create or replace function public.assign_daily_free_categories(
  target_date date,
  open_all boolean
) returns text[]
language plpgsql
set search_path = ''
as $$
declare
  chosen text;
begin
  -- Serialise retries for this date so they keep the same regular selection.
  perform pg_catalog.pg_advisory_xact_lock(109823014, target_date - date '2000-01-01');

  if open_all then
    update public.daily_puzzles
      set is_free = true, holiday_free = true
      where puzzle_date = target_date and not (is_free and holiday_free);
  else
    update public.daily_puzzles
      set is_free = false, holiday_free = false
      where puzzle_date = target_date and holiday_free;

    if not exists (
      select 1 from public.daily_puzzles where puzzle_date = target_date and is_free
    ) then
      select today.category into chosen
      from public.daily_puzzles today
      where today.puzzle_date = target_date
      order by exists (
        select 1 from public.daily_puzzles yesterday
        where yesterday.puzzle_date = target_date - 1
          and yesterday.is_free and not yesterday.holiday_free
          and yesterday.category = today.category
      ), pg_catalog.random()
      limit 1;

      update public.daily_puzzles
        set is_free = true
        where puzzle_date = target_date and category = chosen;
    end if;
  end if;

  return array(
    select category::text from public.daily_puzzles
    where puzzle_date = target_date and is_free order by category
  );
end;
$$;

revoke execute on function public.assign_daily_free_categories(date, boolean)
  from public, anon, authenticated;
grant execute on function public.assign_daily_free_categories(date, boolean)
  to service_role;

commit;
