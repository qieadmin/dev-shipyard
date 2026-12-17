-- Free launch credit cannot run DevStation at a loss.
--
-- model_usage.free_billed_usd is the part of a charge drawn from launch
-- credit. Purchased credit is spent first and stays 0 here. A free run holds
-- up to its ceiling (the app passes FREE_RUN_MAX_USD) against the global day
-- and month before it starts. The hold is one row, taken under an advisory
-- lock, so concurrent starts cannot all pass a cap that only one of them fits.
-- When the turn ends the unused hold is given back. Actual spend is the sum
-- of free_billed_usd.
--
-- Grant defaults move from the previous defaults (1000 total, 100 a day) to
-- 300 and 20. Any other stored number is an admin choice and is left alone.

alter table public.model_usage
  add column if not exists free_billed_usd numeric(12, 6) not null default 0;

create index if not exists model_usage_free_billed_idx
  on public.model_usage (created_at)
  where free_billed_usd > 0;

create table if not exists public.free_run_holds (
  id bigint generated always as identity primary key,
  owner text not null,
  turn text,
  granted numeric(12, 6) not null check (granted >= 0),
  used numeric(12, 6) not null default 0 check (used >= 0),
  created_at timestamptz not null default now()
);
create index if not exists free_run_holds_open_idx
  on public.free_run_holds (owner, created_at)
  where granted > used;
alter table public.free_run_holds enable row level security;
revoke all on table public.free_run_holds from anon, authenticated;

update public.usage_settings
set launch_slots = 300
where id and launch_slots = 1000;

update public.usage_settings
set launch_daily_grants = 20
where id and launch_daily_grants = 100;

-- Outstanding free commitment since a moment: charges already written, plus
-- the part of each hold that is not yet a charge.
create or replace function public.free_credit_committed(p_from timestamptz)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce((
      select sum(free_billed_usd) from public.model_usage
      where created_at >= p_from and free_billed_usd > 0
    ), 0)
    + coalesce((
      select sum(greatest(granted - used, 0)) from public.free_run_holds
      where created_at >= p_from and granted > used
    ), 0);
$$;

create or replace function public.free_credit_totals()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'day', coalesce((
      select sum(free_billed_usd) from public.model_usage
      where free_billed_usd > 0
        and created_at >= ((now() at time zone 'utc')::date::timestamp at time zone 'utc')
    ), 0),
    'month', coalesce((
      select sum(free_billed_usd) from public.model_usage
      where free_billed_usd > 0
        and created_at >= (date_trunc('month', now() at time zone 'utc') at time zone 'utc')
    ), 0),
    'day_held', coalesce((
      select sum(greatest(granted - used, 0)) from public.free_run_holds
      where granted > used
        and created_at >= ((now() at time zone 'utc')::date::timestamp at time zone 'utc')
    ), 0),
    'month_held', coalesce((
      select sum(greatest(granted - used, 0)) from public.free_run_holds
      where granted > used
        and created_at >= (date_trunc('month', now() at time zone 'utc') at time zone 'utc')
    ), 0)
  );
$$;

-- A crashed run must not pause free builds forever. Six hours is longer than
-- a turn; after that the unused hold is given back.
create or replace function public.expire_free_holds()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.free_run_holds
  set granted = used
  where created_at < now() - interval '6 hours' and granted > used;
$$;

create or replace function public.begin_free_run(
  p_owner text,
  p_day_cap numeric,
  p_month_cap numeric,
  p_run_cap numeric
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  purchased numeric;
  launch numeric;
  spent numeric;
  purchased_left numeric;
  launch_left numeric;
  day_left numeric;
  month_left numeric;
  room numeric;
  day_start timestamptz;
  month_start timestamptz;
begin
  perform pg_advisory_xact_lock(424243);
  perform public.expire_free_holds();

  select coalesce(sum(amount_usd), 0) into purchased
  from public.credit_ledger where owner = p_owner;
  select coalesce((select amount_usd from public.credit_claims where owner = p_owner), 0)
    into launch;
  select coalesce(sum(coalesce(billed_usd, 0)), 0) into spent
  from public.model_usage where owner = p_owner;

  purchased_left := greatest(0, purchased - spent);
  launch_left := greatest(0, launch - greatest(0, spent - purchased));
  -- Purchased credit pays this run, or there is no launch credit left.
  if purchased_left > 0 or launch_left <= 0 then
    return jsonb_build_object('ok', true, 'free', false);
  end if;

  day_start := (now() at time zone 'utc')::date::timestamp at time zone 'utc';
  month_start := date_trunc('month', now() at time zone 'utc') at time zone 'utc';
  day_left := p_day_cap - public.free_credit_committed(day_start);
  month_left := p_month_cap - public.free_credit_committed(month_start);
  room := least(p_run_cap, launch_left, day_left, month_left);
  if room <= 0.000001 then
    return jsonb_build_object(
      'ok', false,
      'reason', case when month_left <= 0.000001 and day_left > 0.000001 then 'month' else 'day' end
    );
  end if;

  insert into public.free_run_holds (owner, granted) values (p_owner, round(room, 6));
  return jsonb_build_object('ok', true, 'free', true, 'granted', round(room, 6));
end;
$$;

create or replace function public.charge_model_call(
  p_owner text,
  p_workspace text,
  p_model text,
  p_premium boolean,
  p_turn text,
  p_cost numeric,
  p_billed numeric,
  p_floor numeric,
  p_input bigint,
  p_output bigint,
  p_day_cap numeric,
  p_month_cap numeric,
  p_run_cap numeric
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  purchased numeric;
  launch numeric;
  spent numeric;
  purchased_left numeric;
  launch_left numeric;
  from_purchased numeric;
  free_wanted numeric;
  hold_id bigint;
  remaining numeric;
  take numeric;
  allowed numeric;
  day_left numeric;
  month_left numeric;
  room numeric;
  day_start timestamptz;
  month_start timestamptz;
  new_id bigint;
begin
  perform pg_advisory_xact_lock(424243);
  perform public.expire_free_holds();

  select coalesce(sum(amount_usd), 0) into purchased
  from public.credit_ledger where owner = p_owner;
  select coalesce((select amount_usd from public.credit_claims where owner = p_owner), 0)
    into launch;
  select coalesce(sum(coalesce(billed_usd, 0)), 0) into spent
  from public.model_usage where owner = p_owner;

  purchased_left := greatest(0, purchased - spent);
  launch_left := greatest(0, launch - greatest(0, spent - purchased));
  from_purchased := least(greatest(p_billed, 0), purchased_left);
  free_wanted := least(greatest(p_billed - from_purchased, 0), launch_left);

  if free_wanted <= 0 then
    insert into public.model_usage (
      owner, workspace, model, premium, turn, cost_usd, billed_usd, free_billed_usd,
      input_tokens, output_tokens
    ) values (
      p_owner, p_workspace, p_model, p_premium, p_turn, p_cost, greatest(p_billed, 0), 0,
      p_input, p_output
    ) returning id into new_id;
    return jsonb_build_object('ok', true, 'id', new_id, 'free', 0, 'allowed', greatest(p_billed, 0));
  end if;

  select id into hold_id from public.free_run_holds
  where owner = p_owner and turn = p_turn and granted > used
  order by id desc
  limit 1
  for update;

  if hold_id is null then
    select id into hold_id from public.free_run_holds
    where owner = p_owner and turn is null and granted > used
    order by id
    limit 1
    for update skip locked;
    if hold_id is not null then
      update public.free_run_holds set turn = p_turn where id = hold_id;
    end if;
  end if;

  if hold_id is null then
    day_start := (now() at time zone 'utc')::date::timestamp at time zone 'utc';
    month_start := date_trunc('month', now() at time zone 'utc') at time zone 'utc';
    day_left := p_day_cap - public.free_credit_committed(day_start);
    month_left := p_month_cap - public.free_credit_committed(month_start);
    room := least(p_run_cap, launch_left, day_left, month_left);
    if room <= 0.000001 then
      return jsonb_build_object(
        'ok', false,
        'reason', case when month_left <= 0.000001 and day_left > 0.000001 then 'month' else 'day' end
      );
    end if;
    insert into public.free_run_holds (owner, turn, granted)
    values (p_owner, p_turn, round(room, 6))
    returning id into hold_id;
  end if;

  select greatest(granted - used, 0) into remaining
  from public.free_run_holds where id = hold_id for update;
  if remaining <= 0.000001 then
    return jsonb_build_object('ok', false, 'reason', 'run');
  end if;

  take := least(free_wanted, remaining);
  allowed := from_purchased + take;
  if allowed + 0.000001 < greatest(p_floor, 0) then
    return jsonb_build_object('ok', false, 'reason', 'run');
  end if;

  update public.free_run_holds set used = used + round(take, 6) where id = hold_id;
  insert into public.model_usage (
    owner, workspace, model, premium, turn, cost_usd, billed_usd, free_billed_usd,
    input_tokens, output_tokens
  ) values (
    p_owner, p_workspace, p_model, p_premium, p_turn, p_cost, round(allowed, 6), round(take, 6),
    p_input, p_output
  ) returning id into new_id;
  return jsonb_build_object(
    'ok', true, 'id', new_id, 'free', round(take, 6), 'allowed', round(allowed, 6)
  );
end;
$$;

create or replace function public.settle_model_call(
  p_id bigint,
  p_cost numeric,
  p_billed numeric,
  p_input bigint,
  p_output bigint
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_free numeric;
  new_free numeric;
  who text;
  which text;
begin
  perform pg_advisory_xact_lock(424243);
  select free_billed_usd, owner, turn into old_free, who, which
  from public.model_usage where id = p_id for update;
  if old_free is null then
    return;
  end if;
  -- Never count more free spend than was reserved, or more than was billed.
  new_free := least(old_free, greatest(coalesce(p_billed, 0), 0));
  update public.model_usage set
    cost_usd = greatest(coalesce(p_cost, 0), 0),
    billed_usd = greatest(coalesce(p_billed, 0), 0),
    free_billed_usd = new_free,
    input_tokens = greatest(coalesce(p_input, 0), 0),
    output_tokens = greatest(coalesce(p_output, 0), 0)
  where id = p_id;
  if old_free > new_free and which is not null then
    update public.free_run_holds
    set used = greatest(0, used - (old_free - new_free))
    where id = (
      select id from public.free_run_holds
      where owner = who and turn = which
      order by id desc
      limit 1
    );
  end if;
end;
$$;

create or replace function public.release_free_run(p_owner text, p_workspace text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  prefix text;
begin
  perform pg_advisory_xact_lock(424243);
  prefix := left(p_workspace, 120);
  update public.free_run_holds
  set granted = used
  where owner = p_owner
    and turn is not null
    and left(turn, length(prefix) + 1) = prefix || ':'
    and granted > used;
end;
$$;

-- When the settings row is missing, do not fall back to the old 20 or 1000.
create or replace function public.account_access(p_owner text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with p as (select * from public.account_plans where owner = p_owner),
  pro as (
    select exists (
      select 1 from p
      where plan = 'pro' and (billing is null or pro_until > now())
    ) as active,
    exists (select 1 from p where plan = 'pro' and billing is null) as comp
  )
  select jsonb_build_object(
    'plan', case when (select active from pro) then 'pro' else 'free' end,
    'unlimited', (select comp from pro),
    'billing', (select billing from p),
    'pro_until', (select pro_until from p),
    'portal', (select stripe_customer is not null from p),
    'subscribed', (select stripe_subscription is not null from p),
    'pro_requested', (select pro_requested_at is not null from p),
    'launch', coalesce((select amount_usd from public.credit_claims where owner = p_owner), 0),
    'claimed',
      coalesce((select amount_usd from public.credit_claims where owner = p_owner), 0)
      + coalesce((select sum(amount_usd) from public.credit_ledger where owner = p_owner), 0),
    'spent', coalesce((
      select sum(coalesce(billed_usd, case when premium then cost_usd else 0 end))
      from public.model_usage where owner = p_owner
    ), 0),
    'free_used_today', coalesce((
      select sum(cost_usd) from public.model_usage
      where owner = p_owner and not premium and coalesce(billed_usd, 0) = 0
        and created_at >= (now() at time zone 'utc')::date
    ), 0),
    'slots_left', coalesce((
      select case
        when s.launch_credit_usd <= 0 then 0
        when s.launch_slots is null then 1000000
        else greatest(0, s.launch_slots - (select count(*) from public.credit_claims))
      end
      from public.usage_settings s where s.id
    ), greatest(0, 300 - (select count(*) from public.credit_claims)))
  );
$$;

revoke all on function public.free_credit_committed(timestamptz) from public, anon, authenticated;
revoke all on function public.free_credit_totals() from public, anon, authenticated;
revoke all on function public.expire_free_holds() from public, anon, authenticated;
revoke all on function public.begin_free_run(text, numeric, numeric, numeric) from public, anon, authenticated;
revoke all on function public.charge_model_call(text, text, text, boolean, text, numeric, numeric, numeric, bigint, bigint, numeric, numeric, numeric) from public, anon, authenticated;
revoke all on function public.settle_model_call(bigint, numeric, numeric, bigint, bigint) from public, anon, authenticated;
revoke all on function public.release_free_run(text, text) from public, anon, authenticated;
revoke all on function public.account_access(text) from public, anon, authenticated;

grant execute on function public.free_credit_totals() to service_role;
grant execute on function public.begin_free_run(text, numeric, numeric, numeric) to service_role;
grant execute on function public.charge_model_call(text, text, text, boolean, text, numeric, numeric, numeric, bigint, bigint, numeric, numeric, numeric) to service_role;
grant execute on function public.settle_model_call(bigint, numeric, numeric, bigint, bigint) to service_role;
grant execute on function public.release_free_run(text, text) to service_role;
grant execute on function public.account_access(text) to service_role;
