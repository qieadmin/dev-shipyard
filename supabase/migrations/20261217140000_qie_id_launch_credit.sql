-- Launch credit for a QIE ID holder.
--
-- claim_launch_credit_v3 is what the site calls. The amount is decided by
-- the server from LAUNCH_CREDIT_USD and LAUNCH_CREDIT_QIE_ID_USD (a holder
-- of a .qie name gets the larger one). This function only enforces the
-- rules the server cannot safely enforce alone:
--
--   one claim per account (owner)
--   one claim per person (identity: the email, plus-addressing stripped)
--   one QIE ID bonus per .qie name
--
-- A holder who already took the standard amount is raised to the holder
-- amount on the same row. That is still one claim, not a second bonus.

alter table public.credit_claims add column if not exists qie_name text;
create unique index if not exists credit_claims_qie_name_key
  on public.credit_claims (lower(qie_name))
  where qie_name is not null;

create or replace function public.claim_launch_credit_v3(
  p_owner text,
  p_identity text,
  p_amount numeric,
  p_qie_name text
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  claimed int;
  slots int;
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

  select launch_slots into slots from public.usage_settings where id;
  select count(*) into claimed from public.credit_claims;
  if slots is not null and claimed >= slots then
    return jsonb_build_object('ok', false, 'reason', 'all_claimed');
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
