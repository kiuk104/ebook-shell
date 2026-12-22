/* Fokus Viewer 서비스 워커 — 셸 파일을 폰에 저장해 두고 바로 띄운다.
   저장본을 먼저 주고 새 버전은 뒤에서 받아 둔다(다음에 열 때 적용).
   책 데이터는 여기가 아니라 index.html의 IndexedDB(fvBooks)에 있다. */
const CN = "fv-shell-1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys())
    if (k.indexOf("fv-shell-") === 0 && k !== CN) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;  // GAS·외부 글꼴은 그대로
  const base = new URL("./", location.href);
  if (u.href.indexOf(base.href) !== 0) return;
  // 주소에 ?gas=&key= 가 붙을 수 있어 쿼리를 뗀 이름으로 저장한다(키를 캐시에 남기지 않음)
  const key = r.mode === "navigate" ? base.href : u.origin + u.pathname;
  const font = /\.woff2?$/.test(u.pathname);        // 글꼴은 바뀌지 않으니 재확인 안 함
  e.respondWith((async () => {
    const c = await caches.open(CN), hit = await c.match(key);
    if (hit && font) return hit;
    const net = fetch(key, {cache: "no-cache"}).then(async x => {
      if (x.ok) await c.put(key, x.clone());
      return x;
    });
    if (!hit) return net;
    e.waitUntil(net.catch(() => {}));
    return hit;
  })());
});
