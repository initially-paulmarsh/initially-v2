-- Apply after add_invites_and_leaderboard.sql. The existing weekly RPCs keep
-- their current contract, including for previously released iOS builds.
begin;

create or replace function public.get_all_time_leaderboard(max_rows int default 50)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with best_play as (
    select pl.user_id, pl.daily_puzzle_id,
      max(greatest(7 - pl.guesses_used, 1)) as points
    from public.plays pl
    join public.daily_puzzles dp on dp.id = pl.daily_puzzle_id
    where pl.won
      and dp.puzzle_date <= (now() at time zone 'Europe/London')::date
    group by pl.user_id, pl.daily_puzzle_id
  ),
  totals as (
    select user_id, sum(points) as points, count(*) as solved
    from best_play
    group by user_id
  ),
  ranked as materialized (
    select t.user_id, rank() over (order by t.points desc) as rank,
      public.leaderboard_name(p.user_id, p.display_name) as display_name,
      t.points, t.solved, t.user_id = auth.uid() as is_me,
      count(*) over () as total_players
    from totals t
    join public.profiles p on p.user_id = t.user_id
    where p.display_name is not null
  ),
  top_players as (
    select user_id, rank, display_name, points, solved, is_me
    from ranked
    order by rank, display_name, user_id
    limit least(greatest(coalesce(max_rows, 50), 1), 100)
  )
  select jsonb_build_object(
    'rows', coalesce(
      (select jsonb_agg(t order by t.rank, t.display_name, t.user_id) from top_players t),
      '[]'::jsonb
    ),
    'my_rank', (select jsonb_build_object(
      'rank', r.rank, 'points', r.points, 'solved', r.solved, 'total_players', r.total_players
    ) from ranked r where r.is_me)
  );
$$;

revoke execute on function public.get_all_time_leaderboard(int) from public, anon, authenticated;
grant execute on function public.get_all_time_leaderboard(int) to authenticated;

commit;
