-- Run once with a privileged migration role. Only the RPCs are exposed to PostgREST.
create schema tokomak;
revoke all on schema tokomak from public, anon, authenticated, service_role;

create table tokomak.reports (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  workload_data jsonb not null check (jsonb_typeof(workload_data) = 'array' and jsonb_array_length(workload_data) between 1 and 50),
  result_data jsonb not null check (jsonb_typeof(result_data)='object' and octet_length(result_data::text) <= 3145728),
  schema_version integer not null default 1 check (schema_version > 0),
  pricing_catalogue_version text not null check (length(pricing_catalogue_version) between 1 and 64),
  methodology_version text not null check (length(methodology_version) between 1 and 64),
  created_at timestamptz not null default now()
);

create table tokomak.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references tokomak.reports(id) on delete cascade,
  email text not null check (email = lower(btrim(email)) and length(email) between 3 and 254 and position('@' in email)>1),
  company_name text check (length(company_name) between 1 and 120),
  role text check (length(role) between 1 and 80),
  spend_band text check (spend_band in ('under-1k','1k-10k','10k-100k','100k-plus')),
  interest_type text not null check (interest_type in ('report-delivery','consultation','price-drop')),
  marketing_consent boolean not null,
  created_at timestamptz not null default now(),
  unique(report_id,email,interest_type)
);

create table tokomak.rate_limits (
  endpoint text not null check (endpoint in ('intake','reports','leads','optimize')),
  client_hash text not null check (client_hash ~ '^[a-f0-9]{64}$'),
  window_start timestamptz not null,
  request_count integer not null check (request_count > 0),
  expires_at timestamptz not null check (expires_at > window_start),
  primary key (endpoint,client_hash,window_start)
);
create index rate_expiry on tokomak.rate_limits(expires_at);

-- All instances and all keys share one global intake scope. Units are USD micros.
create table tokomak.llm_daily_usage (
  usage_date date not null,
  budget_scope text not null default 'intake' check (budget_scope='intake'),
  reserved_cost bigint not null default 0 check (reserved_cost>=0),
  settled_cost bigint not null default 0 check (settled_cost>=0),
  request_count bigint not null default 0 check (request_count>=0),
  updated_at timestamptz not null default now(),
  primary key (usage_date,budget_scope),
  check (reserved_cost + settled_cost <= 5000000)
);
create table tokomak.llm_usage_reservations (
  id uuid primary key,
  usage_date date not null,
  budget_scope text not null default 'intake',
  reserved_cost bigint not null check (reserved_cost between 1 and 5000000),
  actual_cost bigint,
  status text not null default 'reserved',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (usage_date,budget_scope) references tokomak.llm_daily_usage on delete restrict,
  check (
    (status in ('reserved','uncertain') and actual_cost is null) or
    (status='settled' and actual_cost is not null and actual_cost between 1 and reserved_cost) or
    (status='released' and actual_cost is not null and actual_cost=0)
  )
);
create index reservations_by_day on tokomak.llm_usage_reservations(usage_date,budget_scope);

alter table tokomak.reports enable row level security;
alter table tokomak.leads enable row level security;
alter table tokomak.rate_limits enable row level security;
alter table tokomak.llm_daily_usage enable row level security;
alter table tokomak.llm_usage_reservations enable row level security;
revoke all on all tables in schema tokomak from public, anon, authenticated, service_role;

create function public.tokomak_save(p_request uuid, p_workloads jsonb, p_result jsonb, p_catalogue text, p_method text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  saved tokomak.reports%rowtype;
begin
  if p_result->>'catalogueVersion' is distinct from p_catalogue or
     jsonb_typeof(p_result->'results') is distinct from 'array' or
     jsonb_array_length(p_result->'results') <> jsonb_array_length(p_workloads)
  then raise exception 'Invalid snapshot'; end if;
  insert into tokomak.reports(request_id,workload_data,result_data,pricing_catalogue_version,methodology_version)
    values(p_request,p_workloads,p_result,p_catalogue,p_method)
    on conflict(request_id) do nothing returning * into saved;
  if not found then
    select * into strict saved from tokomak.reports where request_id=p_request;
    if saved.workload_data<>p_workloads or saved.pricing_catalogue_version<>p_catalogue or
       saved.methodology_version<>p_method or saved.result_data<>p_result
    then return jsonb_build_object('conflict',true); end if;
  end if;
  return jsonb_build_object('id',saved.id,'createdAt',saved.created_at,'schemaVersion',saved.schema_version,
    'catalogueVersion',saved.pricing_catalogue_version,'methodologyVersion',saved.methodology_version);
end $$;

create function public.tokomak_report(p_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id',id,'createdAt',created_at,'schemaVersion',schema_version,
    'catalogueVersion',pricing_catalogue_version,'methodologyVersion',methodology_version,'report',result_data)
  from tokomak.reports where id=p_id
$$;

create function public.tokomak_lead(p_report uuid,p_email text,p_company text,p_role text,p_band text,p_interest text,p_consent boolean)
returns text language plpgsql security definer set search_path = '' as $$
begin
  insert into tokomak.leads(report_id,email,company_name,role,spend_band,interest_type,marketing_consent)
    values(p_report,p_email,p_company,p_role,p_band,p_interest,p_consent)
    on conflict(report_id,email,interest_type) do nothing;
  if found then return 'stored'; end if;
  return 'duplicate';
exception when foreign_key_violation then return 'missing';
end $$;

create function public.tokomak_limit(p_endpoint text,p_hash text,p_limit integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  started timestamptz := date_trunc('minute',clock_timestamp());
  expiry timestamptz := started + interval '1 minute';
begin
  if p_limit is null or p_limit not between 1 and 1000 then raise exception 'Invalid limit'; end if;
  delete from tokomak.rate_limits where ctid in
    (select ctid from tokomak.rate_limits where expires_at<=started order by expires_at limit 64 for update skip locked);
  insert into tokomak.rate_limits as r(endpoint,client_hash,window_start,request_count,expires_at)
    values(p_endpoint,p_hash,started,1,expiry)
    on conflict(endpoint,client_hash,window_start) do update set request_count=r.request_count+1
    where r.request_count<p_limit;
  if found then return 0; end if;
  return greatest(1,ceil(extract(epoch from expiry-clock_timestamp()))::integer);
end $$;

create function public.tokomak_reserve(p_id uuid,p_worst bigint,p_limit bigint)
returns text language plpgsql security definer set search_path = '' as $$
declare
  utc_now timestamp := clock_timestamp() at time zone 'UTC';
  today date := utc_now::date;
begin
  if p_id is null or p_worst is null or p_worst not between 1 and 5000000 or
     p_limit is null or p_limit not between 1 and 5000000 then raise exception 'Invalid budget'; end if;
  -- Leave more than the maximum request deadline between admission and UTC rollover.
  if utc_now::time >= time '23:59' then return 'rollover'; end if;
  insert into tokomak.llm_daily_usage(usage_date) values(today) on conflict do nothing;
  update tokomak.llm_daily_usage set reserved_cost=reserved_cost+p_worst,
    request_count=request_count+1,updated_at=clock_timestamp()
    where usage_date=today and budget_scope='intake' and reserved_cost+settled_cost+p_worst<=p_limit;
  if not found then return 'budget'; end if;
  -- A duplicate UUID aborts the entire transaction, including the counter increment.
  insert into tokomak.llm_usage_reservations(id,usage_date,reserved_cost) values(p_id,today,p_worst);
  return p_id::text;
end $$;

create function public.tokomak_finish(p_id uuid,p_status text,p_actual bigint)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  held tokomak.llm_usage_reservations%rowtype;
begin
  if p_status is null or p_status not in ('settled','released','uncertain') then raise exception 'Invalid status'; end if;
  select * into held from tokomak.llm_usage_reservations where id=p_id for update;
  if not found then return false; end if;
  if held.status <> 'reserved' then
    return held.status=p_status and held.actual_cost is not distinct from p_actual;
  end if;
  -- Table checks reject overcharges, negative amounts and inconsistent release states.
  update tokomak.llm_usage_reservations set status=p_status,actual_cost=p_actual,updated_at=clock_timestamp() where id=p_id;
  if p_status <> 'uncertain' then
    update tokomak.llm_daily_usage set reserved_cost=reserved_cost-held.reserved_cost,
      settled_cost=settled_cost+p_actual,updated_at=clock_timestamp()
      where usage_date=held.usage_date and budget_scope=held.budget_scope;
  end if;
  return true;
end $$;

create function public.tokomak_usage()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('reserved',reserved_cost,'settled',settled_cost,'requests',request_count)
    from tokomak.llm_daily_usage where usage_date=(now() at time zone 'UTC')::date and budget_scope='intake'
$$;

revoke all on function public.tokomak_save(uuid,jsonb,jsonb,text,text), public.tokomak_report(uuid),
  public.tokomak_lead(uuid,text,text,text,text,text,boolean), public.tokomak_limit(text,text,integer),
  public.tokomak_reserve(uuid,bigint,bigint), public.tokomak_finish(uuid,text,bigint), public.tokomak_usage()
  from public,anon,authenticated;
grant execute on function public.tokomak_save(uuid,jsonb,jsonb,text,text), public.tokomak_report(uuid),
  public.tokomak_lead(uuid,text,text,text,text,text,boolean), public.tokomak_limit(text,text,integer),
  public.tokomak_reserve(uuid,bigint,bigint), public.tokomak_finish(uuid,text,bigint), public.tokomak_usage()
  to service_role;
