import { isSupabaseConfigured, supabase } from './supabase';

/**
 * Hesap isteğe bağlıdır: uygulama ilk açılışta anonim oturum açar, böylece
 * kullanıcıdan hiçbir şey istemeden ilerleme buluta yazılabilir. Kullanıcı
 * sonradan Apple veya Google ile bağlanırsa aynı kullanıcı kimliği kalıcı
 * hesaba dönüşür ve veriler korunur (PR#7 ve sonrası).
 */
/**
 * Açılan oturum, aynı anda birden çok çağıran için paylaşılıyor.
 *
 * İki yerden çağrılıyor: eşitleme açılışı ve abonelik sağlayıcısı.
 * Paylaşmasaydık ikisi de "oturum yok" görüp ikisi de anonim giriş
 * yapardı — ikinci kullanıcı birincinin verisini devralamaz, yani
 * ilerleme başka bir kimliğe yazılırdı.
 */
let opening: Promise<string | null> | null = null;

export function ensureSession(): Promise<string | null> {
  opening ??= openSession().then((userId) => {
    // Başarısızlık önbelleğe alınmıyor: ağ yokken açılan uygulama,
    // ağ geldiğinde yeniden denesin.
    if (userId === null) opening = null;
    return userId;
  });

  return opening;
}

async function openSession(): Promise<string | null> {
  if (!isSupabaseConfigured || supabase === null) {
    return null;
  }

  try {
    const { data } = await supabase.auth.getSession();
    if (data.session !== null) {
      return data.session.user.id;
    }

    const { data: signedIn, error } = await supabase.auth.signInAnonymously();
    if (error !== null) {
      return null;
    }

    return signedIn.user?.id ?? null;
  } catch {
    // Ağ yoksa oturum bir sonraki açılışta açılır; uygulama çevrimdışı çalışır.
    return null;
  }
}

export async function getUserId(): Promise<string | null> {
  if (!isSupabaseConfigured || supabase === null) {
    return null;
  }

  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user.id ?? null;
  } catch {
    return null;
  }
}
