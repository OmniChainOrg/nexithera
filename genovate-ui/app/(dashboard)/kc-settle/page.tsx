'use client';

import { useState } from 'react';
import { NonClaimsCard } from '@/components/kc-settle/non-claims-card';
import { ParticipantConsole } from '@/components/kc-settle/participant-console';
import { SettlementNamespacePanel } from '@/components/kc-settle/settlement-namespace-panel';
import type { PreviewView } from '@/lib/api/kc-settle';

/** Read-only unless the deployment explicitly enables write controls. The gateway still enforces scopes. */
const WRITE_ENABLED = process.env.NEXT_PUBLIC_KC_SETTLE_WRITE === 'true';
const INSTITUTION_ID = process.env.NEXT_PUBLIC_KC_SETTLE_INSTITUTION ?? '';

export default function KcSettlePage() {
  const [preview, setPreview] = useState<PreviewView | null>(null);

  return (
    <div className="space-y-4">
      <NonClaimsCard />
      <div className="grid gap-4 lg:grid-cols-2">
        <ParticipantConsole
          institutionId={INSTITUTION_ID}
          writeEnabled={WRITE_ENABLED}
          onPreview={setPreview}
        />
        <SettlementNamespacePanel preview={preview} />
      </div>
    </div>
  );
}
