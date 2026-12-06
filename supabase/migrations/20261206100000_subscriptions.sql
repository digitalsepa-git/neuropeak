-- PRO yetkisinin sunucudaki kaynağı.
--
-- `profiles.is_pro` ilk göçten beri şemada duruyor ve bugüne kadar
-- ona hiçbir kod yazmıyordu. Yetki yalnızca telefondaki RevenueCat
-- SDK'sında yaşıyordu; sunucu kimin abone olduğunu bilmiyordu.
-- Görünen sonuçları: paneldeki "PRO üye" sayısı hep sıfır,
-- CRM'in `is_pro` kuralları hiç eşleşmiyor, ülke dağılımındaki PRO
-- kolonu boş. Görünmeyen sonucu daha ağır: bir kullanıcıya elle PRO
-- vermenin yolu yoktu — test eden kişiye, iadesi yapılmış bir
-- müşteriye, basına ya da desteğe yazan birine.
--
-- Üç tablo:
--
-- `subscriptions` — mağazadan gelen güncel durum, kullanıcı başına
-- tek satır. Webhook buraya yazıyor.
--
-- `subscription_events` — gelen her olayın kaydı. `event_id` tekil:
-- RevenueCat teslim edilemeyen olayı yeniden gönderiyor ve aynı olay
-- iki kez işlenmemeli.
--
-- `pro_grants` — yöneticinin elle verdiği erişim; gerekçesi ve kimin
-- verdiği yazılı. Mağaza durumundan ayrı duruyor çünkü ikisi
-- birbirini ezmemeli: webhook bir olay yazdığında elle verilmiş
-- erişim kaybolmamalı, elle verilmiş erişim de gerçek aboneliğin
-- bitiş tarihini gizlememeli.
--
-- `profiles.is_pro` ve `pro_expires_at` bu üçünden türetiliyor
-- (`refresh_pro`). Türetilmiş olmaları işin özü: uygulama, panel ve
-- segmentler tek alan okuyor ve yetkinin hangi yoldan geldiğine
-- bakmak zorunda değil.
--
-- Üç tabloda da RLS açık ve **hiçbir ilke yok**, yani `anon` ve
-- `authenticated` için kapalı. Tablo izinleri
-- `20261205190000_role_grants.sql`'deki varsayılan izinlerle
-- kendiliğinden geliyor; sınır izinler değil RLS. Panel bu tablolara
-- doğrudan değil, aşağıdaki `admin_*` fonksiyonlarıyla bakıyor.

-- ---------------------------------------------------------------- tablolar

create table public.subscriptions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  -- RevenueCat'teki kimlik. Uygulama oturum açarken `logIn(userId)`
  -- çağırdığı için normalde `user_id` ile aynı; olayın hangi
  -- kimlikle geldiğini yine de saklıyoruz çünkü anonim kimlikten
  -- hesaba geçişte RevenueCat takma kimlik tutuyor ve bir sorun
  -- çıktığında aradaki fark tek ipucu olur.
  app_user_id text not null,
  product_id text,
  store text,
  environment text not null default 'PRODUCTION',
  -- `cancelled` "otomatik yenileme kapandı" demek, "erişim bitti"
  -- değil; bitiş tarihine kadar abone PRO kalıyor. Erişim kararını
  -- bu yüzden durum değil `expires_at` veriyor (`refresh_pro`).
  status text not null check (
    status in ('active', 'expired', 'cancelled', 'billing_issue', 'paused', 'refunded')
  ),
  is_trial boolean not null default false,
  expires_at timestamptz,
  last_event_at timestamptz not null,
  updated_at timestamptz not null default now()
);

alter table public.subscriptions enable row level security;

create table public.subscription_events (
  id bigint generated always as identity primary key,
  event_id text not null unique,
  -- Olay bir hesaba bağlanamadıysa null: anonim RevenueCat kimliği
  -- ($RCAnonymousID:...) ya da artık silinmiş bir kullanıcı. Olay
  -- yine de yazılıyor; kaybolan olay, hiç gelmemiş olaydan ayırt
  -- edilemez.
  user_id uuid references public.profiles (id) on delete set null,
  app_user_id text not null,
  type text not null,
  product_id text,
  store text,
  environment text,
  expires_at timestamptz,
  event_at timestamptz not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index subscription_events_user_idx
  on public.subscription_events (user_id, event_at desc);

alter table public.subscription_events enable row level security;

create table public.pro_grants (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  granted_by uuid not null references auth.users (id) on delete restrict,
  -- Gerekçe zorunlu. Elle verilmiş erişim altı ay sonra kimsenin
  -- hatırlamadığı bir satıra dönüşüyor; "neden" alanı boş
  -- bırakılabilirse boş bırakılır.
  reason text not null check (char_length(btrim(reason)) between 3 and 200),
  -- null = süresiz.
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index pro_grants_active_idx
  on public.pro_grants (user_id)
  where revoked_at is null;

alter table public.pro_grants enable row level security;

-- ---------------------------------------------------------------- türetme

-- `profiles` güncelleme bekçisine ikinci bir kapı.
--
-- `is_pro` ve `pro_expires_at` istemciden değiştirilemiyor; bu
-- doğru ve öyle kalıyor. Ama artık onları yazan bir sunucu yolu var
-- ve o yol `security definer` bir fonksiyon, yani `auth.role()`
-- hâlâ `authenticated`. Yıldız defteri tetikleyicisinin yıllardır
-- kullandığı desenin aynısı: fonksiyon işlem boyunca bir bayrak
-- kuruyor, bekçi o bayrağı tanıyor.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
as $$
begin
  if (select auth.role()) = 'service_role' then
    return new;
  end if;

  -- Yıldız defteri tetikleyicisi bakiyeyi kendisi yazar; bayrağı o kurar.
  if coalesce(current_setting('neuropeak.ledger_apply', true), 'off') = 'on' then
    return new;
  end if;

  -- PRO yetkisini `refresh_pro` yazar; bayrağı o kurar.
  if coalesce(current_setting('neuropeak.pro_apply', true), 'off') = 'on' then
    return new;
  end if;

  if new.star_balance is distinct from old.star_balance
    or new.is_pro is distinct from old.is_pro
    or new.pro_expires_at is distinct from old.pro_expires_at
  then
    raise exception 'profiles: bu alanlar istemciden değiştirilemez';
  end if;

  return new;
end;
$$;

-- Mağaza durumu ile elle verilmiş erişimden `profiles`'ı günceller.
--
-- İkisinden biri açıksa PRO. Bitiş tarihi ikisinin **sonrakisi**:
-- aboneliği Mart'ta bitecek birine Haziran'a kadar elle erişim
-- verildiyse Haziran yazılıyor. Süresiz bir erişim tarihi
-- siliyor — "süresiz" en uzak tarihten de uzun.
create or replace function public.refresh_pro(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  store_until timestamptz;
  store_open boolean := false;
  grant_open boolean := false;
  grant_forever boolean := false;
  grant_until timestamptz;
  pro_flag boolean;
  pro_until timestamptz;
begin
  -- İade edilmiş abonelik hiç olmamış sayılıyor: para geri verildi.
  select s.expires_at into store_until
  from public.subscriptions s
  where s.user_id = p_user and s.status <> 'refunded';

  store_open := store_until is not null and store_until > now();

  select count(*) > 0, bool_or(g.expires_at is null), max(g.expires_at)
    into grant_open, grant_forever, grant_until
  from public.pro_grants g
  where g.user_id = p_user
    and g.revoked_at is null
    and (g.expires_at is null or g.expires_at > now());

  pro_flag := store_open or coalesce(grant_open, false);

  if not pro_flag then
    pro_until := null;
  elsif coalesce(grant_forever, false) then
    pro_until := null;
  else
    -- greatest() null'ları atlıyor, yani kapalı taraf hesaba girmiyor.
    pro_until := greatest(case when store_open then store_until end, grant_until);
  end if;

  perform set_config('neuropeak.pro_apply', 'on', true);

  update public.profiles
  set is_pro = pro_flag,
      pro_expires_at = pro_until,
      updated_at = now()
  where id = p_user
    and (is_pro is distinct from pro_flag or pro_expires_at is distinct from pro_until);
end;
$$;

revoke all on function public.refresh_pro(uuid) from public;

-- ---------------------------------------------------------------- webhook

-- RevenueCat olayını yazar.
--
-- Üç iş tek işlemde: olayı kaydet, mağaza durumunu güncelle,
-- `profiles`'ı yenile. Tek işlem olması önemli — olay yazılıp durum
-- yazılmazsa olay bir daha gelmeyecek (tekil kimlik onu eler) ve
-- yetki sessizce eksik kalır.
--
-- `p_status` null geldiğinde olay yalnızca kaydediliyor: RevenueCat'in
-- test olayları ve `pro` yetkisiyle ilgisi olmayan olaylar böyle
-- geliyor. Kaydedilip uygulanmamaları, görünmez kalmalarından iyi.
--
-- Yalnızca `service_role` çağırabiliyor; webhook Edge Function'ı o
-- anahtarla konuşuyor. Panel bu fonksiyona hiç dokunmuyor.
create or replace function public.apply_subscription_event(
  p_event_id text,
  p_app_user_id text,
  p_type text,
  p_status text,
  p_product_id text,
  p_store text,
  p_environment text,
  p_expires_at timestamptz,
  p_event_at timestamptz,
  p_is_trial boolean,
  p_payload jsonb
)
returns table (applied boolean, matched_user uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid;
  fresh boolean;
begin
  if (select auth.role()) <> 'service_role' then
    raise exception 'apply_subscription_event: yalnızca service_role'
      using errcode = 'insufficient_privilege';
  end if;

  -- RevenueCat'teki kimlik bizim kullanıcı kimliğimiz; uygulama
  -- oturumu kurarken `logIn(userId)` çağırıyor. Anonim kimlikle
  -- gelen olay bir hesaba bağlanamaz, atılmaz da.
  begin
    target := p_app_user_id::uuid;
  exception
    when invalid_text_representation then target := null;
  end;

  if target is not null and not exists (select 1 from public.profiles where id = target) then
    target := null;
  end if;

  insert into public.subscription_events (
    event_id, user_id, app_user_id, type, product_id, store,
    environment, expires_at, event_at, payload
  )
  values (
    p_event_id, target, p_app_user_id, p_type, p_product_id, p_store,
    p_environment, p_expires_at, p_event_at, p_payload
  )
  on conflict (event_id) do nothing;

  fresh := found;

  if not fresh or target is null or p_status is null then
    return query select fresh, target;
    return;
  end if;

  insert into public.subscriptions as s (
    user_id, app_user_id, product_id, store, environment,
    status, is_trial, expires_at, last_event_at
  )
  values (
    target, p_app_user_id, p_product_id, p_store,
    coalesce(p_environment, 'PRODUCTION'),
    p_status, coalesce(p_is_trial, false), p_expires_at, p_event_at
  )
  on conflict (user_id) do update
  set app_user_id = excluded.app_user_id,
      product_id = excluded.product_id,
      store = excluded.store,
      environment = excluded.environment,
      status = excluded.status,
      is_trial = excluded.is_trial,
      expires_at = excluded.expires_at,
      last_event_at = excluded.last_event_at,
      updated_at = now()
  -- Olaylar sırasız gelebiliyor; eski bir olay yeni durumu ezmesin.
  where excluded.last_event_at >= s.last_event_at;

  perform public.refresh_pro(target);

  return query select true, target;
end;
$$;

revoke all on function public.apply_subscription_event(
  text, text, text, text, text, text, text, timestamptz, timestamptz, boolean, jsonb
) from public;

grant execute on function public.apply_subscription_event(
  text, text, text, text, text, text, text, timestamptz, timestamptz, boolean, jsonb
) to service_role;

-- ---------------------------------------------------------------- panel

-- Elle PRO verme.
--
-- Mağaza aboneliğine dokunmuyor: yeni bir `pro_grants` satırı
-- açıyor. Aynı kullanıcıya ikinci kez verilebilir, geçmiş görünür
-- kalsın.
create or replace function public.admin_grant_pro(
  p_user uuid,
  p_reason text,
  p_until timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.require_admin();

  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'admin_grant_pro: böyle bir kullanıcı yok';
  end if;

  if p_until is not null and p_until <= now() then
    raise exception 'admin_grant_pro: bitiş tarihi geçmişte';
  end if;

  insert into public.pro_grants (user_id, granted_by, reason, expires_at)
  values (p_user, (select auth.uid()), p_reason, p_until);

  perform public.refresh_pro(p_user);
end;
$$;

revoke all on function public.admin_grant_pro(uuid, text, timestamptz) from public;
grant execute on function public.admin_grant_pro(uuid, text, timestamptz) to authenticated;

-- Elle verilmiş erişimi geri alır.
--
-- Satırları silmiyor, `revoked_at` yazıyor: kimin ne zaman ne
-- verdiği ve geri aldığı kayıtta kalıyor. Mağaza aboneliği olan bir
-- kullanıcı bundan etkilenmiyor — `refresh_pro` onu mağazadan
-- yeniden açıyor.
create or replace function public.admin_revoke_pro(p_user uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  affected integer;
begin
  perform public.require_admin();

  update public.pro_grants
  set revoked_at = now(), revoked_by = (select auth.uid())
  where pro_grants.user_id = p_user and pro_grants.revoked_at is null;

  get diagnostics affected = row_count;

  perform public.refresh_pro(p_user);
  return affected;
end;
$$;

revoke all on function public.admin_revoke_pro(uuid) from public;
grant execute on function public.admin_revoke_pro(uuid) to authenticated;

-- Panelin abonelik listesi.
--
-- Yalnızca aboneliği ya da elle verilmiş erişimi olan kullanıcılar.
-- Bütün kullanıcıları listelemek panelin işi değil: `profiles`
-- panele kapalı ve kapalı kalıyor.
create or replace function public.admin_subscriptions(limit_count integer default 100)
returns table (
  user_id uuid,
  display_name text,
  country_code text,
  is_pro boolean,
  pro_expires_at timestamptz,
  source text,
  product_id text,
  status text,
  is_trial boolean,
  store_expires_at timestamptz,
  grant_reason text,
  grant_expires_at timestamptz,
  last_event_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.require_admin();

  return query
  with grants as (
    select
      g.user_id,
      (array_agg(g.reason order by g.created_at desc))[1] as reason,
      case when bool_or(g.expires_at is null) then null else max(g.expires_at) end as until,
      bool_or(g.expires_at is null) as forever
    from public.pro_grants g
    where g.revoked_at is null
      and (g.expires_at is null or g.expires_at > now())
    group by g.user_id
  ),
  people as (
    select s.user_id from public.subscriptions s
    union
    select x.user_id from grants x
  )
  select
    p.id,
    p.display_name,
    coalesce(p.country_code::text, 'ZZ'),
    p.is_pro,
    p.pro_expires_at,
    case
      when s.user_id is not null and x.user_id is not null then 'ikisi'
      when s.user_id is not null then 'mağaza'
      else 'elle'
    end,
    s.product_id,
    s.status,
    coalesce(s.is_trial, false),
    s.expires_at,
    x.reason,
    case when coalesce(x.forever, false) then null else x.until end,
    s.last_event_at
  from people
  join public.profiles p on p.id = people.user_id
  left join public.subscriptions s on s.user_id = people.user_id
  left join grants x on x.user_id = people.user_id
  order by p.is_pro desc, s.last_event_at desc nulls last, p.id
  limit greatest(coalesce(limit_count, 100), 1);
end;
$$;

revoke all on function public.admin_subscriptions(integer) from public;
grant execute on function public.admin_subscriptions(integer) to authenticated;

-- Abonelik özeti: panelin üstündeki sayılar.
create or replace function public.admin_subscription_summary()
returns table (
  pro_total bigint,
  store_active bigint,
  trials bigint,
  manual_grants bigint,
  billing_issues bigint,
  events_7d bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.require_admin();

  return query
  select
    (select count(*) from public.profiles where is_pro),
    (select count(*) from public.subscriptions
      where status <> 'refunded' and expires_at is not null and expires_at > now()),
    (select count(*) from public.subscriptions
      where is_trial and expires_at is not null and expires_at > now()),
    (select count(*) from public.pro_grants
      where revoked_at is null and (expires_at is null or expires_at > now())),
    (select count(*) from public.subscriptions where status = 'billing_issue'),
    (select count(*) from public.subscription_events
      where event_at >= now() - interval '7 days');
end;
$$;

revoke all on function public.admin_subscription_summary() from public;
grant execute on function public.admin_subscription_summary() to authenticated;

-- Son webhook olayları; panelde "geliyor mu" sorusunun cevabı.
create or replace function public.admin_subscription_events(limit_count integer default 20)
returns table (
  event_id text,
  user_id uuid,
  app_user_id text,
  type text,
  product_id text,
  environment text,
  event_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.require_admin();

  return query
  select e.event_id, e.user_id, e.app_user_id, e.type, e.product_id, e.environment, e.event_at
  from public.subscription_events e
  order by e.event_at desc
  limit greatest(coalesce(limit_count, 20), 1);
end;
$$;

revoke all on function public.admin_subscription_events(integer) from public;
grant execute on function public.admin_subscription_events(integer) to authenticated;
