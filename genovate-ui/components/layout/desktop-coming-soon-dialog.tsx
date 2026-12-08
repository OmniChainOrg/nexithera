'use client';

import Link from 'next/link';
import type { AppManifest } from '@/lib/apps/registry';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const WAITLIST_EMAIL = 'contact@nexithera.com';

export function DesktopComingSoonDialog({
  app,
  onOpenChange,
}: {
  app: AppManifest | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={app !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        {app && (
          <>
            <DialogHeader>
              <DialogTitle>{app.name} Desktop Client</DialogTitle>
              <DialogDescription>
                The {app.name} dApp is currently in final compilation and security review. Web access
                is live.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="gap-2 sm:justify-end">
              <Button variant="outline" asChild>
                <a
                  href={`mailto:${WAITLIST_EMAIL}?subject=${encodeURIComponent(`${app.name} desktop waitlist`)}`}
                >
                  Join Waitlist
                </a>
              </Button>
              <Button asChild>
                <Link href={app.route} onClick={() => onOpenChange(false)}>
                  Explore Web Version
                </Link>
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
