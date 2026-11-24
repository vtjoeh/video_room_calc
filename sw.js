/* js/version.js is the single source of truth for APP_VERSION (also read by
 * roomcalc.js on the page side). The service-worker update check byte-compares
 * the main script AND every importScripts() file against the previously
 * installed worker, so a bump to APP_VERSION alone is enough for the browser
 * to detect this as a new service worker, install it, and re-populate the
 * cache under the new CACHE_NAME below -- no separate step required. */
importScripts('./js/version.js');

/* typeof guard: survives a mid-rollout state where the browser fetched a new
 * sw.js against a still-cached old version.js that lacks BUILD_VERSION. */
const CACHE_VERSION = APP_VERSION +
    ((typeof BUILD_VERSION !== 'undefined' && BUILD_VERSION) ? `-${BUILD_VERSION}` : '');
const CACHE_NAME = `vrc-pwa-${CACHE_VERSION}`;

const PRECACHE_ASSETS = [
  './',
  './RoomCalculator.html',
  './style.css',
  './assets/momentum-tokens.css',
  './manifest.json',
  './js/version.js',
  './js/theme.js',
  './js/purify.min.js',
  './js/konva.min.js',
  './js/constants.js',
  './js/roomcalc.js',
  './js/templates.js',
  './js/idbStorage.js',
  './js/undoApply.js',
  './js/colorPicker.js',
  './js/qrcode.js',
  './js/pocLoginCloud.js',
  './js/migrations/ceilingKitMounts.js',
  './js/migrations/legacyItemsShape.js',
  './js/dxfWriter.js',
  './js/dxfBlockLibrary.js',
  './js/drpDownOverride.js',
  './js/pathEditor/pathEditor.js',
  './js/pathEditor/pathEditor.css',
  './js/windowEditor/windowEditor.js',
  './js/windowEditor/windowEditor.css',
  './js/util/units.js',
  './js/items/catalog.js',
  './js/items/videoDevices.js',
  './js/items/microphones.js',
  './js/items/furniture.js',
  './js/items/shapes.js',
  './js/items/displays.js',
  './js/items/equipmentMenu.js',
  './js/items/workspaceKey.js',
  './js/items/certifiedDisplays.js',
  './js/items/menuItemsAndMessages.js',
  './js/io/workspaceDesignerImport.js',
  './js/io/shareableUrlValues.js',
  './js/io/shareableUrl.js',
  './js/io/shareableUrlState.js',
  './js/io/workspaceDesignerRoomMetadata.js',
  './js/io/workspaceDesignerExport.js',
  './js/state/customItemLibrary.js',
  './js/state/roomItems.js',
  './js/state/layers.js',
  './js/state/customWindowWalls.js',
  './js/io/workspaceDesignerExportChildren.js',
  './js/render/customItemThumbnail.js',
  './js/render/customItemMenu.js',
  './assets/momentum-icons.css',
  './assets/Inter-VariableFont.ttf',
  './assets/MomentumFontIcon.woff2',
  './assets/images/wd.svg',
  './assets/favicon.ico',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './js/items/images/Video_Camera-front.png',
  './js/items/images/Video_Camera-top.png',
  './js/items/images/boardPro55-front.png',
  './js/items/images/boardPro55-top.png',
  './js/items/images/boardPro75-front.png',
  './js/items/images/boardPro75-top.png',
  './js/items/images/box-front.png',
  './js/items/images/brdPro55G2-front.png',
  './js/items/images/brdPro55G2-top.png',
  './js/items/images/brdPro55G2FS-front.png',
  './js/items/images/brdPro55G2FS-top.png',
  './js/items/images/brdPro75G2-front.png',
  './js/items/images/brdPro75G2-top.png',
  './js/items/images/brdPro75G2FS-front.png',
  './js/items/images/brdPro75G2FS-top.png',
  './js/items/images/brdPro75G2Wheel-top.png',
  './js/items/images/cameraP60-front.png',
  './js/items/images/cameraP60-top.png',
  './js/items/images/ceilingFan-menu.png',
  './js/items/images/ceilingFan-top.png',
  './js/items/images/ceilingGrid-menu.png',
  './js/items/images/ceilingMic-front.png',
  './js/items/images/ceilingMic-top.png',
  './js/items/images/ceilingMicPro-front.png',
  './js/items/images/ceilingMicPro-top.png',
  './js/items/images/ceilingSpeaker-menu.png',
  './js/items/images/ceilingSpeaker-top.png',
  './js/items/images/chair-front.png',
  './js/items/images/chair-top.png',
  './js/items/images/chairBlack-front.png',
  './js/items/images/chairBlack-top.png',
  './js/items/images/chairGrey-front.png',
  './js/items/images/chairGrey-top.png',
  './js/items/images/chairHigh-top.png',
  './js/items/images/chairSit-menu.png',
  './js/items/images/chairStoolRow-top.png',
  './js/items/images/chairSwivel-top.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName.startsWith('vrc-pwa-') && cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  if (url.pathname === '/heartbeat') {
    event.respondWith(fetch(event.request));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== 'basic') {
          return response;
        }

        const responseToCache = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });

        return response;
      });
    })
  );
});
