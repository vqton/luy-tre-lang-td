# SLICES: CHIA NHỎ CÁC CẤP ĐỂ CÀI ĐẶT (Three.js, tối ưu máy yếu)

> Dùng cùng ROADMAP.md. Mỗi slice = 1 chat ngắn = 1 commit, làm được trong 0,5-2 ngày. Cú pháp: **Mục tiêu / Three.js dùng / Xong khi**.
> Điều kiện tiên quyết (Cấp 0): xong Bước 6.5 (A-G) và Bước 9 trong ROADMAP.md. Nếu chưa xong, các slice dưới sẽ phình `main.js` và rò bộ nhớ.

## Bản đồ sức mạnh Three.js (dùng đúng chỗ, không dùng thừa)

| Kỹ thuật | Dùng cho | Slice |
|---|---|---|
| `InstancedMesh` + `InstancedBufferAttribute` | Ô, quân, địch, đạn, thanh máu (1 draw call mỗi loại) | 1.2, 2.1 |
| `ShaderMaterial` / `onBeforeCompile` | Hoạt ảnh atlas, nháy trắng, gió lay cỏ, viền chọn | 2.1, 2.8, 2.9 |
| `Points` + shader | Hạt bụi, tia lửa, khói | 1.8 |
| `CanvasTexture` / atlas số | Chữ nổi, nhãn | 1.4 |
| `DataTexture` | Sương mù chiến tranh, bản đồ nhiệt, lửa lan | 3.7, 4.7 |
| `WebGLRenderTarget` + camera phụ | Minimap, hiệu ứng nhẹ | 4.8 |
| `EffectComposer` (nửa độ phân giải) | Bloom, chỉ bật ở mức chất lượng cao | 3.9 |
| `BatchedMesh` (`setColorAt`, `setVisibleAt`) | Nhiều hình khác nhau trong 1 draw call (công trình). Lưu ý: nếu trình duyệt không có `WEBGL_multi_draw` thì dùng đường dự phòng chậm hơn, nên phải thử trên máy yếu; bounding sphere không tự tính, phải gọi `computeBoundingSphere()` | 3.2 |
| Web Worker (`WorkerPool` trong addons/utils) + `OffscreenCanvas` | Tìm đường, mô phỏng đám đông | 4.2, 4.4 |
| `GPUComputationRenderer` (addons) | Tính toán GPGPU trên WebGL (lửa lan, sương mù) | 3.7, 4.6 |
| `Layers` + `setViewport`/`setScissor` | Minimap/khung phụ không cần render target | 4.7 |
| `KTX2Loader` | Nén texture, giảm VRAM trên máy yếu | 2.11 |
| `Timer` (Core) | Thay `Clock` cho vòng lặp, kiểm tra hỗ trợ tab ẩn | 1.5 |
| `WebGPURenderer` + TSL (`spritesheetUV`, `instancedArray`, `compute`) | **Chưa dùng.** Ứng viên cho Cấp 4 nếu máy mục tiêu hỗ trợ WebGPU; máy yếu giữ `WebGLRenderer` | 2.1, 4.4 |
| Resolution scale động | Giữ 60 FPS trên máy yếu | 1.1 |

---

## CẤP 1: CẢM GIÁC & GIAO DIỆN (≈ 1 tuần)

- **1.0 Nâng cấp phiên bản Three.js.** Mục tiêu: `package.json` đang dùng `three ^0.170`, trong khi tài liệu hiện tại và diễn đàn nhắc tới r186; nâng lên bản mới nhất ổn định để dùng đúng API trong tài liệu (Timer, cải tiến BatchedMesh). Làm riêng, 1 commit, đọc bản ghi thay đổi (migration guide) trước. Xong khi: game chạy y như cũ trên bản mới, `npm run build` thành công, FPS không giảm.
- **1.1 Quản lý chất lượng & debug.** Mục tiêu: 3 mức Thấp/Vừa/Cao; tự giảm `pixelRatio`/độ phân giải khi FPS < 50 trong 3 giây, tăng lại khi dư. F3 hiện FPS, draw call, số instance. Three.js: `setPixelRatio` động, `renderer.info`. Xong khi: máy yếu tự về mức Thấp và giữ ≥ 50 FPS.
- **1.2 Ô lưới bằng InstancedMesh + xem trước đặt quân.** Mục tiêu: ô trỏ chuột sáng lên, bóng mờ của quân (50% alpha), đỏ nếu thiếu Lúa hoặc ô đã có quân. Three.js: `setColorAt` cho từng ô, tính ô từ toạ độ chuột (toán lưới, không raycast từng mesh). Xong khi: 45 ô chỉ 1 draw call; preview đúng 100% trường hợp.
- **1.3 Thẻ quân hoàn chỉnh.** Mục tiêu: hiện giá, vòng hồi chiêu (CSS `conic-gradient`), trạng thái mờ khi thiếu Lúa, phím 1-3, chuột phải huỷ chọn. Xong khi: chọn quân không cần nhìn chuột; hồi chiêu chạy đúng.
- **1.4 Chữ nổi (+25 Lúa, sát thương).** Mục tiêu: số bay lên rồi mờ. Three.js: atlas chữ số 0-9 làm 1 `CanvasTexture`, mỗi số là 1 instance trong `InstancedMesh`, pool 64 số. Xong khi: 30 số cùng lúc vẫn 1 draw call.
- **1.5 Tạm dừng & tốc độ x2.** Mục tiêu: `Esc`/`P` dừng, nút x1/x2, tự dừng khi tab ẩn. Three.js: `timeScale` trong vòng lặp; dùng `Timer` (có trong tài liệu Core) thay `Clock`, và kiểm tra trong tài liệu xem `Clock` còn được khuyến nghị không. Xong khi: x2 không làm lệch cộng Lúa và đợt địch, quay lại tab không bị "nhảy" thời gian.
- **1.6 Cuốc (bán quân).** Mục tiêu: chọn cuốc, click quân để bỏ, hoàn 50% Lúa, hiệu ứng nhỏ. Xong khi: không rò object sau khi bán; ô trống đặt lại được.
- **1.7 Biểu ngữ đợt & hướng dẫn màn 1.** Mục tiêu: banner "Đợt 2/3", "Đợt cuối!"; 4 bước hướng dẫn có mũi tên chỉ (đặt Lúa, đặt cung thủ, thu Lúa, đặt lũy tre). Xong khi: người chơi mới qua màn 1 không cần giải thích.
- **1.8 Hệ hạt v1.** Mục tiêu: bụi khi đặt quân, tia lửa khi trúng đòn, khói khi địch chết. Three.js: 1 `Points` với buffer pool 500 hạt, `ShaderMaterial` tự tính vị trí theo thời gian sống (không cập nhật từng hạt trên CPU nhiều). Xong khi: 500 hạt không kéo FPS xuống dưới 55.

## CẤP 2: NỘI DUNG & CÂN BẰNG (≈ 2-3 tuần)

- **2.1 Hệ hoạt ảnh sprite bằng GPU.** Mục tiêu: trạng thái idle/đi/đánh/chết, 4-6 khung. Three.js: atlas + `InstancedBufferAttribute` (frame, flip, tint), shader tính UV (nếu sau này dùng WebGPU/TSL thì có sẵn `spritesheetUV`). Xong khi: 100 địch cùng loại = 1 draw call, mỗi con có khung hình riêng.
- **2.2 Mô hình thực thể & hiệu ứng trạng thái.** Mục tiêu: dữ liệu chung cho quân/địch (máu, tốc độ, buff); trạng thái Chậm, Cháy, Choáng có thời hạn, hiện bằng màu `setColorAt`. Xong khi: 3 hiệu ứng chồng nhau không lỗi, hết hạn tự xoá.
- **2.3 Bốn vai trò địch.** Chạy nhanh (máu ít), Khiên (giảm sát thương phía trước), Cung thủ giặc (bắn từ xa), Phá thành (ưu tiên đánh lũy tre). Cấu hình trong `enemies.json`. Xong khi: mỗi loại có điểm yếu rõ.
- **2.4 Ba quân mới.** Bẫy chông (dùng 1 lần), Hoả công (sát thương vùng 3 ô), Trống đồng (làm chậm cả hàng). Xong khi: mỗi quân khắc ít nhất 1 loại địch.
- **2.5 Loại đạn mới.** Đạn vòng cung (parabol), đạn xuyên, đạn nổ vùng. Three.js: `InstancedMesh` cho mỗi loại đạn, quỹ đạo tính toán đơn giản. Xong khi: 60 đạn trên màn không tụt FPS.
- **2.6 Màn chơi & lưu tiến độ.** Mục tiêu: `levels.json`, màn chọn màn, 3 sao theo máu còn lại, lưu `localStorage` có phiên bản. Xong khi: tắt trình duyệt mở lại vẫn nhớ tiến độ.
- **2.7 Bộ mô phỏng cân bằng.** Mục tiêu: chạy logic game không render (Node) 1000 ván tự động với chiến thuật mẫu, xuất tỷ lệ thắng từng màn. Điều kiện: logic game đã tách khỏi Three.js (Bước 6.5-A). Xong khi: chỉnh JSON rồi chạy lại thấy tỷ lệ thắng thay đổi.
- **2.8 Nền sống động.** Mục tiêu: ruộng lúa lay gió, mây trôi, chim bay. Three.js: vertex shader sóng sin cho lớp cỏ/lúa, 2-3 lớp parallax bằng mặt phẳng. Xong khi: tăng < 3 draw call.
- **2.9 Phản hồi đòn đánh (juice v2).** Mục tiêu: nháy trắng khi trúng (uniform/attribute), dừng khung 50ms khi chặt mạnh, rung camera theo cường độ. Xong khi: đánh trúng có cảm giác "nặng" mà không lag.
- **2.10 Cảm ứng & co giãn màn hình.** Mục tiêu: chạy tốt trên điện thoại; camera trực giao tự khớp tỷ lệ (thêm viền); `pointer events`; nút to ≥ 44px. Xong khi: chơi hết màn 1 trên điện thoại.

- **2.11 Nén texture (tuỳ chọn).** Mục tiêu: chuyển atlas sang KTX2 để giảm VRAM và thời gian tải. Three.js: `KTX2Loader` (cần file transcoder đi kèm). Làm khi tổng texture > ~20MB hoặc máy yếu báo thiếu bộ nhớ. Xong khi: VRAM/thời gian tải giảm, hình không vỡ.

## CẤP 3: CHIỀU SÂU KIỂU STRONGHOLD-LITE (≈ 1-2 tháng)

- **3.1 Hệ lưu trữ meta.** Mục tiêu: 1 JSON duy nhất (tài nguyên, công trình, nâng cấp, tướng, tiến độ), có `version` và hàm nâng cấp dữ liệu cũ. Xong khi: nạp được bản lưu cũ sau khi đổi cấu trúc.
- **3.2 Cảnh Làng (scene thứ 2).** Mục tiêu: màn hình giữa các trận, camera trực giao xiên (isometric), đặt công trình lên lưới. Three.js: dùng chung 1 renderer, `BatchedMesh` cho nhiều loại công trình (đổi màu bằng `setColorAt`, ẩn/hiện bằng `setVisibleAt`, nhớ `computeBoundingSphere()` khi thêm/xoá). Làm thử nhanh trên máy yếu; nếu chậm vì thiếu `WEBGL_multi_draw` thì quay về mỗi loại công trình 1 `InstancedMesh`. Xong khi: đổi qua lại Làng ↔ Trận không rò bộ nhớ.
- **3.3 Tài nguyên & chuỗi sản xuất.** Mục tiêu: Lúa, Tre, Gỗ; kho lúa, xưởng tre, lò rèn; sản xuất theo thời gian (có tính cả khi tắt game, giới hạn tối đa 8 giờ). Xong khi: số liệu trong `buildings.json`, cân bằng được bằng simulator.
- **3.4 Cây nâng cấp vĩnh viễn.** Mục tiêu: nâng cấp tăng máu, sát thương, giảm hồi chiêu; áp dụng bằng "bộ điều chỉnh" lên `units.json` lúc vào trận. Xong khi: nâng cấp thấy rõ hiệu quả trong trận.
- **3.5 Tướng & kỹ năng chủ động.** Mục tiêu: thanh kỹ năng, chọn mục tiêu bằng vòng tròn/vạch kẻ xem trước, hồi chiêu dài. Three.js: decal vòng tròn bằng `RingGeometry` hoặc shader. Xong khi: 3 tướng với 3 kỹ năng khác nhau.
- **3.6 Địa hình ô.** Mục tiêu: sông (chỉ đặt quân thuỷ), bãi lầy (chậm), đất cao (tầm bắn xa). Three.js: tile atlas, UV riêng từng instance; thuộc tính ô lưu trong 1 mảng. Xong khi: địa hình đổi lối chơi, không thêm draw call.
- **3.7 Công thành & cháy lan.** Mục tiêu: tháp công thành, thang; lửa lan giữa các ô tre theo ô kề cận. Three.js: `DataTexture` lưu độ cháy từng ô (cập nhật trên CPU, bảng nhỏ 5x9 là đủ; chỉ cần `GPUComputationRenderer` nếu lưới lớn), shader phát sáng. Xong khi: lửa lan đúng luật, có cách dập (quân nước/chặn).
- **3.8 Chiến dịch & cốt truyện.** Mục tiêu: bản đồ chiến dịch, 5-8 màn theo trận lịch sử, đoạn hội thoại bằng tranh tĩnh (DOM) và camera lia nhẹ. Xong khi: có mở đầu, giữa, kết.
- **3.9 Ánh sáng giả & bloom tuỳ chọn.** Mục tiêu: chu kỳ ngày/đêm bằng uniform màu toàn cục (không dùng đèn thật); bloom ở nửa độ phân giải, chỉ bật ở mức Cao. Xong khi: tắt hết hậu kỳ ở mức Thấp, FPS không đổi.
- **3.10 Âm nhạc theo cường độ.** Mục tiêu: nhạc nền có lớp trống tăng khi địch đông; điều chỉnh âm lượng. Xong khi: chuyển lớp mượt, không giật.
- **3.11 Đa ngôn ngữ (vi/en).** Mục tiêu: mọi chuỗi chữ ra file `i18n/*.json`. Xong khi: đổi ngôn ngữ ngay trong menu, không còn chữ cứng.
- **3.12 Thống kê ẩn danh.** Mục tiêu: ghi sự kiện (thua màn nào, bỏ lúc nào) để cân bằng. Cần xin phép người chơi. Xong khi: có bảng tổng hợp theo màn.

## CẤP 4: STRONGHOLD THẬT (chỉ làm sau khi Cấp 3 có người chơi thật)

> Đây là dự án mới, tách repo. Cổng quyết định: ≥ 100 người chơi hết Cấp 3 và muốn thêm.

- **4.1 ECS (ví dụ `bitecs`).** Chuyển thực thể sang mảng thành phần; xong khi: 1000 thực thể cập nhật < 4ms/khung.
- **4.2 Bản đồ tự do & tìm đường.** Lưới lớn, flow field tính trong Web Worker (có thể dùng `WorkerPool` trong addons/utils); truyền dữ liệu bằng mảng chuyển nhượng (GitHub Pages không đặt được header cho `SharedArrayBuffer`). Xong khi: 300 lính tìm đường không giật.
- **4.3 Spatial hash.** Tìm lân cận nhanh cho va chạm/tầm bắn. Xong khi: không còn vòng lặp O(n²).
- **4.4 Vẽ đám đông bằng GPU.** 500+ lính bằng instanced sprite, hoạt ảnh trong shader; có thể dùng `OffscreenCanvas`. Xong khi: ≤ 10 draw call cho toàn bộ lính.
- **4.5 Xây tường & phá huỷ.** Lưới động, máu từng đoạn tường, cổng, chỗ hở. Xong khi: địch tự tìm đường vòng khi tường bịt kín.
- **4.6 Sương mù chiến tranh.** `DataTexture` tầm nhìn, làm mờ bằng shader. Xong khi: 1 draw call, cập nhật theo vùng.
- **4.7 Minimap.** Camera phụ vẽ vào góc màn hình bằng `setViewport`/`setScissor` (rẻ hơn `WebGLRenderTarget`), dùng `Layers` để ẩn bớt đối tượng khỏi minimap; chỉ dùng render target nếu cần hiệu ứng riêng. Xong khi: nhấp minimap để dịch camera.
- **4.8 Mô phỏng xác định & phát lại.** Bước thời gian cố định, bộ sinh số ngẫu nhiên có hạt giống. Xong khi: cùng seed cho cùng kết quả, dùng để tạo replay và kiểm thử.

---

## Ghi chú kiểm chứng tài liệu (đã rà soát với threejs.org/docs)
- **Đã đọc:** mục lục tài liệu (khoảng 100.000/124.858 ký tự đầu, phần "Global" ở cuối chưa đọc), có xác nhận các lớp: `BatchedMesh`, `InstancedMesh`, `InstancedBufferAttribute`, `Points`, `DataTexture`, `CanvasTexture`, `WebGLRenderTarget`, `Layers`, `Timer`, `KTX2Loader`, `GPUComputationRenderer`, `WorkerPool`, `EffectComposer`, `UnrealBloomPass`, `WebGPURenderer`, TSL (`spritesheetUV`, `instancedArray`, `compute`).
- **Đã xác nhận qua trang `BatchedMesh`:** có `setColorAt`, bounding sphere phải tính thủ công, đường dự phòng chậm hơn khi thiếu `WEBGL_multi_draw`. `setVisibleAt` xác nhận qua tài liệu bên thứ ba, nên thử lại khi cài đặt.
- **Chưa xác nhận được:** trang chi tiết `InstancedMesh`, `Timer`, `WebGLRenderer` không tải được trong lần rà soát này. Các chi tiết API (tên tham số, `Clock` có bị khuyến cáo bỏ hay không, `setScissor`) lấy từ hiểu biết sẵn có, cần kiểm lại bằng tài liệu đúng phiên bản `three` đang cài trước khi code.
- Mục lục tài liệu mới có thêm `RenderPipeline` bên cạnh `PostProcessing`; chỉ liên quan khi chuyển sang `WebGPURenderer`, không ảnh hưởng `EffectComposer` của `WebGLRenderer`.

## Mẫu yêu cầu cho mỗi slice
```
Đọc ROADMAP.md (mục Kiến trúc) và SLICES.md. Làm slice X.Y.
File liên quan: [dán]. Giữ ngân sách hiệu năng (≤ 50 draw call, 60 FPS).
Chỉ làm đúng slice này, kết thúc bằng: danh sách file đổi, cách kiểm tra "Xong khi", và F3 (FPS, draw call) trước/sau.
```

## Thứ tự gợi ý
1.0 → 1.1 → 1.2 → 1.3 → 1.5 → 1.4 → 1.6 → 1.7 → 1.8 → **thử với 5 người lạ** → 2.1 → 2.2 → 2.3 → 2.4 → 2.7 → 2.6 → 2.5 → 2.9 → 2.8 → 2.10 → cân nhắc Cấp 3.
