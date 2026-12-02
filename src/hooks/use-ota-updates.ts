import * as Updates from 'expo-updates';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type AppStateStatus, Platform } from 'react-native';

import { useAppDispatch } from '@/store';
import { showModal } from '@/store/slices/modalSlice';

export function useOtaUpdates(options: { listenInRoot?: boolean } = {}) {
  const { listenInRoot = false } = options;
  const dispatch = useAppDispatch();
  const updatesState = Updates.useUpdates();
  const [manualBusy, setManualBusy] = useState(false);
  const promptedUpdateRef = useRef<string | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const canCheckUpdates = Platform.OS !== 'web' && !__DEV__ && Updates.isEnabled;

  // Prompt user via custom modal whenever a downloaded update becomes pending
  useEffect(() => {
    if (!listenInRoot || !updatesState.isUpdatePending) return;
    const pendingId = updatesState.downloadedUpdate?.updateId ?? 'pending';
    if (promptedUpdateRef.current === pendingId) return;
    promptedUpdateRef.current = pendingId;

    dispatch(
      showModal({
        variant: 'confirm',
        title: 'Update Ready',
        message:
          'A new update for ModoStore has been downloaded. Restart now to apply the latest changes?',
        confirmLabel: 'Restart Now',
        cancelLabel: 'Later',
        actionId: 'OTA_RELOAD_CONFIRM',
      })
    );
  }, [
    dispatch,
    listenInRoot,
    updatesState.downloadedUpdate?.updateId,
    updatesState.isUpdatePending,
  ]);

  // Check for OTA updates when app returns to foreground
  useEffect(() => {
    if (!listenInRoot || !canCheckUpdates) return;

    const sub = AppState.addEventListener('change', async (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      if (
        (prevState === 'background' || prevState === 'inactive') &&
        nextState === 'active'
      ) {
        try {
          const check = await Updates.checkForUpdateAsync();
          if (check.isAvailable) {
            await Updates.fetchUpdateAsync();
          }
        } catch {
          // Silent background foreground check failure
        }
      }
    });

    return () => sub.remove();
  }, [canCheckUpdates, listenInRoot]);

  const checkForUpdatesManually = useCallback(async () => {
    if (Platform.OS === 'web') {
      dispatch(
        showModal({
          variant: 'info',
          title: 'Web Platform',
          message: 'EAS Over-The-Air updates apply to native iOS and Android builds.',
        })
      );
      return;
    }

    if (__DEV__ || !Updates.isEnabled) {
      dispatch(
        showModal({
          variant: 'info',
          title: 'Development Mode',
          message:
            'EAS Updates are disabled in local dev / Expo Go. Create an EAS preview or production build to receive live OTA updates.',
        })
      );
      return;
    }

    setManualBusy(true);
    try {
      const check = await Updates.checkForUpdateAsync();
      if (!check.isAvailable) {
        dispatch(
          showModal({
            variant: 'success',
            title: 'Up to Date',
            message: 'You are already running the latest version of ModoStore.',
          })
        );
        return;
      }

      const fetched = await Updates.fetchUpdateAsync();
      if (fetched.isNew) {
        dispatch(
          showModal({
            variant: 'confirm',
            title: 'Update Downloaded',
            message: 'A new update is ready to install. Restart ModoStore now?',
            confirmLabel: 'Restart Now',
            cancelLabel: 'Later',
            actionId: 'OTA_RELOAD_CONFIRM',
          })
        );
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to check for updates right now.';
      dispatch(
        showModal({
          variant: 'error',
          title: 'Update Check Failed',
          message,
        })
      );
    } finally {
      setManualBusy(false);
    }
  }, [dispatch]);

  return {
    ...updatesState,
    canCheckUpdates,
    isBusy: manualBusy || updatesState.isChecking || updatesState.isDownloading,
    checkForUpdatesManually,
  };
}
