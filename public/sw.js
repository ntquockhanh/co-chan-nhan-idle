// Service worker tối giản: cache app shell để mở game khi offline.
const CACHE = "ccn-v4";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./index.html", "./manifest.webmanifest", "./icon.svg"])));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return; // hình Saga of Gu… để trình duyệt tự tải
  if (new URL(e.request.url).searchParams.has("code")) return; // vừa đăng nhập Google / Discord về: không cất mã đăng nhập vào cache
  // assets/ có mã băm trong tên, nội dung không bao giờ đổi: có sẵn thì dùng luôn, khỏi hỏi lại máy chủ mỗi lần chuyển cảnh.
  // Nhạc, phim xin từng đoạn (range) thì để trình duyệt tự lo
  const asset = new URL(e.request.url).pathname.includes("/assets/");
  if (asset && e.request.headers.has("range")) return;
  const net = () => fetch(e.request).then((res) => {
    // thiếu file thì máy chủ trả trang index.html: đừng cất nhầm dưới tên ảnh
    if (res.ok && !(asset && (res.headers.get("content-type") ?? "").includes("text/html"))) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
    }
    return res;
  });
  e.respondWith(asset ? caches.match(e.request).then((r) => r || net())
    : net().catch(() => caches.match(e.request).then((r) => r || caches.match("./index.html"))));
});
