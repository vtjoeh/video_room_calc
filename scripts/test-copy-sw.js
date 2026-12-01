/* Service worker for a test copy of the app served from a subfolder of the live site. Deploy this file as
   that folder's sw.js. It caches nothing, so the test copy always loads fresh files.

   Without it, the real sw.js cannot install in a subfolder (its precache list asks for the bare folder
   address), so the live site's service worker handles the test copy's pages and keeps the first version
   of each file it sees. This one installs, takes over just its own folder, and has no fetch handler. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
