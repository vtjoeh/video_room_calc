/* js/version.js is the single source of truth for APP_VERSION (also read by
 * the editor runtime on the page side). The service-worker update check byte-compares
 * the main script AND every importScripts() file against the previously
 * installed worker, so a bump to APP_VERSION alone is enough for the browser
 * to detect this as a new service worker, install it, and re-populate the
 * cache under the new CACHE_NAME below -- no separate step required. */
declare const APP_VERSION: string;
declare const BUILD_VERSION: string;

importScripts('./js/version.js');
const worker = self as WorkerGlobalScope as ServiceWorkerGlobalScope;

/* typeof guard: survives a mid-rollout state where the browser fetched a new
 * sw.js against a still-cached old version.js that lacks BUILD_VERSION. */
const CACHE_VERSION = APP_VERSION +
    ((typeof BUILD_VERSION !== 'undefined' && BUILD_VERSION) ? `-${BUILD_VERSION}` : '');
const CACHE_NAME = `vrc-pwa-${CACHE_VERSION}`;

const LEGACY_LAZY_ASSETS = [
  './js/dxfWriter.js',
  './js/dxfBlockLibrary.js',
  './js/pathEditor/pathEditor.js',
  './js/windowEditor/windowEditor.js'
];

const PRECACHE_ASSETS = [
  './',
  './RoomCalculator.html',
  './style.css',
  './assets/momentum-tokens.css',
  './manifest.json',
  './js/version.js',
  './build/js/theme.js',
  './js/purify.min.js',
  './js/konva.min.js',
  './build/js/constants.js',
  './build/js/app/diagnostics.js',
  './build/js/input/canvasPointer.js',
  './build/js/input/equipmentDrag.js',
  './build/js/input/keyboard.js',
  './build/js/input/shapeTools.js',
  './build/js/input/snapping.js',
  './build/js/input/wallBuilder.js',
  './build/js/io/dxfExport.js',
  './build/js/io/floorPlanFiles.js',
  './build/js/io/imageExport.js',
  './build/js/io/inventory.js',
  './build/js/io/roomFile.js',
  './build/js/io/shareableLink.js',
  './build/js/io/workspaceDesignerBridge.js',
  './build/js/io/workspaceDesignerRoomExport.js',
  './build/js/io/xconfig.js',
  './build/js/items/itemKinds.js',
  './build/js/items/itemNodeData.js',
  './build/js/render/coverage.js',
  './build/js/render/deviceNodes.js',
  './build/js/render/floorPlans.js',
  './build/js/render/itemGeometry.js',
  './build/js/render/itemImages.js',
  './build/js/render/proceduralShapes.js',
  './build/js/render/itemStack.js',
  './build/js/render/roomCanvas.js',
  './build/js/state/bundles.js',
  './build/js/state/canvasSync.js',
  './build/js/state/clipboard.js',
  './build/js/state/itemCommands.js',
  './build/js/state/roomHistory.js',
  './build/js/state/roomParts.js',
  './build/js/ui/customItems.js',
  './build/js/ui/dialogs.js',
  './build/js/ui/equipment.js',
  './build/js/ui/itemDetails.js',
  './build/js/ui/layerPanel.js',
  './build/js/ui/quickSetup.js',
  './build/js/ui/reachDialogs.js',
  './build/js/ui/roomSettings.js',
  './build/js/ui/shell.js',
  './build/js/ui/splitView.js',
  './build/js/ui/storage.js',
  './build/js/ui/templates.js',
  './build/js/util/browser.js',
  './build/js/util/geometry.js',
  './build/js/util/values.js',
  './build/js/app/runtime.js',
  './build/main.js',
  './build/js/templates.js',
  './build/js/idbStorage.js',
  './build/js/state/undoApply.js',
  './build/js/colorPicker.js',
  './js/qrcode.js',
  './build/js/pocLoginCloud.js',
  './build/js/migrations/ceilingKitMounts.js',
  './build/js/migrations/legacyItemsShape.js',
  './build/js/dxfWriter.js',
  './build/js/dxfBlockLibrary.js',
  './build/js/ui/dropdownOverride.js',
  './build/js/pathEditor/pathEditor.js',
  './js/pathEditor/pathEditor.css',
  './build/js/windowEditor/windowEditor.js',
  './js/windowEditor/windowEditor.css',
  './build/js/util/units.js',
  './build/js/items/catalog.js',
  './build/js/items/renderOrderGroups.js',
  // ITEM OBJECT SCRIPTS START
  './build/js/items/objects/accessibility.js',
  './build/js/items/objects/annotations.js',
  './build/js/items/objects/cabinets.js',
  './build/js/items/objects/cables.js',
  './build/js/items/objects/cameras.js',
  './build/js/items/objects/ceilingFixtures.js',
  './build/js/items/objects/chairs.js',
  './build/js/items/objects/codecs.js',
  './build/js/items/objects/columns.js',
  './build/js/items/objects/desktopEquipment.js',
  './build/js/items/objects/displays.js',
  './build/js/items/objects/doors.js',
  './build/js/items/objects/floorSurfaces.js',
  './build/js/items/objects/headsets.js',
  './build/js/items/objects/microphones.js',
  './build/js/items/objects/navigators.js',
  './build/js/items/objects/people.js',
  './build/js/items/objects/phones.js',
  './build/js/items/objects/plants.js',
  './build/js/items/objects/projectors.js',
  './build/js/items/objects/roomParts.js',
  './build/js/items/objects/shapes.js',
  './build/js/items/objects/sofas.js',
  './build/js/items/objects/speakers.js',
  './build/js/items/objects/switches.js',
  './build/js/items/objects/tables.js',
  './build/js/items/objects/unknownObjects.js',
  './build/js/items/objects/videoDevices.js',
  './build/js/items/objects/walls.js',
  // ITEM OBJECT SCRIPTS END
  './build/js/items/equipmentMenu.js',
  './build/js/items/itemTypeChoices.js',
  './build/js/items/workspaceKey.js',
  './build/js/items/certifiedDisplays.js',
  './build/js/items/menuItemsAndMessages.js',
  './build/js/io/workspaceDesignerImport.js',
  './build/js/io/shareableUrlValues.js',
  './build/js/io/shareableUrl.js',
  './build/js/io/shareableUrlState.js',
  './build/js/io/workspaceDesignerRoomMetadata.js',
  './build/js/io/workspaceDesignerExport.js',
  './build/js/state/customItemLibrary.js',
  './build/js/state/roomItems.js',
  './build/js/state/layers.js',
  './build/js/state/customWindowWalls.js',
  './build/js/io/workspaceDesignerExportChildren.js',
  './build/js/render/customItemThumbnail.js',
  './build/js/render/customItemMenu.js',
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

worker.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS.map(url => new Request(url, { cache: 'reload' })));
    })
  );
  worker.skipWaiting();
});

worker.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const oldCaches = (await caches.keys()).filter(name => name.startsWith('vrc-pwa-') && name !== CACHE_NAME);
    if (oldCaches.length > 0) {
      // An open tab can still request these URLs after the new worker takes over.
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(LEGACY_LAZY_ASSETS.map(async url => {
        const response = await caches.match(url);
        if (response) await cache.put(url, response);
      }));
      await Promise.all(oldCaches.map(name => caches.delete(name)));
    }
    await worker.clients.claim();
  })());
});

worker.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.origin !== worker.location.origin) {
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
