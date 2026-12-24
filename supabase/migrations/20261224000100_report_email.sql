-- One dispatch claim per report-delivery lead. A definite rejection allows a fresh,
-- manually requested attempt. Outstanding and ambiguous claims remain closed.
create table tokomak.email_attempts (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references tokomak.leads(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','failed','unknown')),
  provider_id text,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  check ((status = 'accepted') = (provider_id is not null))
);
create unique index email_one_dispatch on tokomak.email_attempts(lead_id) where status <> 'failed';
create index email_recent on tokomak.email_attempts(created_at);
alter table tokomak.email_attempts enable row level security;
revoke all on tokomak.email_attempts from public,anon,authenticated,service_role;

create function public.tokomak_claim_email(p_report uuid, p_email text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  contact uuid;
  attempt uuid;
  previous text;
  cutoff timestamptz;
  daily int;
  recent int;
  recipient int;
begin
  -- Serialize only the short admission section. The service releases this
  -- transaction before calling Resend. All attempts count towards limits.
  perform pg_catalog.pg_advisory_xact_lock(912346, 1);
  select id into strict contact from tokomak.leads
    where report_id=p_report and email=p_email and interest_type='report-delivery';
  select status into previous from tokomak.email_attempts where lead_id=contact and status <> 'failed';
  if found then return jsonb_build_object('status',previous); end if;
  cutoff := clock_timestamp();
  select count(*),count(*) filter (where a.created_at>cutoff-interval '1 minute'),
    count(*) filter (where a.created_at>cutoff-interval '1 hour'
      and regexp_replace(l.email,'[+][^@]*@','@')=regexp_replace(p_email,'[+][^@]*@','@'))
    into daily,recent,recipient
    from tokomak.email_attempts a join tokomak.leads l on l.id=a.lead_id
    where a.created_at>cutoff-interval '24 hours';
  if daily>=80 or recent>=10 or recipient>=3 then
    return jsonb_build_object('status','limited');
  end if;
  insert into tokomak.email_attempts(lead_id) values(contact) returning id into attempt;
  return jsonb_build_object('status','claimed','id',attempt);
end $$;

create function public.tokomak_finish_email(p_id uuid,p_status text,p_provider_id text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_status is null or p_status not in ('accepted','failed','unknown') then raise exception 'Invalid status'; end if;
  update tokomak.email_attempts set status=p_status,provider_id=p_provider_id,updated_at=clock_timestamp()
    where id=p_id and status='pending';
  return found or exists(select 1 from tokomak.email_attempts
    where id=p_id and status=p_status and provider_id is not distinct from p_provider_id);
end $$;

revoke all on function public.tokomak_claim_email(uuid,text),public.tokomak_finish_email(uuid,text,text)
  from public,anon,authenticated;
grant execute on function public.tokomak_claim_email(uuid,text),public.tokomak_finish_email(uuid,text,text)
  to service_role;
