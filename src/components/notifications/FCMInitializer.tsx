import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { RootState } from '@/module/store/store';
import { firebaseService } from '@/services/firebase.service';
import { isFirebaseConfigured } from '@/config/firebase.config';
import {
  notificationKeys,
  requestNotificationRefresh,
} from '@/services/notificationService';
import { toast } from 'sonner';
import { resolveNotificationUrl } from '@/utils/notificationNavigation';
import { getPortalHome } from '@/utils/roles';

export function FCMInitializer() {
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [skipped, setSkipped] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const initializedForUser = useRef<string | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const notificationContextRef = useRef<{ basePath: string; accountPath: string }>({
    basePath: location.pathname,
    accountPath: '/',
  });

  const { isAuthenticated, user, loading: authLoading } = useSelector(
    (state: RootState) => state.authReducer
  );
  notificationContextRef.current = {
    basePath: location.pathname,
    accountPath: getPortalHome(user?.roles),
  };

  useEffect(() => {
    let cancelled = false;
    let unsubscribeForeground: (() => void) | null = null;

    const initializeFCM = async () => {
      if (
        !isAuthenticated ||
        !user ||
        authLoading ||
        initializedForUser.current === user.uuid
      ) {
        return;
      }

      initializedForUser.current = user.uuid;

      if (!isFirebaseConfigured()) {
        setSkipped(true);
        setIsInitialized(true);
        return;
      }

      try {
        setIsLoading(true);
        setError(null);

        const initialized = await firebaseService.initialize();
        if (!initialized) {
          if (firebaseService.wasSkipped()) {
            setSkipped(true);
            setIsInitialized(true);
            return;
          }
          throw new Error('Failed to initialize Firebase service');
        }

        unsubscribeForeground = await firebaseService.subscribeToForegroundMessages(
          ({ title, body, data }) => {
            if (cancelled) return;
            requestNotificationRefresh();
            void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
            const url = resolveNotificationUrl(
              data?.url || data?.path || data?.deepLink || data?.link,
              {
                origin: window.location.origin,
                basePath: notificationContextRef.current.basePath,
                type: data?.type,
                accountPath: notificationContextRef.current.accountPath,
              },
            );
            toast(title || 'New notification', {
              description: body,
              action: {
                label: 'Open',
                onClick: () => navigate(url),
              },
            });
          }
        );

        if (!unsubscribeForeground) {
          console.warn('Failed to subscribe to foreground messages');
        }

        // Do not prompt for browser permission on an arbitrary authenticated page load.
        // A pre-authorized user (or a saved token) continues to register silently.
        if (Notification.permission === 'granted' || firebaseService.hasExistingToken()) {
          const tokenResult = await firebaseService.getFCMToken();
          setFcmToken(tokenResult.token);
          if (tokenResult.token) {
            await firebaseService.sendTokenToBackend(tokenResult.token);
          } else if (tokenResult.skipped) {
            setSkipped(true);
          }
        } else {
          setSkipped(true);
        }

        setIsInitialized(true);
      } catch (err) {
        console.error('FCM initialization failed:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setIsLoading(false);
      }
    };

    void initializeFCM();
    return () => {
      cancelled = true;
      unsubscribeForeground?.();
    };
  }, [
    authLoading,
    isAuthenticated,
    navigate,
    queryClient,
    user?.uuid,
  ]);

  useEffect(() => {
    if (!isAuthenticated) {
      initializedForUser.current = null;
      setFcmToken(null);
      setError(null);
      setSkipped(false);
      setIsInitialized(false);
      firebaseService.resetToken();
      queryClient.removeQueries({ queryKey: notificationKeys.all });
    }
  }, [isAuthenticated, queryClient]);

  if (import.meta.env.DEV && import.meta.env.VITE_DEBUG_FCM === 'true') {
    const configInfo = firebaseService.getConfigInfo();
    let status = 'Waiting for login';
    let bgColor = '#6b7280';

    if (isAuthenticated && user) {
      if (isLoading) {
        status = 'Initializing...';
        bgColor = '#f59e0b';
      } else if (skipped || !configInfo.isConfigured) {
        status = 'Opt-in or config pending';
      } else if (fcmToken) {
        status = 'Ready';
        bgColor = '#10b981';
      } else if (error) {
        status = 'Failed';
        bgColor = '#ef4444';
      } else if (isInitialized) {
        status = 'Initialized';
      }
    }

    return (
      <div
        style={{
          position: 'fixed',
          bottom: '10px',
          right: '10px',
          background: bgColor,
          color: 'white',
          padding: '8px 12px',
          borderRadius: '4px',
          fontSize: '12px',
          zIndex: 9999,
          maxWidth: '300px',
        }}
      >
        <div>FCM: {status}</div>
        <div style={{ fontSize: '10px', opacity: 0.8 }}>
          Auth: {isAuthenticated ? 'logged in' : 'Not logged in'}
        </div>
        {error && !skipped && (
          <div style={{ fontSize: '10px', opacity: 0.8 }}>Error: {error}</div>
        )}
      </div>
    );
  }

  return null;
}
