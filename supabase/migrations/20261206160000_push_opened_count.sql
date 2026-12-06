-- Açılma sayacı kendini yazıyor.
--
-- `push_campaigns.opened_count` baştan beri şemadaydı ve ona hiçbir
-- kod yazmıyordu — `recipient_count` ile `delivered_count`'u
-- gönderim fonksiyonu dolduruyor, açılma ise gönderim anında
-- bilinmiyor. Sütunun hep sıfır kalması, en iyi kampanyayla en kötü
-- kampanyayı panelde birbirinden ayırt edilemez yapıyordu.
--
-- Sayaç tetikleyiciyle tutuluyor, panelde `count(*)` ile
-- hesaplanmıyor: teslim tablosu kampanya başına binlerce satır
-- olacak ve liste ekranı her açılışta hepsini taramamalı.
--
-- Yalnızca null'dan tarihe geçiş sayılıyor. Uygulama zaten ilk
-- açılışı yazıyor (`opened_at is null` koşuluyla), ama sayacın
-- doğruluğu oradaki koşula bağlı kalmamalı: iki yerde birden
-- korunuyor, çünkü yanlış sayılmış bir sayacı sonradan düzeltmenin
-- yolu yok.

-- Kampanya durumu bekçisine dar bir kapı.
--
-- Bekçi gönderilmiş kampanyayı donduruyor: `status` alanı bir yana,
-- herhangi bir güncelleme de geçmiyor, çünkü koşul yalnızca yeni
-- duruma bakıyordu. Sayacı yazan tetikleyici tam buraya çarpıyor ve
-- çarptığında bildirimi açan kullanıcının isteği hata veriyordu.
--
-- Donmuş kalsın: kapıyı duruma değil, bayrağa açıyoruz. Yıldız
-- defteri ve PRO yetkisi için kullanılan desenin aynısı — bayrağı
-- yalnızca tetikleyici kuruyor ve işi bitince kapatıyor.
create or replace function public.guard_campaign_status()
returns trigger
language plpgsql
as $$
begin
  if coalesce(current_setting('neuropeak.push_count', true), 'off') = 'on' then
    return new;
  end if;

  if current_setting('role', true) is distinct from 'service_role'
     and new.status is distinct from 'draft'
     and new.status is distinct from 'scheduled' then
    raise exception 'push_campaigns: durum yalnızca gönderen servis tarafından değiştirilir';
  end if;

  return new;
end;
$$;

create or replace function public.count_push_open()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.opened_at is null and new.opened_at is not null then
    perform set_config('neuropeak.push_count', 'on', true);

    update public.push_campaigns
    set opened_count = opened_count + 1,
        updated_at = now()
    where id = new.campaign_id;

    -- Bayrak hemen kapanıyor: işlemin geri kalanında açık kalsaydı
    -- aynı istek içindeki başka bir güncelleme de bekçiyi atlardı.
    perform set_config('neuropeak.push_count', 'off', true);
  end if;

  return new;
end;
$$;

revoke all on function public.count_push_open() from public;

create trigger push_deliveries_count_open
after update of opened_at on public.push_deliveries
for each row execute function public.count_push_open();
