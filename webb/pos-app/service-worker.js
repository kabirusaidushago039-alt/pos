/**
 * SERVICE-WORKER.JS - Service Worker for Offline Support
 * Handles caching strategy and offline functionality
 */

const CACHE_VERSION = 'pos-app-v5';
const CACHE_ASSETS = [
    '/',
    '/index.html',
    '/login.html',
    '/offline.html',
    '/manifest.json',
    '/css/theme.css',
    '/css/styles.css',
    '/js/db.js',
    '/js/auth.js',
    '/js/ui.js',
    '/js/products.js',
    '/js/sales.js',
    '/js/expenses.js',
    '/js/reports.js',
    '/js/settings.js',
    '/js/app.js',
    '/components/modal.js',
    '/components/sidebar.js',
    '/components/receipt.js',
    '/assets/icon-192.png',
    '/assets/icon-512.png'
];

/**
 * Install event - cache assets
 */
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_VERSION).then((cache) => {
            console.log('Service Worker: Caching app shell');
            return cache.addAll(CACHE_ASSETS);
        })
    );
    self.skipWaiting();
});

/**
 * Activate event - clean up old caches
 */
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((cacheName) => cacheName !== CACHE_VERSION)
                    .map((cacheName) => {
                        console.log('Service Worker: Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    })
            );
        })
    );
    self.clients.claim();
});

/**
 * Fetch event - serve from network first for HTML, cache-first for static assets
 */
self.addEventListener('fetch', (event) => {
    const { request } = event;

    // Skip non-GET requests
    if (request.method !== 'GET') {
        return;
    }

    // Skip cross-origin requests (like CDN scripts) - try network, then cache
    if (!request.url.startsWith(self.location.origin)) {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.status === 200) {
                        const responseClone = response.clone();
                        caches.open(CACHE_VERSION).then((cache) => {
                            cache.put(request, responseClone);
                        });
                    }
                    return response;
                })
                .catch(() => caches.match(request))
        );
        return;
    }

    // For navigation requests (HTML files) - NETWORK FIRST
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    if (response.status === 200) {
                        const responseClone = response.clone();
                        caches.open(CACHE_VERSION).then((cache) => {
                            cache.put(request, responseClone);
                        });
                    }
                    return response;
                })
                .catch(() => {
                    return caches.match(request)
                        .then((response) => response || caches.match('/offline.html'));
                })
        );
        return;
    }

    // Cache first strategy for static assets (JS, CSS, images, fonts)
    if (isStaticAsset(request.url)) {
        event.respondWith(
            caches.match(request)
                .then((response) => {
                    if (response) {
                        // Return cached version immediately, but update in background
                        fetch(request).then((networkResponse) => {
                            if (networkResponse.status === 200) {
                                caches.open(CACHE_VERSION).then((cache) => {
                                    cache.put(request, networkResponse);
                                });
                            }
                        }).catch(() => {});
                        return response;
                    }
                    return fetch(request)
                        .then((response) => {
                            if (response.status === 200) {
                                const responseClone = response.clone();
                                caches.open(CACHE_VERSION).then((cache) => {
                                    cache.put(request, responseClone);
                                });
                            }
                            return response;
                        })
                        .catch(() => null);
                })
        );
        return;
    }

    // Network first strategy for other requests
    event.respondWith(
        fetch(request)
            .then((response) => {
                if (response.status === 200) {
                    const responseClone = response.clone();
                    caches.open(CACHE_VERSION).then((cache) => {
                        cache.put(request, responseClone);
                    });
                }
                return response;
            })
            .catch(() => {
                return caches.match(request);
            })
    );
});

/**
 * Check if request is for static asset
 */
function isStaticAsset(url) {
    return /\.(js|css|png|jpg|jpeg|gif|svg|ico|woff2?|ttf|eot)(\?.*)?$/.test(url);
}

/**
 * Background sync for pending sales
 */
self.addEventListener('sync', (event) => {
    if (event.tag === 'sync-sales') {
        event.waitUntil(syncPendingSales());
    }
});

/**
 * Sync pending sales (stub)
 */
async function syncPendingSales() {
    console.log('Service Worker: Syncing pending sales');
}

/**
 * Push notification event
 */
self.addEventListener('push', (event) => {
    const options = {
        body: event.data ? event.data.text() : 'New notification',
        icon: '/assets/icon-192.png',
        badge: '/assets/icon-192.png',
        tag: 'pos-app-notification'
    };

    event.waitUntil(
        self.registration.showNotification('POS App', options)
    );
});

/**
 * Notification click event
 */
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    event.waitUntil(
        clients.matchAll({ type: 'window' }).then((clientList) => {
            for (let i = 0; i < clientList.length; i++) {
                const client = clientList[i];
                if (client.url === '/' && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow('/');
            }
        })
    );
});

console.log('Service Worker loaded');
