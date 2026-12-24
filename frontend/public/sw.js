// Service worker: guarda os arquivos do site no aparelho para que ele abra sem internet.
// Os dados (respostas da API) NÃO passam por aqui: quem os guarda é services/offline.ts,
// que os separa por usuário e apaga tudo ao sair.
const CACHE = 'agrosense-site-v1';
// A API responde com "Vary: Origin"; sem ignorar isso, a cópia guardada nunca seria encontrada.
const BUSCA = { ignoreVary: true };

self.addEventListener('install', (evento) => {
  // Guarda a página e os arquivos que ela cita (nomes com hash gerados pelo Vite).
  evento.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const pagina = await fetch('/', { cache: 'no-store' });
      const html = await pagina.clone().text();
      await cache.put('/', pagina);
      const arquivos = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => m[1]);
      await cache.addAll([...new Set(arquivos)]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      for (const nome of await caches.keys()) if (nome !== CACHE) await caches.delete(nome);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api')) return;

  // Página: tenta a rede (versão mais nova) e usa a cópia guardada se não houver conexão.
  if (request.mode === 'navigate') {
    evento.respondWith(
      fetch(request)
        .then((resposta) => {
          if (resposta.ok) {
            const copia = resposta.clone();
            evento.waitUntil(caches.open(CACHE).then((cache) => cache.put('/', copia)));
          }
          return resposta;
        })
        .catch(() => caches.match('/', BUSCA)),
    );
    return;
  }

  // Arquivos do site: o nome muda a cada versão, então a cópia guardada nunca fica velha.
  evento.respondWith(
    caches.match(request, BUSCA).then(
      (guardada) =>
        guardada ??
        fetch(request).then((resposta) => {
          if (resposta.ok && url.pathname.startsWith('/assets/')) {
            const copia = resposta.clone();
            evento.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copia)));
          }
          return resposta;
        }),
    ),
  );
});
