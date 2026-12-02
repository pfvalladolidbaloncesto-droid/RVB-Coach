const CACHE_NAME = "coach-rvb-v37-selector-entrenamiento";
const ASSETS = [
  "./",
  "./index.html",
  "./menu_principal.html",
  "./style.css",
  "./app.js",
  "./sesion_guard.js",
  "./sesion.html",
  "./sesion.js?v=6",
  "./finalizar_lesion.html",
  "./finalizar_lesion.js",
  "./registrar_lesion.html",
  "./registrar_lesion.js",
  "./bodymap_lesiones.png",
  "./menu_principal.js",
  "./informes_api.js",
  "./carga.html",
  "./carga.js",
  "./carga_jugador.html",
  "./carga_jugador.js",
  "./volumen_lesionados.html",
  "./volumen_lesionados.js",
  "./sesiones_consulta.html",
  "./sesiones_consulta.js",
  "./manifest.json",
  "./cbc.png"
];

// Instalación: Fuerza el guardado de los nuevos assets
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

// Activación: Purga CUALQUIER versión antigua de caché al instante
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("Eliminando caché antigua:", key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Intercepción de peticiones
self.addEventListener("fetch", (event) => {
  // 1. Ignorar llamadas a la API de Google Apps Script (Siempre por red)
  // Nunca interceptar servicios de terceros (Apps Script, Google Forms).
  if (new URL(event.request.url).origin !== self.location.origin) return;

  // 2. Estrategia Network-First para HTML y JS (Prioriza cambios nuevos)
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Guardar copia fresca en caché si la respuesta es válida
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Si no hay conexión a internet, sirve desde la caché
        return caches.match(event.request);
      })
  );
});
