/**
 * Isolated AnimatePresence + Suspense container for lazy AuthModal and CloudMigrationModal.
 * Keeps App.tsx lean and prevents auth/migration modal toggles from re-rendering the tracker grid.
 */

import { Suspense } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../auth/state/useAuthStore';
import { LazyAuthModal, LazyCloudMigrationModal } from '../../tracker/ui/lazyViews';
import { useMigrationStore } from '../state/useMigrationStore';

export function CloudOverlays() {
  const authModalOpen = useAuthStore((s) => s.authModalOpen);
  const migrationOpen = useMigrationStore((s) => s.open);

  return (
    <Suspense fallback={null}>
      <AnimatePresence>{authModalOpen && <LazyAuthModal key="auth-modal" />}</AnimatePresence>
      <AnimatePresence>{migrationOpen && <LazyCloudMigrationModal key="migration-modal" />}</AnimatePresence>
    </Suspense>
  );
}
