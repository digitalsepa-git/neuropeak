import { REMOTE_KEYS } from '@neuropeak/core';

import { RemoteConfigForm } from '@/components/remote-config-form';
import { Shell } from '@/components/shell';
import { fetchRemoteSnapshot } from '@/lib/remote-live';
import { isSupabaseConfigured } from '@/lib/supabase';

export default async function RemotePage() {
  const snapshot = await fetchRemoteSnapshot();

  return (
    <Shell
      title="Uzaktan kontrol"
      description="Paywall, reklam, özellik anahtarları ve zorunlu sürüm. Uygulama bu değerleri açılışta okur."
    >
      <RemoteConfigForm
        definitions={REMOTE_KEYS}
        values={snapshot.config}
        canSave={isSupabaseConfigured}
        source={snapshot.source}
        missing={snapshot.missing}
      />
    </Shell>
  );
}
