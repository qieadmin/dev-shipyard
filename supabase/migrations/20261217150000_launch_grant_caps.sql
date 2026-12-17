-- Launch credit was seeded at 20 grants in total (usage_settings.launch_slots).
-- That stops new accounts, including the QIE ID bonus, once 20 have claimed.
--
-- The claim functions already read launch_slots from this row. This raises
-- the seeded 20 to 1000 (an admin who set a different number is left alone)
-- and adds a daily cap so the larger total cannot be taken in one day.
--
-- The app writes LAUNCH_CREDIT_MAX_GRANTS and LAUNCH_CREDIT_DAILY_GRANTS
-- into this row before a claim (defaults 1000 and 100).

alter table public.usage_settings
  add column if not exists launch_daily_grants integer
  check (launch_daily_grants is null or launch_daily_grants >= 0);

update public.usage_settings
set launch_slots = 1000
where id and launch_slots = 20;

update public.usage_settings
set launch_daily_grants = 100
where id and launch_daily_grants is null;

-- v2 is what the site calls until v3 exists. Both read the settings row.
create or replace function public.claim_launch_credit_v2(p_owner text, p_identity text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  claimed int;
  today int;
  amount numeric;
  slots int;
  daily int;
begin
  perform pg_advisory_xact_lock(424242);
  select launch_credit_usd, launch_slots, launch_daily_grants
    into amount, slots, daily
  from public.usage_settings where id;
  amount := coalesce(amount, 5);
  if amount <= 0 then
    return jsonb_build_object('ok', false, 'reason', 'all_claimed');
  end if;
  if exists (select 1 from public.credit_claims where owner = p_owner)
     or (p_identity is not null and exists (select 1 from public.credit_claims where identity = p_identity)) then
    return jsonb_build_object('ok', false, 'reason', 'already_claimed');
  end if;
  select count(*) into claimed from public.credit_claims;
  if slots is not null and claimed >= slots then
    return jsonb_build_object('ok', false, 'reason', 'all_claimed');
  end if;
  if daily is not null then
    select count(*) into today from public.credit_claims
    where claimed_at >= (now() at time zone 'utc')::date;
    if today >= daily then
      return jsonb_build_object('ok', false, 'reason', 'daily_cap');
    end if;
  end if;
  insert into public.credit_claims (owner, amount_usd, identity) values (p_owner, amount, p_identity);
  return jsonb_build_object(
    'ok', true,
    'left', case when slots is null then null else slots - claimed - 1 end
  );
end;
$$;
revoke all on function public.claim_launch_credit_v2(text, text) from public, anon, authenticated;
grant execute on function public.claim_launch_credit_v2(text, text) to service_role;

create or replace function public.claim_launch_credit_v3(
  p_owner text,
  p_identity text,
  p_amount numeric,
  p_qie_name text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  claimed int;
  today int;
  slots int;
  daily int;
  existing_amount numeric;
  existing_name text;
  existing_owner text;
begin
  perform pg_advisory_xact_lock(424242);

  if p_amount is null or p_amount <= 0 or p_amount > 100 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_amount');
  end if;

  if p_qie_name is not null then
    p_qie_name := lower(btrim(p_qie_name));
    if p_qie_name = '' or p_qie_name !~ '^[a-z0-9-]{1,63}\.qie$' then
      p_qie_name := null;
    end if;
  end if;

  if p_qie_name is not null and exists (
    select 1 from public.credit_claims
    where lower(qie_name) = p_qie_name and owner <> p_owner
  ) then
    return jsonb_build_object('ok', false, 'reason', 'qie_name_used');
  end if;

  select amount_usd, qie_name into existing_amount, existing_name
  from public.credit_claims where owner = p_owner;
  if found then
    if p_qie_name is not null and existing_name is null and existing_amount < p_amount then
      update public.credit_claims
      set amount_usd = p_amount, qie_name = p_qie_name
      where owner = p_owner;
      return jsonb_build_object('ok', true, 'topped_up', true);
    end if;
    return jsonb_build_object('ok', false, 'reason', 'already_claimed');
  end if;

  if p_identity is not null then
    select owner into existing_owner from public.credit_claims where identity = p_identity;
    if found then
      return jsonb_build_object('ok', false, 'reason', 'already_claimed');
    end if;
  end if;

  select launch_slots, launch_daily_grants into slots, daily
  from public.usage_settings where id;
  select count(*) into claimed from public.credit_claims;
  if slots is not null and claimed >= slots then
    return jsonb_build_object('ok', false, 'reason', 'all_claimed');
  end if;
  if daily is not null then
    select count(*) into today from public.credit_claims
    where claimed_at >= (now() at time zone 'utc')::date;
    if today >= daily then
      return jsonb_build_object('ok', false, 'reason', 'daily_cap');
    end if;
  end if;

  insert into public.credit_claims (owner, amount_usd, identity, qie_name)
  values (p_owner, p_amount, p_identity, p_qie_name);
  return jsonb_build_object(
    'ok', true,
    'left', case when slots is null then null else slots - claimed - 1 end
  );
end;
$$;
revoke all on function public.claim_launch_credit_v3(text, text, numeric, text)
  from public, anon, authenticated;
grant execute on function public.claim_launch_credit_v3(text, text, numeric, text)
  to service_role;

-- When the settings row is missing, do not fall back to the old 20.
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
    ), greatest(0, 1000 - (select count(*) from public.credit_claims)))
  );
$$;
revoke all on function public.account_access(text) from public, anon, authenticated;
grant execute on function public.account_access(text) to service_role;
