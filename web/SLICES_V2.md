# SLICES V2: NÂNG CẤP GAMEPLAY (sau khi SLICES.md đã hoàn tất)

> Mục tiêu v2: biến game từ "đặt rồi chờ" thành game có kỹ năng, có chiều sâu, có lý do quay lại. Mỗi slice = 1 chat = 1 commit. Cú pháp: **Mục tiêu / Kỹ thuật / Xong khi / Đo bằng**.

## Giả định (kiểm tra trước khi bắt đầu)
Theo bạn, toàn bộ SLICES.md đã xong. V2 dựa trên các thứ sau; nếu thiếu cái nào, làm bù trước:
- Logic game tách khỏi Three.js, chạy được không giao diện (2.7), có bộ mô phỏng cân bằng.
- Hệ thực thể + hiệu ứng trạng thái (2.2/4.1), `levels.json`, lưu tiến độ có phiên bản (2.6/3.1).
- Bước thời gian cố định + số ngẫu nhiên có hạt giống (4.8): **bắt buộc** cho chế độ hằng ngày, replay, xếp hạng.
- Thống kê ẩn danh (3.12), i18n (3.11), ngân sách hiệu năng ≤ 50 draw call, 60 FPS máy yếu.

## Bốn câu hỏi dùng để chấm mọi slice
1. 30 giây đầu có vui không? 2. Mỗi trận có quyết định đáng nghĩ không? 3. Thắng có cảm giác "mình giỏi" không? 4. Ngày mai có muốn quay lại không?

## Chỉ số mục tiêu (đo ở Đợt E)
| Chỉ số | Mục tiêu |
|---|---|
| Thắng màn 1 lần đầu | ~70% |
| Thắng màn khó lần đầu | ~35-45% |
| Thời gian tới lần đặt quân đầu | < 20 giây |
| Bỏ chơi trong 3 phút đầu | < 15% |
| Người chơi quay lại ngày hôm sau | ≥ 30% (ước lượng, chỉnh theo dữ liệu thật) |
| FPS / draw call | ≥ 60 / ≤ 50 |

---

## ĐỢT A: CẢM GIÁC & KỸ NĂNG (làm trước, ít tốn công)

- **A1 Thu Lúa chủ động.** Mục tiêu: Khóm Lúa tạo "bó lúa" rơi xuống ô; phải bấm thu trong ~6 giây, thu nhanh được thưởng thêm; không thu thì tự thu nhưng chỉ 50%. Kỹ thuật: bó lúa là instance trong `InstancedMesh`, nảy nhẹ bằng shader, hit-test theo toán lưới. Xong khi: người chơi giỏi kiếm Lúa nhiều hơn người chơi thụ động rõ rệt (kiểm bằng bot ở E2). Đo bằng: chênh lệch Lúa giữa bot "thu nhanh" và bot "không thu".
- **A2 Phản hồi đòn đánh theo cấp (nhẹ / nặng / chí mạng).** Mục tiêu: hit-stop 40-80ms theo cấp, rung camera theo cường độ, nháy trắng, lớp âm thanh riêng. Kỹ thuật: `timeScale` cục bộ cho logic hoạt ảnh (không làm lệch mô phỏng xác định), uniform nháy trắng. Có tuỳ chọn "giảm chuyển động" (tắt rung, rút ngắn hit-stop). Xong khi: đòn nặng "cảm thấy" khác đòn nhẹ khi chơi thử mù.
- **A3 Thanh Khí Thế & Trống Đồng.** Mục tiêu: diệt địch, cứu lũy tre sắp gãy, thu Lúa nhanh làm đầy thanh; đầy thì bấm Trống Đồng (cả hàng bắn nhanh 6 giây hoặc hồi máu lũy tre). Kỹ thuật: HUD DOM + sự kiện trong logic; hiệu ứng sóng trống bằng vòng tròn shader. Xong khi: trung bình mỗi ván dùng 2-4 lần, không thể lạm dụng.
- **A4 Chuỗi diệt & chữ khen.** Mục tiêu: "Tuyệt!", "Liên hoàn!" khi diệt liên tiếp; thưởng nhỏ. Kỹ thuật: mở rộng atlas chữ của 1.4 thành atlas từ khen (instanced, pool). Xong khi: không tạo object mới trong vòng lặp, không che tầm nhìn.
- **A5 Xem trước đợt sau.** Mục tiêu: dải biểu tượng loại địch sắp tới + đếm ngược. Dữ liệu lấy từ `waves.json`/Director (B5). Xong khi: người chơi mới biết cần quân khắc chế nào trước khi địch xuất hiện.
- **A6 Cảnh báo nguy hiểm.** Mục tiêu: hàng nguy cấp nhấp nháy, âm cảnh báo, lũy tre sắp gãy rung lên. Kỹ thuật: `setColorAt` trên InstancedMesh ô, không thêm draw call. Xong khi: tỷ lệ "thua bất ngờ" trong thăm dò người chơi giảm.

## ĐỢT B: CHIỀU SÂU QUYẾT ĐỊNH

- **B1 Ma trận khắc chế.** Mục tiêu: loại sát thương (xuyên, nện, lửa) x loại giáp (nhẹ, khiên, thép); bảng nhân sát thương trong `damage.json`; biểu tượng điểm yếu hiện khi trỏ vào địch. Xong khi: mỗi quân có ít nhất 1 địch bị khắc và 1 địch khắc nó; simulator cho thấy không quân nào chiếm > 40% lượt đặt ở chiến thuật tốt nhất.
- **B2 Gộp quân cấp 2.** Mục tiêu: 2 quân giống nhau kề nhau gộp thành cấp 2 (mạnh hơn tổng 2 quân lẻ nhưng chiếm 1 ô và đắt hơn một chút). Kỹ thuật: hàng cấp trong atlas + `InstancedBufferAttribute` cấp; hiệu ứng gộp bằng hạt (1.8). Xong khi: gộp là lựa chọn đáng nghĩ, không phải luôn đúng.
- **B3 Chọn bộ quân trước trận (loadout).** Mục tiêu: chọn 5-6 quân từ bộ sưu tập, lưu nhiều bộ; gợi ý bộ theo màn (hiện loại địch chính). Xong khi: đổi bộ quân đổi hẳn chiến thuật thắng màn.
- **B4 Đánh đổi kinh tế.** Mục tiêu: giá quân tăng ~10% cho mỗi quân cùng loại đã đặt trong ván; tỷ lệ hoàn khi bán phụ thuộc thời gian quân tồn tại; Khóm Lúa đặt sớm sinh nhiều hơn. Xong khi: simulator cho thấy cả chiến thuật "đầu tư sớm" và "phòng thủ chắc" đều thắng được ở màn 3-5, với tỷ lệ khác nhau.
- **B5 Giám đốc nhịp độ (Wave Director).** Mục tiêu: thay vì sinh đều, dùng "ngân sách điểm" + đồ thị căng thẳng: cao trào, nghỉ, tăng dần, tướng giữa trận; điều chỉnh nhẹ theo áp lực người chơi nhưng vẫn xác định theo seed. Dữ liệu: `director.json`. Xong khi: đồ thị mật độ địch theo thời gian có hình răng cưa như thiết kế; cùng seed cho cùng đợt.
- **B6 Sự kiện giữa trận.** Mục tiêu: lũ (ô thấp ngập), bão (đạn lệch), quân tiếp viện từ làng. Chọn từ `events.json`, báo trước 5 giây. Xong khi: mỗi sự kiện đổi quyết định đặt quân, không chỉ là hiệu ứng.

## ĐỢT C: CHẾ ĐỘ CHƠI

- **C1 Thử thách hằng ngày.** Mục tiêu: seed theo ngày (UTC), mọi người cùng bàn cờ + đợt địch; điểm theo tốc độ, Lúa còn, máu lũy tre. Lưu kết quả cục bộ, xuất mã chia sẻ. Xong khi: cùng seed, cùng bộ thao tác cho cùng điểm trên 2 máy.
- **C2 Chế độ Vô tận.** Mục tiêu: công thức tăng độ khó theo đợt, điểm, mốc lưu mỗi 10 đợt, thêm bộ điều chỉnh (mutator) ngẫu nhiên mỗi 5 đợt. Xong khi: người giỏi có thể lên 30+ đợt, người mới hết trong 8-10 đợt.
- **C3 Màn giải đố.** Mục tiêu: bàn cờ dựng sẵn trong `puzzles.json`, đợt địch cố định, đạt mục tiêu với ≤ N quân hoặc không mất lũy nào. 15 màn đầu, dạy từng cơ chế. Xong khi: mỗi màn có ít nhất 1 lời giải được bot xác nhận.
- **C4 Mức khó theo luật.** Mục tiêu: Dễ / Thường / Khó / Huyền thoại đổi luật (Lúa khởi đầu, tốc độ địch, loại tướng xuất hiện) thay vì chỉ nhân máu. Tuỳ chọn "trợ giúp mềm": thua 3 lần liên tiếp thì đề nghị tăng Lúa khởi đầu (có thể tắt, không ghi nhận vào xếp hạng). Xong khi: tỷ lệ thắng từng mức khớp bảng chỉ số.
- **C5 Thử thách tuần (mutator).** Mục tiêu: luật đặc biệt theo tuần ("địch nhanh gấp đôi, Lúa gấp đôi"). Dùng lại C4. Xong khi: thêm luật mới chỉ cần thêm JSON.

## ĐỢT D: TIẾN TRÌNH & GIỮ CHÂN

- **D1 Sưu tập & mở khoá.** Mục tiêu: mở khoá quân, tướng bằng cách chơi (hoàn thành màn, thành tích); **không bán thẻ ngẫu nhiên, không mua để mạnh hơn**. Xong khi: người chơi biết trước mình cần làm gì để mở quân tiếp theo.
- **D2 Thành tích.** Mục tiêu: `achievements.json` + bus sự kiện (diệt, thu Lúa, thắng không mất quân, ...); thông báo nhỏ không cản trận. Xong khi: 25 thành tích, dạy luôn các cơ chế nâng cao.
- **D3 Chuỗi ngày chơi & thưởng hằng ngày.** Mục tiêu: thưởng nhẹ, bỏ lỡ không bị phạt nặng (giữ chuỗi bằng "ngày nghỉ"). Chống sửa đồng hồ cơ bản. Xong khi: không có thưởng nào làm người chơi bắt buộc phải vào hằng ngày.
- **D4 Bảng xếp hạng có kiểm chứng.** Mục tiêu: gửi seed + chuỗi thao tác, máy chủ chạy lại mô phỏng xác định để xác nhận điểm. Cần bước thời gian cố định (4.8) và mô phỏng không phụ thuộc đồ hoạ. Xong khi: sửa điểm ở client không qua được kiểm chứng.
- **D5 Trang phục Đông Hồ.** Mục tiêu: đổi atlas sprite (không đổi sức mạnh). Xong khi: thêm skin chỉ cần thêm atlas và 1 dòng JSON.

## ĐỢT E: CÂN BẰNG & CHẤT LƯỢNG

- **E1 Bảng số liệu.** Mục tiêu: tổng hợp tỷ lệ thắng từng màn/mức khó, thời gian tới lần đặt quân đầu, điểm bỏ chơi, quân hay bị bỏ qua. Xong khi: đối chiếu được với bảng chỉ số mục tiêu.
- **E2 Bot cân bằng.** Mục tiêu: 3 chiến thuật bot (thụ động, cân bằng, thu Lúa chủ động) chạy 1000 ván mỗi màn khi build; cổng kiểm tra: tỷ lệ thắng nằm trong khoảng cho phép, không quân nào chiếm quá 40%. Xong khi: đổi JSON mà phá cân bằng thì build báo lỗi.
- **E3 Vòng chơi thử.** Mục tiêu: 5 người lạ, quan sát không chỉ dẫn, ghi lại chỗ vấp theo phiếu cố định; sửa 3 vấn đề lớn nhất rồi lặp. Xong khi: 4/5 người qua màn 1 mà không cần hỏi.
- **E4 Khả năng tiếp cận.** Mục tiêu: gán lại phím, chế độ màu cho người mù màu (biểu tượng + màu), giảm chuyển động, nút ≥ 44px, tự dừng khi mất tiêu điểm. Xong khi: chơi hết màn 1 chỉ bằng bàn phím.
- **E5 Cổng hiệu năng.** Mục tiêu: kiểm tra tự động (headless) số draw call và thời gian mỗi khung ở cảnh nặng nhất; chặn merge nếu vượt ngân sách. Xong khi: thêm tính năng không làm vượt 50 draw call mà không bị báo.

## ĐỢT F: PHÁT HÀNH

- **F1 Chạy ngoại tuyến (PWA) & cập nhật.** Mục tiêu: service worker lưu tài nguyên, cảnh báo khi có bản mới, giữ tương thích bản lưu. Xong khi: tắt mạng vẫn chơi được màn đã tải.
- **F2 Bản beta & vòng phản hồi.** Mục tiêu: phát hành beta nhỏ, nút gửi phản hồi trong game, ưu tiên sửa theo số liệu E1. Xong khi: có báo cáo sau 2 tuần và quyết định mở rộng nội dung hay không.

---

## Thứ tự gợi ý
A1 → A2 → A6 → A5 → A3 → A4 → **E3 (thử với 5 người)** → B1 → B4 → B3 → B2 → B5 → E2 → B6 → C4 → C3 → C1 → C2 → D2 → D1 → E1 → E4 → E5 → D3 → D5 → C5 → D4 → F1 → F2.

## Lưu ý thiết kế
- Mọi tham số (giá, hồi chiêu, bảng khắc chế, Director) nằm trong JSON; bot E2 là thước đo duy nhất cho thay đổi cân bằng.
- Không dùng cơ chế gây nghiện (thẻ ngẫu nhiên, bộ đếm phạt). Giữ chân bằng nội dung và kỹ năng.
- Mọi tính năng mới có tuỳ chọn tắt/giảm cho người chơi nhạy cảm với chuyển động và âm thanh.

## Mẫu yêu cầu cho mỗi slice
```
Đọc ROADMAP.md (mục Kiến trúc) và SLICES_V2.md. Làm slice X.
File liên quan: [dán]. Giữ ngân sách (≤ 50 draw call, 60 FPS) và mô phỏng xác định theo seed.
Kết thúc bằng: danh sách file đổi, cách kiểm tra "Xong khi", số liệu F3 trước/sau, và kết quả bot E2 nếu đổi cân bằng.
```
