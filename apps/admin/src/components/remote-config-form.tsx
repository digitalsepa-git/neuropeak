'use client';

import {
  isValidRemoteValue,
  type RemoteConfig,
  type RemoteKeyDefinition,
  type RemoteValue,
} from '@neuropeak/core';
import { useActionState, useMemo, useState } from 'react';

import { REMOTE_IDLE, saveRemoteConfig } from '@/app/remote/actions';

/**
 * Uzaktan yapılandırma düzenleyicisi.
 *
 * Her alan kendi sözleşmesine göre doğrulanıyor ve geçersiz değerde
 * kaydetme kapanıyor. Bu ekrandan yazılan bir değer bütün kullanıcılara
 * anında gidiyor; hatayı burada yakalamak, uygulamanın varsayılana
 * düşmesini beklemekten iyi.
 *
 * Değişen alanlar işaretleniyor: on anahtarlık bir formda neyi
 * değiştirdiğini hatırlamak zor.
 *
 * Kaydet yalnızca değişenleri değil, veritabanında satırı olmayan
 * anahtarları da yazıyor. "Satırı yok" ile "varsayılan yazılı" aynı
 * şey değil: ilkinde uygulama kodun varsayılanına düşüyor ve o
 * varsayılan bir sonraki sürümde değişebilir. Paneldeki değeri
 * kalıcı kılmanın yolu satırı yazmak.
 */
export function RemoteConfigForm({
  definitions,
  values,
  canSave,
  source,
  missing,
}: {
  definitions: readonly RemoteKeyDefinition[];
  values: RemoteConfig;
  canSave: boolean;
  source: 'live' | 'defaults';
  missing: readonly string[];
}) {
  const [draft, setDraft] = useState<Record<string, RemoteValue>>({ ...values });
  const [state, action, pending] = useActionState(saveRemoteConfig, REMOTE_IDLE);

  // Kaydetme sonrası sunucu sayfayı yeniliyor ve `values` değişiyor;
  // taslak o yeni temele oturmalı, yoksa kaydedilmiş bir değer
  // "değişti" olarak kalır. React'in prop değişiminde state
  // düzeltme deseni: ek bir efekt gerekmiyor.
  const signature = JSON.stringify(values);
  const [baseline, setBaseline] = useState(signature);
  if (baseline !== signature) {
    setBaseline(signature);
    setDraft({ ...values });
  }

  const invalid = useMemo(
    () =>
      definitions.filter(
        (definition) => !isValidRemoteValue(definition, draft[definition.key] ?? ''),
      ),
    [definitions, draft],
  );

  const changed = useMemo(
    () => definitions.filter((definition) => draft[definition.key] !== values[definition.key]),
    [definitions, draft, values],
  );

  const missingSet = useMemo(() => new Set(missing), [missing]);

  // Yazılacaklar: değişenler ve satırı olmayanlar.
  const willWrite = useMemo(
    () =>
      definitions.filter(
        (definition) =>
          draft[definition.key] !== values[definition.key] || missingSet.has(definition.key),
      ),
    [definitions, draft, values, missingSet],
  );

  return (
    <form action={action}>
      {willWrite.map((definition) => (
        <input
          key={definition.key}
          type="hidden"
          name={definition.key}
          value={String(draft[definition.key])}
        />
      ))}

      {source === 'defaults' && canSave && (
        <p className="mb-sm rounded-md border border-border bg-surface-sunken p-sm text-caption text-fg-muted">
          Değerler okunamadı; ekranda koddaki varsayılanlar var. Kaydetmek yine de çalışıyor ama
          önce sayfayı yenileyip canlı değerleri görmek iyi olur.
        </p>
      )}

      {source === 'live' && missing.length > 0 && (
        <p className="mb-sm rounded-md border border-warning bg-surface-sunken p-sm text-caption text-fg-muted">
          <strong className="font-semibold">
            {missing.length} anahtarın veritabanında satırı yok.
          </strong>{' '}
          Uygulama onlar için koddaki varsayılanı kullanıyor. Kaydet bu satırları da yazıyor,
          böylece değer bir sonraki sürümde varsayılan değiştiğinde de aynı kalır.
        </p>
      )}

      <ul className="space-y-sm">
        {definitions.map((definition) => {
          const value = draft[definition.key];
          const isChanged = value !== values[definition.key];
          const isInvalid = !isValidRemoteValue(definition, value ?? '');
          const isMissing = missingSet.has(definition.key);

          return (
            <li
              key={definition.key}
              className={`rounded-lg border bg-surface p-md shadow-card ${
                isInvalid ? 'border-danger' : isChanged ? 'border-brand' : 'border-border'
              }`}
            >
              <div className="flex items-start justify-between gap-sm">
                <div className="min-w-0">
                  <label htmlFor={definition.key} className="text-bodysmall font-semibold">
                    {definition.label}
                  </label>
                  <p className="mt-0.5 text-caption text-fg-muted">{definition.description}</p>
                  <p className="mt-0.5 font-mono text-caption text-fg-subtle">{definition.key}</p>
                </div>

                <div className="flex shrink-0 flex-wrap justify-end gap-xs">
                  {isMissing && (
                    <span className="rounded-pill bg-surface-sunken px-xs py-0.5 text-overline font-semibold tracking-wide text-fg-muted uppercase">
                      Satırı yok
                    </span>
                  )}
                  {isChanged && (
                    <span className="rounded-pill bg-brand px-xs py-0.5 text-overline font-semibold tracking-wide text-on-brand uppercase">
                      Değişti
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-sm">
                <Field
                  definition={definition}
                  value={value}
                  onChange={(next) =>
                    setDraft((current) => ({ ...current, [definition.key]: next }))
                  }
                />
              </div>

              {isInvalid && (
                <p className="mt-xs text-caption text-danger">
                  {definition.type === 'number'
                    ? `Değer ${definition.min ?? 0} ile ${definition.max ?? '∞'} arasında olmalı`
                    : 'Geçersiz değer'}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-lg flex flex-wrap items-center gap-sm">
        <button
          type="submit"
          disabled={!canSave || pending || invalid.length > 0 || willWrite.length === 0}
          className="rounded-md bg-brand px-md py-1.5 text-bodysmall font-medium text-on-brand disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending
            ? 'Kaydediliyor…'
            : `Kaydet${willWrite.length > 0 ? ` (${willWrite.length})` : ''}`}
        </button>

        <button
          type="button"
          disabled={pending || changed.length === 0}
          onClick={() => setDraft({ ...values })}
          className="rounded-md border border-border px-md py-1.5 text-bodysmall disabled:cursor-not-allowed disabled:opacity-50"
        >
          Geri al
        </button>

        {state.status === 'saved' && (
          <p role="status" className="text-bodysmall text-success">
            {state.written === undefined
              ? 'Kaydedildi.'
              : `${state.written} anahtar kaydedildi. Uygulama bunu sonraki açılışta okuyor.`}
          </p>
        )}

        {state.status === 'error' && (
          <p role="alert" className="text-bodysmall text-danger">
            {state.message}
          </p>
        )}

        {!canSave && (
          <span className="text-caption text-fg-muted">
            Kaydetme Supabase bağlanınca açılır; değerler şimdilik varsayılanları gösteriyor.
          </span>
        )}
      </div>
    </form>
  );
}

function Field({
  definition,
  value,
  onChange,
}: {
  definition: RemoteKeyDefinition;
  value: RemoteValue | undefined;
  onChange: (next: RemoteValue) => void;
}) {
  const className =
    'w-full rounded-md border border-border bg-surface px-sm py-1.5 text-bodysmall outline-none focus:border-brand';

  if (definition.type === 'boolean') {
    return (
      <label className="flex items-center gap-xs text-bodysmall">
        <input
          id={definition.key}
          type="checkbox"
          checked={value === true}
          onChange={(event) => onChange(event.target.checked)}
          className="size-4"
        />
        {value === true ? 'Açık' : 'Kapalı'}
      </label>
    );
  }

  if (definition.type === 'number') {
    return (
      <input
        id={definition.key}
        type="number"
        min={definition.min}
        max={definition.max}
        value={typeof value === 'number' ? value : ''}
        onChange={(event) => onChange(Number(event.target.value))}
        className={className}
      />
    );
  }

  if (definition.options !== undefined) {
    return (
      <select
        id={definition.key}
        value={typeof value === 'string' ? value : ''}
        onChange={(event) => onChange(event.target.value)}
        className={className}
      >
        {definition.options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  }

  return (
    <input
      id={definition.key}
      type="text"
      value={typeof value === 'string' ? value : ''}
      onChange={(event) => onChange(event.target.value)}
      className={className}
    />
  );
}
