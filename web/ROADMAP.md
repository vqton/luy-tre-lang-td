# MASTER ROADMAP v2: LŨY TRE LÀNG VS. GIẶC NGOẠI XÂM
**Stack thực tế: Three.js ^0.170 + Vite ^6 + JavaScript (chạy trình duyệt, máy yếu). Thư mục dự án: `d:\games\web\`**

> Cách dùng: mở chat mới và nói: "Đọc ROADMAP.md, tôi đang ở Bước X, làm tiếp." Chỉ dán file liên quan, không dán cả dự án. Chỉ chuyển bước khi đã xác nhận DONE theo tiêu chí "Xong khi".

## 1. Trạng thái các bước (theo audit code thật)

| Bước | Nội dung | Trạng thái |
|---|---|---|
| 1 | Setup Vite + Three.js | DONE |
| 2 | Bàn cờ 5x9 & đặt quân | DONE |
| 3 | Kinh tế Lúa (+25/5s, -50/quân) | DONE |
| 4 | Sinh kẻ địch | DONE |
| 5 | Chiến đấu & bắn đạn | DONE |
| 6 | Thắng / Thua | DONE |
| **6.5** | **Refactor & tối ưu (MỚI, làm ngay)** | **TODO** |
| 7 | 3 loại quân (Lúa, Cung thủ, Lũy tre) | DONE |
| 8 | 3 đợt + Tướng giáp sắt | DONE |
| 9 | Đồ hoạ Đông Hồ | PARTIAL (đang dùng texture Canvas2D; 3 ảnh .jpg chưa nối, 3 ảnh lỗi quota 429) |
| 10 | Âm thanh & hiệu ứng | DONE (Web Audio, rung màn hình, HP bar) |
| 11 | Quân Sư AI | TODO |
| 12 | Menu, lưu tiến độ, phát hành | TODO |
| 13 | Nội dung mở rộng (màn mới, quân mới) | TODO (tuỳ chọn) |

Đã bỏ khỏi roadmap v1: toàn bộ Rust/Godot (thư mục `godot/`, `rust/` là mã cũ, xem Bước 6.5-G).

## 2. Kiến trúc hiện tại (để chat mới không cần đọc hết code)

**File thật:**
- `web/package.json`: scripts `dev`, `build`, `preview`; deps `three`, `vite`.
- `web/index.html`: HUD (`#rice-hud`, `#unit-bar`, `#wave-hud`, `#status-overlay`) + CSS nội tuyến.
- `web/src/main.js`: **toàn bộ game trong 1 file (~377 dòng)**: scene, texture Canvas2D, Web Audio, input, wave, chiến đấu.
- Chưa có: `tsconfig.json`, `vite.config.js`, `ROADMAP.md` trong repo (cần lưu file này).

**Vòng lặp:** `requestAnimationFrame(animate)`, `delta` bị chặn tối đa 0.1s. Mỗi frame: rung màn hình, cộng Lúa thụ động, sinh địch theo đợt, di chuyển/cận chiến địch, hành động quân (bắn/sinh Lúa), va chạm đạn, rồi `renderer.render`.

**Trạng thái (biến cấp module):** `grid[5][9]`, `defenders[]`, `enemies[]`, `bullets[]`, `rice`, `waveIndex`, `gameState`. Hằng số inline: `ROWS`, `COLS`, `UNITS`, `WAVES`, `ENEMY_SPEED`, `FIRE_INTERVAL`, `BULLET_SPEED`.

**Render:** `THREE.WebGLRenderer` + camera trực giao. Quân/địch = `Sprite`, ô = `BoxGeometry` (45 mesh), đạn = `SphereGeometry`, đất + thanh máu = `PlaneGeometry`. Input: `pointerdown` + raycast vào `tileMeshes`.

**Vấn đề đã biết (từ audit):** không pool/instancing; không `dispose()` material khi chết (rò GPU); listener `pointerdown`/`resize` không gỡ; `antialias: true`, pixelRatio tối đa 2; ~55-90 draw call khi đánh nhau (vượt mục tiêu 50); restart bằng `location.reload()`; thanh máu `lookAt` chỉ 1 lần.

## 3. Ngân sách hiệu năng (bắt buộc)
- `antialias: false`, `setPixelRatio(Math.min(devicePixelRatio, 1))`, không shadow, không post-processing.
- Mục tiêu: 60 FPS ở 1280x720, **≤ 50 draw call**, ~200 đối tượng cùng lúc. Phím `F3` hiện FPS + `renderer.info`.
- Texture ≤ 1024px, dùng atlas; tạm dừng game khi tab ẩn.

---

## BƯỚC 6.5: REFACTOR & TỐI ƯU (làm trước khi thêm tính năng)
Mỗi mục = 1 yêu cầu = 1 commit. Trước khi bắt đầu: `git commit` trạng thái hiện tại và `git tag v0.1-working`.

- **A. Tách module.** Chia `main.js` thành `src/core/{renderer,loop,input}.js`, `src/game/{board,economy,enemies,units,projectiles,waves}.js`, `src/audio.js`, `src/textures.js`, `src/ui/hud.js`. Hành vi y hệt cũ.
  *Xong khi:* mỗi file < 200 dòng, game chơi đúng như trước, không lỗi console.
- **B. Đưa số liệu ra JSON.** `src/data/units.json`, `enemies.json`, `waves.json`, `config.json` (ROWS, COLS, tốc độ, v.v.).
  *Xong khi:* đổi máu/giá/số địch trong JSON là thấy hiệu lực, không sửa code.
- **C. Sửa rò rỉ bộ nhớ.** Dùng chung material/texture cho cùng loại; `dispose()` mọi thứ riêng khi đối tượng chết; gỡ listener khi huỷ.
  *Xong khi:* chơi 10 ván liên tiếp, `renderer.info.memory` (geometries/textures) không tăng.
- **D. Object pool cho địch, đạn, thanh máu.** Tái sử dụng thay vì `new` + `scene.remove`.
  *Xong khi:* không tạo object mới trong `animate()` ở trạng thái ổn định; không giật ở đợt cuối.
- **E. Giảm draw call.** 45 ô gộp thành 1 `InstancedMesh`; thanh máu dùng 1 `InstancedMesh` (hoặc vẽ bằng sprite chung); đạn dùng `InstancedMesh`.
  *Xong khi:* F3 báo ≤ 50 draw call ở đợt cuối; `antialias: false`, pixelRatio ≤ 1.
- **F. Restart trong bộ nhớ.** Hàm `resetGame()` dọn sạch trạng thái, thay cho `location.reload()`. Sửa luôn thanh máu luôn quay về camera (dùng `Sprite` thay `lookAt`).
  *Xong khi:* bấm Chơi lại nhiều lần vẫn ổn, không nhân đôi listener hay object.
- **G. Dọn dẹp dự án.** Di chuyển `godot/`, `rust/` sang thư mục `_archive/` hoặc xoá sau khi đã commit; thêm `vite.config.js`; lưu `ROADMAP.md` vào repo; (tuỳ chọn) thêm TypeScript: đổi `.js` thành `.ts` từng file, thêm `tsconfig.json`.
  *Xong khi:* `npm run build` thành công, repo gọn, có `ROADMAP.md`.

> Hết 6.5: `git tag v0.2-refactor`. Mở chat mới cho Bước 9.

---

## GIAI ĐOẠN 3: ĐỒ HOẠ, ÂM THANH & AI (phần còn lại)

- **Bước 9: Hoàn thiện đồ hoạ Đông Hồ** (PARTIAL)
  Nối 3 ảnh `.jpg` đã tạo vào `web/public/assets/` và nạp bằng `TextureLoader`; tạo lại 3 ảnh còn thiếu (`archer`, `boss`, `field_bg`) khi hết quota (hoặc tự vẽ); nền trong suốt (PNG), ≤ 256px/sprite, gộp atlas. Giữ texture Canvas2D làm phương án dự phòng nếu ảnh không tải được.
  *Xong khi:* cả 6 hình dùng ảnh thật, không còn khối màu, draw call không tăng.
- **Bước 10: Âm thanh & hiệu ứng** — DONE. Việc nhỏ còn lại: nút tắt/bật tiếng, chỉnh âm lượng (làm cùng Bước 12).
- **Bước 11: Quân Sư AI (tuỳ chọn)** — TODO
  Chia nhỏ: **11a** hàm `getBoardSnapshot()` trả JSON ngắn (Lúa, đợt, hàng nào có địch, quân từng hàng); **11b** gọi API (Gemini Flash; không chạy model local vì máy yếu) kèm giới hạn 1 lần/20 giây, timeout và xử lý lỗi; **11c** khung gợi ý tiếng Việt ở góc màn hình, chỉ hiện khi người chơi gặp nguy hiểm (địch gần rìa trái, hết Lúa). Khoá API để trong biến môi trường/proxy, không để lộ trong code client.
  *Xong khi:* gợi ý hiện đúng lúc, game không giật, rớt mạng thì game vẫn chạy bình thường.

## GIAI ĐOẠN 4: ĐÓNG GÓI

- **Bước 12: Menu, lưu tiến độ, phát hành** — TODO
  Màn hình bắt đầu, tạm dừng (phím `P`/`Esc`), tắt/bật tiếng, lưu màn đã qua bằng `localStorage`, `npm run build`, đưa lên GitHub Pages hoặc itch.io.
  *Xong khi:* người lạ mở link là chơi được từ đầu đến cuối trên trình duyệt.
- **Bước 13: Nội dung mở rộng (tuỳ chọn)** — TODO
  Thêm loại địch/quân mới qua JSON, màn 2-3 với `waves.json` riêng, chọn độ khó, bảng điểm.

---

## Quy tắc làm việc chống tràn context
1. **Mỗi chat chỉ 1 bước hoặc 1 nhóm nhỏ.** Xong thì commit + tag git, mở chat mới.
2. **Mở đầu chat mới** dán: "Đọc ROADMAP.md. Tôi đang ở Bước X. Đây là file liên quan: [file]". Dựa vào mục Kiến trúc, không dán cả dự án.
3. **Mỗi việc = 1 yêu cầu = 1 commit.** Không nhảy bước; xác nhận DONE theo tiêu chí "Xong khi".
4. **Giữ file nhỏ** (< 200-300 dòng) để chỉ cần dán đúng file đang sửa (đạt được sau 6.5-A).
5. **Cuối mỗi chat** nhờ AI viết 5 dòng trạng thái và cập nhật mục dưới; nếu kiến trúc đổi, cập nhật mục 2.

## Trạng thái hiện tại
- Stack thật: Three.js + Vite + JS tại `d:\games\web\`. Bước 1-8 và 10 DONE; Bước 9 PARTIAL.
- Việc kế tiếp: **Bước 6.5-A** (tách `main.js`), rồi lần lượt B → G.
- Sau 6.5: hoàn thiện Bước 9, rồi Bước 11, 12.
- Chưa có: TypeScript, `vite.config.js`, pool/instancing, `ROADMAP.md` trong repo.
- Rủi ro lớn nhất: `main.js` nguyên khối và rò GPU memory (xem 6.5-A, C).