# Mùa Hoa Cuối

Game sinh tồn zombie 3D pixel art, chơi trên trình duyệt, 1 đến 4 người.

## Chạy game

1. Cài [Node.js](https://nodejs.org) bản LTS (chỉ một người trong nhóm cần cài).
2. Bấm đúp `start.bat`, hoặc chạy `npm install` rồi `npm start`.
3. Trình duyệt mở `http://localhost:3000`. Bấm **Lập nhóm mới**.

Giữ cửa sổ đen mở suốt lúc chơi. Đóng nó là tắt server.

## Rủ bạn bè

- **Cùng mạng Wi-Fi:** bạn bè mở địa chỉ "Bạn bè cùng mạng" hiện trong cửa sổ đen, nhập mã phòng 4 chữ (góc trái trên màn hình của bạn, bấm vào để sao chép). Nếu Windows hỏi về tường lửa, chọn cho phép với mạng riêng.
- **Qua internet:** đưa game lên Render như bên dưới, rồi gửi link. Ai có link cũng tự lập phòng được, không cần máy bạn bật.

## Đưa lên Render (miễn phí)

1. Mở GitHub Desktop, chọn **File > Add local repository**, trỏ tới thư mục này. Nó báo chưa có repo thì bấm **create a repository**, rồi **Publish repository**.
2. Vào Render, chọn **New > Blueprint**, nối repo vừa đăng. Render tự đọc `render.yaml`, chỉ cần bấm **Apply**.
3. Chờ dựng xong, lấy link dạng `https://...onrender.com` gửi cho bạn bè.

Sửa game xong, commit và push là Render tự cập nhật. Lúc đó các phòng đang chơi sẽ mất, nên cập nhật khi không ai chơi.

Gói miễn phí: 15 phút không ai dùng thì ngủ, lần mở sau chờ khoảng 1 phút và các phòng cũ mất. Mỗi tháng có 5 GB dữ liệu gửi ra, tính chung với các web khác trong cùng workspace.

## Mục tiêu

Tìm 5 linh kiện ở rừng, phố, sa mạc, biển và đầm lầy, mỗi nơi có một thủ lĩnh canh giữ. Mang về tháp trên núi tuyết, bật điện, cầm cự 2 phút rồi lên trực thăng. Cả đội dùng chung 5 mạng.

## Lúc mới vào

Lần đầu chơi, cô Hạ hướng dẫn từng thao tác ở góc trái, có mũi tên chỉ tới vật cần lấy. Bấm N để bỏ qua một bước. Tắt hoặc bật lại từ đầu trong menu Esc.

1. Mỗi người tỉnh dậy một nơi, tay không, chỉ có 1 nước và 2 quả rừng. Ngày đầu rất ít zombie.
2. Nhặt cành khô, đá, cỏ sợi dưới đất (phím E). Mở Tab, chế **rìu đá**.
3. Đi về trại ở giữa bản đồ (chấm hồng). Gặp được nhau thì mỗi người nhận 1 băng gạc và thấy nhau trên bản đồ.
4. Chặt cây lấy gỗ, dựng **lửa trại** và **bàn chế đồ**.

Bản đồ lúc đầu tối đen, đi tới đâu mở tới đó, cả đội dùng chung. Càng nhiều ngày và càng nhiều linh kiện thì zombie càng đông, càng nhiều loại.

## Chế đồ

| Chỗ chế | Món |
|---|---|
| Tay không | Rìu đá, cuốc đá, dây bện, gậy, giáo, cung, tên, bom xăng, băng gạc, nón lá, áo lông, đồ dựng trại |
| Cạnh lửa trại | Thỏi sắt (2 phế liệu, 1 gỗ) |
| Cạnh bàn chế đồ | Rìu sắt, mã tấu, súng, đạn, túi cứu thương, giáp ngực, mặt nạ phòng độc, giường, nỏ tự động |

- Rìu chặt cây, cuốc đập đá. Cuốc có khi đập ra sắt.
- Cung và giáo êm, tiếng súng thì gọi zombie tới.

## Xây nhà

1. Mở Tab, chọn **Xây nhà**. Đặt **sàn** trước, mỗi ô 3 m.
2. Đặt tường, cửa sổ, cửa gỗ hoặc tường đá: chúng tự khớp vào cạnh sàn gần nhất.
3. Lợp **mái** cho mọi ô. Đủ sàn, tường, cửa, mái thì nhà kín: ấm, khô và zombie khó thấy bạn.
4. Đặt giường, bàn, lửa bên trong. Cả đội cùng ngủ thì qua đêm.

Bấm E để đóng mở cửa. Đứng cạnh món đã dựng, bấm B hai lần để tháo, nhận lại nửa nguyên liệu. Zombie phá được tường, tường đá bền gấp ba tường gỗ.

## Phím

| Phím | Tác dụng |
|---|---|
| W A S D, Shift | Đi, chạy |
| Space | Nhảy, leo lên xe, thùng, đá, cầu |
| Chuột phải hoặc X | Lộn né đòn |
| Chuột trái | Đánh, chặt cây, bắn |
| E | Lục đồ, hái, uống, cứu đồng đội, mở và đóng cửa, trốn, đọc giấy |
| Tab | Ba lô và chế tạo |
| 1 đến 9, R | Đổi vũ khí đang có, nạp đạn (lúc đang đặt đồ, R để xoay) |
| B hai lần | Tháo món đã dựng |
| G, V, H | Ăn, uống, băng bó |
| T | Ném bom xăng |
| F | Đèn pin |
| Q, C, cuộn chuột | Xoay góc nhìn, phóng to thu nhỏ |
| J, Z, N | Nhật ký, bỏ qua lời thoại, bỏ qua bước hướng dẫn |
| M, chuột giữa, Enter | Bản đồ, chỉ điểm, nhắn tin |
| Esc | Menu: âm lượng, đồ hoạ |

Máy yếu: Esc, chọn đồ hoạ **Nhẹ**.

## Zombie

| Loại | Đặc điểm | Cách đánh |
|---|---|---|
| Thường, Chạy nhanh | Có ở mọi nơi | Rìu hoặc giáo là đủ |
| To xác | Rất trâu, đánh nặng | Giữ khoảng cách |
| Phun độc | Phun từ xa | Áp sát |
| Bò lết | Thấp, khó thấy trong cỏ | Để ý dưới chân |
| Phình | Tới gần hoặc chết là nổ, hại cả zombie | Bắn từ xa, để nó nổ giữa bầy |
| Hú | Lấy hơi rồi hú gọi cả bầy | Đánh trúng lúc nó lấy hơi |
| Giáp | Khiên chắn đòn phía trước | Vòng ra sau, hoặc dùng bom và thùng xăng |
| Vồ | Khom người rồi nhảy bổ từ xa | Lộn né, đánh lúc nó chưa đứng dậy |
| Chó hoang | Đi đàn ba con, cắn rồi lùi | Dựa lưng vào tường |
| Đào hang | Chui dưới đất, chỉ thấy ụ đất chạy tới | Lộn né lúc nó trồi lên |
| Lưỡi dài | Há miệng rồi phóng lưỡi kéo bạn lại | Né ngang lúc nó há miệng, hoặc đánh nó để thoát |
| Mẹ bầy | Chết thì đẻ ra ba con non | Để dành sức cho lũ con |
| Cháy | Để lại vệt lửa trên đường đi | Đừng đứng sau nó, trời mưa thì nó yếu |
| Thủ lĩnh | Canh giữ linh kiện | Đánh cả đội |

## Chỗ trốn và đồ vật

- **Cửa nhà:** đóng lại thì zombie phải phá mới vào được. Cửa vỡ sửa bằng 2 gỗ. Tường và cửa đóng chặn cả việc lục đồ, trốn và đánh nhau.
- **Tủ và hầm:** trốn bên trong, zombie mất dấu nếu chưa bám sát bạn.
- **Giường:** ban đêm, cả đội cùng nằm thì ngủ tới sáng.
- **Xe đã lục hết đồ:** bấm còi để dụ zombie ra chỗ khác.
- **Thùng xăng đỏ:** bắn là nổ, có thể nổ dây chuyền.
- **Két sắt, cây xăng, radio, khúc gỗ:** phá lấy đồ, bơm xăng, nghe đài, ngồi nghỉ.
- **Giấy ghi chép:** 9 trang rải khắp bản đồ, đọc đủ thì đoạn kết có thêm một câu.

## Chỉnh game

- `shared/defs.js`: máu, sát thương, công thức, độ dài ngày, số zombie
- `shared/story.js`: toàn bộ lời thoại, nhật ký, đoạn kết
- `shared/world.js`: bản đồ và vùng đất
- `public/js/`: hình ảnh, nhân vật, âm thanh, giao diện
- `npm test`: kiểm tra luật chơi
