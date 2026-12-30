/**
 * Isolated AnimatePresence + LazyChunkBoundary + Suspense host for AuthModal
 * and CloudMigrationModal. Offline chunk failures close cleanly with a toast.
 */

import { Suspense } from 'react';
import { AnimatePresence } from 'framer-motion';
import { LazyChunkBoundary } from '../../../components/ui/LazyChunkBoundary';
import { useAuthStore } from '../../auth/state/useAuthStore';
import { LazyAuthModal, LazyCloudMigrationModal } from '../../tracker/ui/lazyViews';
import { useMigrationStore } from '../state/useMigrationStore';

export function CloudOverlays() {
  const authModalOpen = useAuthStore((s) => s.authModalOpen);
  const closeAuthModal = useAuthStore((s) => s.closeAuthModal);
  const migrationOpen = useMigrationStore((s) => s.open);
  const closePrompt = useMigrationStore((s) => s.closePrompt);

  return (
    <>
      <LazyChunkBoundary resetKey={authModalOpen} onErrorReset={closeAuthModal}>
        <Suspense fallback={null}>
          <AnimatePresence>{authModalOpen && <LazyAuthModal key="auth-modal" />}</AnimatePresence>
        </Suspense>
      </LazyChunkBoundary>
      <LazyChunkBoundary resetKey={migrationOpen} onErrorReset={closePrompt}>
        <Suspense fallback={null}>
          <AnimatePresence>{migrationOpen && <LazyCloudMigrationModal key="migration-modal" />}</AnimatePresence>
        </Suspense>
      </LazyChunkBoundary>
    </>
  );
}
