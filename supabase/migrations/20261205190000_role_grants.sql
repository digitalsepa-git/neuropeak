-- PostgREST'in konuştuğu rollere tablo izinlerini verir.
--
-- Bu izinler bugüne kadar yalnızca testlerin kurduğu yerel ortamda
-- (`supabase/tests/00_local_bootstrap.sql`) vardı. Barındırılan yeni
-- Supabase projeleri `anon` ve `authenticated` rollerine artık
-- kendiliğinden okuma/yazma izni vermiyor; varsayılan olarak yalnızca
-- `references`, `trigger` ve `truncate` geliyor. Sonuç: migration'ları
-- eksiksiz uygulanmış bir projede uygulama tek satır içerik okuyamıyor,
-- testler ise geçiyordu — çünkü yerel ortam cömertti.
--
-- Sınır burada değil, RLS'te. Her tabloda RLS açık ve en az bir ilke
-- var; bu dosya yalnızca ilkelerin değerlendirilebilmesi için gereken
-- kapıyı açıyor. Sonradan eklenen tablolar da aynı kapıyı bulsun diye
-- varsayılan izinler de ayarlanıyor.

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete
  on all tables in schema public
  to anon, authenticated, service_role;

grant usage, select
  on all sequences in schema public
  to anon, authenticated, service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables
  to anon, authenticated, service_role;

alter default privileges in schema public
  grant usage, select on sequences
  to anon, authenticated, service_role;
