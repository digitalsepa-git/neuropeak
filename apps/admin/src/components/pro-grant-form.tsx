'use client';

import { useActionState } from 'react';

import { PRO_IDLE, grantPro, revokePro, type ProActionState } from '@/app/subscriptions/actions';

/**
 * Elle PRO verme ve geri alma.
 *
 * Hesaplar anonim: ad yok, e-posta yok. Bir kullanıcıyı bulmanın tek
 * yolu hesap kimliği ve o kimlik kullanıcıya destek mektubunun
 * içinde geliyor (uygulamada Ayarlar → Destek). Yani akış şu: kişi
 * yazıyor, mektubun altındaki kimlik buraya yapıştırılıyor.
 *
 * Gerekçe zorunlu. Altı ay sonra "bu hesaba neden süresiz PRO
 * verilmiş" sorusunun cevabı başka hiçbir yerde durmuyor.
 */

function Message({ state }: { state: ProActionState }) {
  if (state.status === 'idle') return null;

  return (
    <p
      className={`mt-sm text-bodysmall ${state.status === 'error' ? 'text-danger' : 'text-fg-muted'}`}
      role="status"
    >
      {state.message}
    </p>
  );
}

const field =
  'w-full rounded-md border border-border bg-surface px-sm py-1.5 text-bodysmall ' +
  'focus:border-brand focus:outline-none';

export function ProGrantForm() {
  const [grantState, grant, granting] = useActionState(grantPro, PRO_IDLE);
  const [revokeState, revoke, revoking] = useActionState(revokePro, PRO_IDLE);

  return (
    <div className="rounded-lg border border-border bg-surface p-md shadow-card">
      <h2 className="text-subheading font-semibold">Elle PRO ver</h2>
      <p className="mt-1 mb-md text-bodysmall text-fg-muted">
        Test eden kişiye, iadesi yapılmış bir müşteriye ya da basına. Mağaza aboneliğine dokunmuyor:
        ikisi ayrı tutuluyor ve biri bitince diğeri devam ediyor.
      </p>

      <form action={grant} className="grid gap-sm sm:grid-cols-[1fr_1fr_auto]">
        <label className="sm:col-span-2">
          <span className="mb-1 block text-caption font-medium text-fg-muted">Hesap kimliği</span>
          <input
            name="userId"
            required
            placeholder="00000000-0000-0000-0000-000000000000"
            className={`${field} font-mono`}
          />
        </label>

        <label>
          <span className="mb-1 block text-caption font-medium text-fg-muted">
            Bitiş (boş = süresiz)
          </span>
          <input name="until" type="date" className={field} />
        </label>

        <label className="sm:col-span-2">
          <span className="mb-1 block text-caption font-medium text-fg-muted">Gerekçe</span>
          <input
            name="reason"
            required
            minLength={3}
            maxLength={200}
            placeholder="Basın incelemesi — Webtekno"
            className={field}
          />
        </label>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={granting}
            className="w-full rounded-md bg-brand px-md py-1.5 text-bodysmall font-medium text-on-brand disabled:opacity-60"
          >
            {granting ? 'Veriliyor…' : 'PRO ver'}
          </button>
        </div>
      </form>

      <Message state={grantState} />

      <form action={revoke} className="mt-lg border-t border-border pt-md">
        <span className="mb-1 block text-caption font-medium text-fg-muted">
          Elle verilmiş erişimi geri al
        </span>
        <div className="flex gap-sm">
          <input
            name="userId"
            required
            placeholder="00000000-0000-0000-0000-000000000000"
            className={`${field} font-mono`}
          />
          <button
            type="submit"
            disabled={revoking}
            className="shrink-0 rounded-md border border-border px-md py-1.5 text-bodysmall font-medium disabled:opacity-60"
          >
            {revoking ? 'Alınıyor…' : 'Geri al'}
          </button>
        </div>
        <p className="mt-1 text-caption text-fg-subtle">
          O hesaptaki bütün elle verilmiş kayıtları kapatıyor. Satırlar silinmiyor, kimin ne zaman
          verdiği kayıtta kalıyor.
        </p>
      </form>

      <Message state={revokeState} />
    </div>
  );
}
