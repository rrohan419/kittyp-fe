/**
 * Unified Service Worker for PWA + Firebase Messaging
 * 
 * This service worker combines:
 * - VitePWA functionality (caching, offline support)
 * - Firebase Cloud Messaging (push notifications)
 */

import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching';
import { registerRoute, NavigationRoute } from 'workbox-routing';
import { CacheFirst, NetworkFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import { clientsClaim } from 'workbox-core';
import { initializeApp } from "firebase/app";
import { getMessaging, onBackgroundMessage } from "firebase/messaging/sw";
import { resolveNotificationUrl } from './utils/notificationNavigation';

// Service Worker types
declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: any[];
  skipWaiting(): void;
  clients: any;
  location: Location;
  registration: ServiceWorkerRegistration;
  addEventListener(type: string, listener: EventListener): void;
};

// Event types for service worker
interface NotificationClickEvent extends Event {
  notification: Notification;
  action?: string;
  waitUntil(promise: Promise<any>): void;
}

interface MessageEvent extends Event {
  data?: {
    type?: string;
    path?: string;
    itemType?: string;
  };
}

interface ExtendableEvent extends Event {
  waitUntil(promise: Promise<any>): void;
}

const refreshOpenClients = async () => {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  clients.forEach((client) => client.postMessage({ type: 'NOTIFICATIONS_REFRESH' }));
};

// Precaching for PWA
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Use shared Firebase configuration (same as main app)
import { getFirebaseConfig, isFirebaseConfigured } from './config/firebase.shared';

// Initialize Firebase in service worker
const initializeFirebase = async () => {
  try {
    if (!isFirebaseConfigured()) {
      console.warn('⚠️ Firebase skipped in service worker: missing VITE_FIREBASE_* env vars');
      return;
    }

    const firebaseConfig = getFirebaseConfig();
    
    const firebaseApp = initializeApp(firebaseConfig);
    const messaging = getMessaging(firebaseApp);
    
    // Use Firebase's onBackgroundMessage handler to prevent duplicate notifications
    // Notification messages are displayed by FCM automatically. Manually display
    // data-only messages because the browser has no notification payload to render.
    onBackgroundMessage(messaging, (payload) => {
      if (payload.notification) return;

      const data = payload.data || {};
      const notificationTitle = data.title || "Kittyp Notification";
      const notificationOptions = {
        body: data.body || "You have a new notification",
        icon: data.icon || "/android-chrome-192x192.png",
        badge: "/android-chrome-192x192.png",
        image: data.image,
        data,
        requireInteraction: true,
        actions: [
          {
            action: 'open',
            title: 'Open App'
          },
          {
            action: 'close',
            title: 'Close'
          }
        ],
        tag: data.notificationId
          ? `kittyp-notification-${data.notificationId}`
          : 'kittyp-notification',
        renotify: true
      };
      
      return self.registration.showNotification(notificationTitle, notificationOptions);
    });
    
  } catch (error) {
    console.error('❌ Firebase initialization failed in service worker:', error);
  }
};

// Initialize Firebase when service worker starts
initializeFirebase();

// Allow offline navigation with fallback
let allowlist;
if (import.meta.env.DEV) {
  allowlist = [/^\/$/];
}

// Register navigation route with fallback
try {
  // Use createHandlerBoundToURL for navigation
  registerRoute(new NavigationRoute(
    createHandlerBoundToURL('index.html'),
    { allowlist },
  ));
} catch (error) {
  console.warn('Navigation route registration failed, using fallback:', error);
  // Ultimate fallback: simple network-first for navigation
  registerRoute(
    ({ request }) => request.mode === 'navigate',
    new NetworkFirst({
      cacheName: 'pages',
      plugins: [
        new ExpirationPlugin({
          maxEntries: 32,
          maxAgeSeconds: 24 * 60 * 60, // 24 hours
        }),
      ],
    })
  );
}

// PWA Caching Strategies
// Cache same-origin static images only (never signed S3 URLs or private clinical photos).
registerRoute(
  ({ request, url }) =>
    request.destination === 'image' &&
    url.origin === self.location.origin &&
    !url.search,
  new CacheFirst({
    cacheName: 'images',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
      }),
    ],
  })
);

registerRoute(
  ({ url }) => url.origin === 'https://images.unsplash.com',
  new CacheFirst({
    cacheName: 'unsplash-images',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 50,
        maxAgeSeconds: 30 * 24 * 60 * 60, // 30 days
      }),
    ],
  })
);

const API_ORIGINS = new Set([
  'https://api.kittyp.in',
  'https://kittyp-be-production.up.railway.app',
]);

registerRoute(
  ({ url, request }) => {
    if (!API_ORIGINS.has(url.origin)) return false;
    if (request.method !== 'GET') return false;
    // Never cache authenticated or cookie-bearing API responses — only public endpoints.
    if (request.headers.get('Authorization')) return false;
    if (request.credentials === 'include') return false;
    return url.pathname.startsWith('/api/v1/public/');
  },
  new NetworkFirst({
    cacheName: 'api-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 100,
        maxAgeSeconds: 5 * 60, // 5 minutes
      }),
    ],
  })
);

// Refresh open inboxes whenever the browser receives a push.
self.addEventListener('push', (event: ExtendableEvent) => {
  // This is refresh-only; Firebase remains responsible for rendering the push.
  event.waitUntil(refreshOpenClients());
});

// Handle notification clicks
self.addEventListener('notificationclick', (event: NotificationClickEvent) => {
  event.notification.close();
  
  if (event.action === 'open' || !event.action) {
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        // Get navigation path from notification data.
        const notificationData = event.notification.data || {};
        const navigationValue =
          notificationData.url ||
          notificationData.path ||
          notificationData.deepLink ||
          notificationData.link;
        
        // If app is already open, focus it and navigate
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            const currentUrl = new URL(client.url);
            const path = resolveNotificationUrl(navigationValue, {
              origin: self.location.origin,
              basePath: currentUrl.pathname,
              type: notificationData.type || notificationData.notificationType,
            });
            // Send message to navigate to the specific path
            client.postMessage({
              type: 'NAVIGATE',
              path,
              itemType: notificationData.type || notificationData.notificationType,
            });
            client.postMessage({ type: 'NOTIFICATIONS_REFRESH' });
            return client.focus();
          }
        }
        
        // Otherwise open new window with the navigation path
        if (self.clients.openWindow) {
          const path = resolveNotificationUrl(navigationValue, {
            origin: self.location.origin,
            type: notificationData.type || notificationData.notificationType,
          });
          return self.clients.openWindow(path);
        }
      })
    );
  }
});

// Handle service worker updates
self.addEventListener('message', (event: MessageEvent) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Activate event
self.addEventListener('activate', (event: ExtendableEvent) => {
  event.waitUntil(Promise.resolve(clientsClaim()));
});

// Install event
self.addEventListener('install', (event: ExtendableEvent) => {
  self.skipWaiting();
});