-- Panelin ülke dağılımı.
--
-- `profiles` panele kapalı ve öyle kalıyor; burada yalnızca
-- toplamlar var. Panel kimin nerede olduğunu değil, hangi ülkeden
-- kaç kişi geldiğini görüyor.
--
-- Ülke `profiles.country_code`ten okunuyor; uygulama bunu cihazın
-- bölge ayarından yazıyor, konum servisinden değil. Yani sayı
-- "yaklaşık ülke" — yurt dışındaki bir kullanıcı telefonunu kendi
-- ülkesinin ayarlarıyla kullanıyorsa orada görünüyor.
--
-- Sütun yıllardır şemada duruyordu ve hiçbir kod ona yazmıyordu;
-- bu yüzden eski kayıtların çoğu boş kalacak. Boşlar atılmıyor,
-- "bilinmiyor" olarak sayılıyor: dağılımın paydası hep toplam
-- kullanıcı olsun, "yüzde 80'i Türkiye" derken payda sessizce
-- küçülmesin.

create or replace function public.admin_countries()
returns table (
  country_code text,
  users bigint,
  pro_users bigint,
  active_7d bigint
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
    coalesce(p.country_code::text, 'ZZ') as country_code,
    count(*) as users,
    count(*) filter (where p.is_pro) as pro_users,
    count(*) filter (
      where exists (
        select 1 from public.analytics_events e
        where e.user_id = p.id and e.created_at >= now() - interval '7 days'
      )
    ) as active_7d
  from public.profiles p
  group by coalesce(p.country_code::text, 'ZZ')
  order by count(*) desc, 1;
end;
$$;

revoke all on function public.admin_countries() from public;
grant execute on function public.admin_countries() to authenticated;
