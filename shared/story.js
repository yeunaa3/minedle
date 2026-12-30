// Cốt truyện: lời dẫn, đài phát thanh và nhật ký. Sửa chữ ở đây là đổi được cả câu chuyện.
export const INTRO = [
  'Mùa xuân năm ấy, phấn hoa bay kín thung lũng.',
  'Ai hít phải thì ngủ thiếp đi. Khi họ tỉnh dậy, họ không còn là họ nữa.',
  'Sáu năm sau, cây anh đào ở trại vẫn nở. Dưới gốc cây chỉ còn lại các bạn.',
  'Đêm qua, cả bầy tràn tới. Các bạn chạy tán loạn trong bóng tối, bỏ lại tất cả.',
];
// w: người nói, h = Hạ (radio), n = lời dẫn
export const TALK = {
  lost: [['n', 'Bạn tỉnh dậy giữa đồng hoa, hai bàn tay trắng. Không thấy ai bên cạnh.'], ['h', 'Tín hiệu yếu quá... Nhặt cành khô, đá cuội và cỏ sợi đi. Đủ để làm một chiếc rìu.'], ['h', 'Rồi tìm về cây anh đào lớn, chấm hồng trên bản đồ. Những người khác chắc cũng đang tới đó.']],
  start: [['h', 'Có ai nghe không? Tôi là Hạ, phi công cứu hộ. Tôi còn đủ xăng cho đúng một chuyến bay.'], ['h', 'Tôi không thấy đường vào thung lũng. Hãy bật tháp phát sóng trên đỉnh tuyết, tôi sẽ bay theo tín hiệu.'], ['h', 'Tháp thiếu năm linh kiện. Bản đồ của các bạn có đánh dấu vàng. Tôi sẽ giữ máy.']],
  forest: [['h', 'Rừng Thu Lửa. Bác Lâm kiểm lâm giữ ăng-ten ở chòi canh. Bác ấy cao lớn nhất đội.'], ['n', 'Giữa những tán lá đỏ, có tiếng bước chân nặng hơn tiếng người.']],
  city: [['h', 'Bác sĩ Quyên ở lại bệnh viện tới ca cuối cùng. Bo mạch chắc vẫn ở đó.'], ['h', 'Trong phố nhiều zombie lắm. Vào nhà rồi thì nhớ đóng cửa.']],
  desert: [['h', 'Xác máy bay ở Hẻm Cát Đỏ là của Sơn, người dạy tôi bay.'], ['h', 'Bộ phát sóng nằm trong khoang. Tìm thấy thì đi ngay, đừng để nắng quật ngã.']],
  coast: [['h', 'Ngọn hải đăng kia tự quay suốt sáu năm rồi. Ông Hải bảo còn đèn thì còn người về.'], ['n', 'Sóng vỗ rất khẽ. Không có con thuyền nào quay lại.']],
  swamp: [['h', 'Đầm Nấm Sáng có khí độc, hãy đeo mặt nạ. Bà Sen từng hái thuốc ở đây, cạnh bức tượng cổ.']],
  snow: [['h', 'Tháp ở ngay trên kia. Cha tôi làm việc ở đó, ông tên Vĩnh.'], ['h', 'Ông ngừng gửi tin từ mùa đông đầu tiên.']],
  night: [['n', 'Đêm xuống. Phấn hoa phát sáng, và chúng bắt đầu chạy.'], ['h', 'Về bên lửa, hoặc tìm một căn nhà rồi đóng cửa lại. Tôi thức cùng các bạn.']],
  z5: [['h', 'Nhìn xuống chân! Có con đang bò trong cỏ.']],
  z6: [['h', 'Con phình to kia đầy bào tử. Bắn nó từ xa, để nó nổ giữa bầy.']],
  z7: [['h', 'Con tóc trắng sắp hú gọi bầy. Đánh trúng nó trước khi nó kịp hú!']],
  z8: [['h', 'Cảnh sát chống bạo động ngày trước. Khiên chắn hết đòn phía trước, vòng ra sau lưng nó.']],
  z9: [['h', 'Nó khom người là sắp nhảy. Lộn sang bên, rồi đánh lúc nó chưa kịp đứng dậy.']],
  z12: [['h', 'Đàn chó hoang. Dựa lưng vào tường, đừng để chúng vây.']],
  z13: [['h', 'Thợ mỏ ngày trước. Thấy ụ đất chạy tới thì lộn đi, nó trồi lên ngay dưới chân.']],
  z14: [['h', 'Đừng đứng yên trước con lưỡi dài! Nó há miệng là sắp kéo bạn lại.']],
  z15: [['h', 'Con đó mang cả ổ trên lưng. Hạ nó xong thì coi chừng lũ con.']],
  z17: [['h', 'Nó vẫn còn cháy. Đừng giẫm lên vệt lửa. Trời mưa thì nó yếu đi.']],
  boss: [['n', 'Kẻ canh giữ vẫn mặc đồng phục của đội tháp.']],
  part1: [['h', 'Được một món rồi! Khoan, trên đó có khắc chữ à? "Đừng lắp lại". Lạ thật.']],
  part2: [['h', 'Hai món. Người giữ linh kiện nào cũng thuộc đội tháp. Có ai đó đã cố ý chia chúng ra.']],
  part3: [['h', 'Hơn nửa rồi. Đêm qua tôi nghe lại băng cũ của cha. Ông nói nhỏ lắm: tín hiệu gọi được người, và gọi được cả chúng.']],
  part4: [['h', 'Tôi hiểu rồi. Cha tôi đã tháo tháp. Ông sợ tiếng máy kéo cả bầy tới.'], ['h', 'Tôi vẫn sẽ bay. Nhưng khi tháp bật, các bạn phải giữ được hai phút.']],
  part5: [['h', 'Đủ năm món. Trước khi lên đỉnh tuyết, hãy ăn no, làm thêm đạn và mang gỗ dựng rào.']],
  siege: [['h', 'Tôi thấy tín hiệu rồi! Hai phút nữa tôi tới. Đừng rời tháp!']],
  half: [['h', 'Tôi thấy ánh tuyết rồi. Một phút nữa thôi, cố lên!']],
  evac: [['h', 'Tôi đang hạ cánh. Lên hết đi, tôi không bỏ ai lại đâu!']],
  death: [['n', 'Dưới gốc anh đào lại có thêm một nấm đất nhỏ.']],
};
// at: toạ độ thật, hoặc house: [x, z của nhà, lệch ngang, lệch dọc]
export const NOTES = [
  { at: [5.2, -1.6], t: 'Tờ giấy ở trại', w: 'Vĩnh, kỹ sư tháp', x: 'Ai tới được đây thì cứ dùng lửa và giếng. Cây anh đào này không có phấn độc, tôi không rõ vì sao.\n\nBan đêm chúng nhanh hơn. Đừng đi xa một mình.' },
  { house: [26, -24, 2.4, 1], t: 'Sổ chuồng trại', w: 'Chủ trang trại', x: 'Ngày 9. Bò nằm xuống hết trong một buổi chiều. Trên lông chúng phủ một lớp phấn hồng.\n\nNgày 11. Bò đứng dậy. Tôi chốt cửa chuồng.' },
  { at: [-170.6, -101.4], t: 'Nhật ký chòi canh', w: 'Bác Lâm, kiểm lâm', x: 'Vĩnh đưa tôi cây ăng-ten và dặn đừng cho ai lấy. Tôi hỏi giữ tới bao giờ. Anh ấy không trả lời.\n\nTay tôi bắt đầu ngứa. Nếu tôi có đổi khác, mong là tôi vẫn đứng canh ở đây.' },
  { house: [189, -115, 4.6, .6], t: 'Bệnh án số 212', w: 'Bác sĩ Quyên', x: 'Người bệnh không chết. Tim vẫn đập, rất chậm. Họ nghe được tiếng động tần số cao và đi về phía đó.\n\nTháp phát sóng chính là thứ gọi họ. Tôi phải báo cho Vĩnh.' },
  { at: [169.2, 95.6], t: 'Hộp đen', w: 'Sơn, phi công', x: 'Động cơ hút đầy phấn hoa. Tôi hạ xuống hẻm cát.\n\nHạ, nếu con bé nghe được cuộn băng này: hãy bay sau cơn mưa, khi phấn đã lắng. Và đừng bay một mình quá lâu.' },
  { at: [40.6, 230.2], t: 'Sổ trực hải đăng', w: 'Ông Hải', x: 'Đêm thứ 40. Không có tàu nào.\n\nTôi giấu thấu kính tốt vào đây, đèn chạy bằng cái cũ. Tối quá thì người ta dễ quên là mình đang chờ.' },
  { at: [-170.4, 102.2], t: 'Lá thư bọc nilông', w: 'Bà Sen, thầy thuốc', x: 'Nấm ở đầm ăn phấn hoa. Chỗ nào có nấm sáng, chỗ đó không khí sạch hơn sau vài năm.\n\nVậy là đất đang tự chữa lành. Chỉ cần còn người để nhìn thấy.' },
  { house: [12, -234, 2.2, 1], t: 'Bản ghi ca trực', w: 'Vĩnh, kỹ sư tháp', x: 'Đêm đầu tiên bật tháp, chúng kéo tới từ mọi phía. Đội tôi có mười hai người. Sáng ra còn năm.\n\nTôi tháo năm linh kiện, đưa cho mỗi người một món.' },
  { at: [-.8, -225.4], t: 'Trang cuối', w: 'Vĩnh', x: 'Tôi tắt tháp vì tôi chỉ còn một mình.\n\nNhưng nếu có đủ người đứng cạnh nhau, giữ được hai phút, thì hãy bật nó lên. Ở đầu kia là con gái tôi. Nó không bao giờ bỏ máy.\n\nNhắn Hạ là cha không ngừng gửi tin. Cha chỉ hết pin thôi.' },
];
export const RADIO = ['Bấm còi xe thì chúng kéo tới chỗ xe. Dùng nó để mở đường.', 'Thùng phuy đỏ còn đầy xăng. Bắn vào là nổ, nhớ đứng xa ra.', 'Nếu cả đội cùng nằm ngủ, đêm sẽ trôi qua nhanh hơn.', 'Két sắt mở lâu và ồn, nhưng bên trong toàn đồ tốt.', 'Đóng cửa lại thì chúng khó đánh hơi thấy các bạn.', 'Cha tôi hay mở bài hát về mưa trên tần số này. Tôi quên mất tên bài rồi.', 'Bị bám theo thì đừng chui vào tủ. Chúng nhớ đấy.', 'Máy bơm ngoài sa mạc vẫn còn xăng. Đủ làm một chai bom.', 'Hôm nay trên này trời trong. Tôi thấy cả thung lũng, hồng rực.'];
export const ENDING = { win: ['Trực thăng nhấc lên khỏi tuyết. Bên dưới, thung lũng hồng lên như chưa từng có chuyện gì.', 'Hạ không quay lại nhìn. Cô chỉ vặn radio lên một chút, đúng tần số cũ của cha.', 'Mùa hoa cuối. Hoặc là mùa hoa đầu tiên.'], full: 'Bạn đã đọc đủ chín trang nhật ký. Hạ gấp chúng lại, cất vào túi áo trái.', lose: ['Chiếc radio vẫn bật dưới gốc anh đào.', '"Có ai nghe không? Tôi sẽ giữ máy."'] };
