import { Card, CardContent } from '@/components/ui/card';
import { KC_SETTLE_NON_CLAIMS } from '@/lib/api/kc-settle';

export function NonClaimsCard() {
  return (
    <Card role="note" aria-label="KC-Settle non-claims">
      <CardContent className="pt-6">
        <p className="text-sm text-muted-foreground">{KC_SETTLE_NON_CLAIMS}</p>
      </CardContent>
    </Card>
  );
}
