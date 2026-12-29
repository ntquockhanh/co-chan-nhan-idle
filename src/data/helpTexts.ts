/**
 * Chữ giải thích cất sau nút "?" (HelpTip) và cảnh hướng dẫn lần đầu (FirstScene) — giảm chữ luôn hiện trên màn
 * (docs/ke-hoach/GIAM-CHU.md). Nội dung chuyển nguyên từ các thẻ cũ, không đổi luật / con số.
 * `{tên}` trong chữ được thay bằng giá trị truyền vào HelpTip (`vars`) cho số nằm trong game/*.
 * Lời cảnh lần đầu là game tự viết (Game:), dựa theo lời dẫn nguyên tác có sẵn trong các thẻ.
 */
import type { SceneLine } from "./mainScenes";
import { KV_ENTRIES_PER_DAY, KV_EXIT_EVERY, KV_ROUNDS, KV_STAMINA } from "./khuyenVuong";
import { TV_ENTRIES_PER_DAY, TV_REWARD_FROM, TV_STAMINA } from "./tinVuong";
import { BV_DOOR_ROUND, BV_ENTRIES_PER_DAY, BV_HP, BV_STAMINA } from "./baoVuong";
import { RF_ATK_WARN, RF_CONSOLIDATE_T } from "./refineSim";
import { DEDUCE_MAX_SUPPORTS } from "./killerMoves";
import { LAIR_STAMINA } from "./lairs";
import { PARTY_MAX } from "./tide";

export interface HelpText { title: string; body: string[]; canon?: string }

export const HELP = {
  "ne-don": { title: "Tự né đòn", body: [
    "Kéo trên sân (hoặc phím mũi tên, WASD) để chạy. Đứng yên thì tự thôi động Cổ chủ công, mỗi lượt một đòn; chưa đủ chân nguyên cho nó thì dùng con mạnh nhất còn đủ.",
    "Hết chân nguyên thì chỉ còn quyền cước: phải áp sát thú rồi đứng lại.",
    "Vùng đỏ báo trước đòn của thú: vệt dài là lao hoặc vồ, vòng tròn là đòn giáng xuống, nhiều vệt xòe ra là phun độc. Vòng dưới chân mình đụng vào phần đỏ, viên đạn hay vòng đỏ dưới chân thú đang lao là trúng; phần thân ở trên không tính.",
    "Thời cơ: thú lao trượt vào rìa sân thì choáng {stagger} giây. Đánh lúc thú choáng thì sát thương ×{open}. Đang chạy thì đòn của lượt đó được giữ lại, dừng chân đúng lúc mới tung ra; sát chiêu cũng nên để dành tới lúc này.",
    "Lướt: mang Cổ di chuyển đã luyện hóa thì có nút Lướt (phím cách). Lướt theo hướng đang chạy; đứng yên mà bấm thì lướt ngang khỏi vệt đỏ. Chờ {dashCd} giây mới lướt tiếp. Đang lướt mà chạm đòn vẫn trúng.",
    "Hộ thể: mang Cổ phòng thủ thì có nút Hộ thể (phím F). Bấm sát lúc đòn tới: giữ {guardSec} giây, đỡ trọn một đòn. Thú cao chuyển hơn Cổ thì đánh xuyên, chỉ bớt {pierced}% sát thương. Chờ {guardCd} giây mới bấm lại được.",
    "Ẩn thân: mang Cổ ẩn thân thì có nút Ẩn thân (phím G). Thú mất dấu {hideSec} giây, không ra đòn mới, bỏ chạy dễ thêm {hideEsc}%. Tự ra tay thì lộ ngay. Chờ {hideCd} giây mới ẩn lại được.",
    "Ba nút đó không tốn lượt, chỉ tốn chân nguyên và độ bền Cổ. Có Cổ trinh sát thì đòn bất ngờ và cú nối báo đỏ sớm thêm {early} giây, đòn nào sắp có cú nối cũng được báo trước.",
    "Bầy thú: thủ lĩnh ngã thì cả bầy hoảng loạn {panic} giây (đánh lúc này đau như lúc choáng), vài con bỏ chạy, từ đó chúng lao từng con một.",
    "Ngắt đòn: bấm Cổ khống chế, hoặc sát chiêu gây choáng / trói chân, đúng lúc thú đang ngắm (nút sáng lên) thì thú mất đòn đó và choáng. Sau {cutCd} giây mới ngắt được lần nữa. Thú vương không bị ngắt, chỉ ra đòn chậm lại.",
    "Cổ chủ công: có từ hai loại Cổ công kích thì có nút đổi ở đầu hàng nút (phím Q). Đổi không tốn lượt, chờ {leadCd} giây mới đổi tiếp. Con rẻ chân nguyên để đánh lâu, con mạnh để đánh lúc thú choáng, con khắc lưu phái của thú thì đau hơn.",
    "Khoảng cách: đứng trong vòng nét đứt quanh thú thì đòn của ngươi mạnh thêm {near}%, đứng quá xa thì yếu đi {far}%. Càng gần càng ít thời gian né.",
    "Từ đòn thứ hai, thú ngắm lúc nhanh lúc chậm: nhìn vệt đỏ mà né, đừng đếm nhịp. Khoảng {follow}% đòn lao, vồ, phun có thêm cú thứ hai (hiện chữ Nối đòn), nhắm vào chỗ ngươi đang chạy tới: đổi hướng hoặc dừng lại đúng lúc.",
    "Phun độc có kẽ hở giữa các viên: bước vào kẽ rồi đứng yên. Loạt thứ hai bắn lệch vào giữa kẽ cũ nên phải xem lại vệt. Càng đứng gần kẽ càng hẹp. Đòn giáng thì có thêm một vòng rơi muộn ngay dưới chân.",
    "Từ đòn thứ hai, thú có thể đánh bất ngờ, tên đòn hiện trên đầu nó. Chạy mãi một mạch: đón đầu. Đứng yên quá {stand} giây: vọt sang sườn rồi mới đánh. Khí huyết thú còn dưới {low}%: lao hai cú liền, hoặc phun / giáng khắp phía. Áp sát thú hay phun, hay giáng cũng dễ bị đánh khắp phía.",
    "Vừa tung sát chiêu xong, thú có thể đánh trả ngay. Đòn nào cũng có vệt đỏ báo trước, và cả lượt đòn vẫn gây sát thương như đòn thường.",
    "Hàng nút dưới sân (phím 1–9): đỏ là sát chiêu, viền lam là Cổ khống chế, xanh lá là hồi máu nhanh; chấm lam là chân nguyên phải tốn. Món dư nằm trong Túi (phím E): mở túi thì trận dừng, chọn món nào thì món đó ra hàng nút cho lần sau. Bỏ chạy ở góc trên bên trái (phím 0).",
    "Mỗi lượt một việc, tâm lực cao thì được thêm; chưa tới lượt thì chiêu đợi sẵn rồi tự ra.",
    "Sát thương, chân nguyên và hao mòn Cổ tính như trận thường. Đứng chịu đòn thì đau hơn tự động khoảng {rate}%.",
    "Quá {limit} giây chưa xong thì bất phân thắng bại. Chết ở đây vẫn là chết thật.",
  ] },
  "ban-menh": { title: "Bản mệnh Cổ", body: [
    "Cổ đầu tiên ngươi luyện hóa, sinh mệnh gắn liền với nó. Bản mệnh Cổ chết sẽ bị phản phệ.",
    "Đổi lại nó không chết khi hợp luyện thất bại (chỉ bị thương).",
    "Game: bản mệnh Cổ nhận ở Kho gia tộc chỉ mang một nửa ý chí, để lần luyện hóa đầu tiên nhanh hơn. Tư chất Bính đẳng mất vài phút; Đinh đẳng hồi chân nguyên chậm, có thể tới gần nửa giờ. Chọn Chủ động để luyện nhanh hơn.",
  ] },
  "luyen-hoa": { title: "Luyện hóa", body: [
    "Dùng chân nguyên mài mòn ý chí của Cổ. Đang luyện hóa thì không tu luyện / thám hiểm được; ngừng giữa chừng ý chí sẽ hồi lại.",
    "Ý chí hồi lại khi không bị luyện hóa: Cổ thường đầy lại sau khoảng 17 phút, Cổ hoang chậm hơn, khoảng 67 phút.",
    "Cổ hoang có ý chí gấp đôi; Cổ cao chuyển hơn mình rất khó luyện.",
    "Chủ động: tự rót và củng cố, chơi tốt nhanh khoảng ×2,5 so với luyện hóa tự động. Dừng lúc nào cũng được, phần đã củng cố được giữ.",
    `Rót chân nguyên thì ý chí Cổ giảm nhưng phần vừa chiếm được còn tạm thời; thả tay rồi Củng cố (${RF_CONSOLIDATE_T} giây) để chốt lại.`,
    `Cổ phản kích (báo trước ${RF_ATK_WARN} giây): phần chưa củng cố tan mất; đang rót mà trúng thì chân nguyên bị đẩy ra. Chân nguyên cạn thì hút nguyên thạch.`,
  ], canon: "rót chân nguyên vào, Cổ đẩy ra, phải củng cố từng phần đã chiếm được (ch. 10)." },
  "nuoi-co": { title: "Nuôi Cổ", body: [
    "Độ no về 0 → Cổ chết.",
    "Cổ chiến đấu mất độ bền mỗi lần dùng; độ bền thấp thì hiệu quả thấp, về 0 → Cổ bị phá hủy.",
    "Cổ được ăn no (≥ 50) sẽ tự hồi độ bền chậm.",
    "Mua thức ăn, vật liệu và Cổ ở Giao dịch.",
  ] },
  "no-dao": { title: "Bầy thú · Nô đạo", body: [
    "Một mình cũng như một đạo quân: thú nô dịch cùng chiến đấu, không tốn chân nguyên mà tốn tâm lực mỗi lần ra đòn.",
    "Cổ Sư Nô đạo sợ nhất bị chém đầu: kẻ địch lách qua được {bypass} con để đánh thẳng vào chủ (nhiều hơn nếu nó nhanh hơn chủ, thuộc Phong / Ảnh đạo hay cao chuyển hơn bầy thú; ít hơn nếu bầy có thú vương hoặc có thú nhanh hơn nó), bầy đông hơn thế mới che chắn được.",
    "Hồn đạo làm bầy thú mất kiểm soát. Mỗi con trói buộc một Nô đạo Cổ, thú tử trận thì Cổ chết theo.",
    "Thú cần ăn; đói lả thì bỏ đi. Hồn lực tăng theo chuyển.",
    "Thú đã thu phục hiện thành huy hiệu ở góc trái màn hình: vành đỏ là khí huyết, chạm để xem khí huyết và độ no. Cho ăn hay thả thì vào tab Cổ trùng.",
    "Gặp dã thú hợp loài khi thám hiểm thì chọn Thu phục.",
  ] },
  "sat-chieu": { title: "Sát chiêu", body: [
    "Phối hợp một Cổ hạch tâm với các Cổ phụ thành chiêu mạnh hơn hẳn đơn chiêu, tốn chân nguyên của mọi Cổ tham gia và hao độ bền cả các Cổ phụ.",
    "Mọi sát chiêu đã học (đủ Cổ thành phần, đủ chuyển) đều tự mang vào trận; trong trận tự động ra chiêu theo chiến thuật.",
    "Game: lượt đánh theo thanh tốc độ — mỗi người, mỗi con thú, mỗi kẻ địch tích thanh theo tốc độ, ai đầy trước ra tay trước (nhanh gấp đôi thì đánh gấp đôi số lượt).",
    "Chiêu tổ đội: mỗi người ra chiêu khi tới lượt mình rồi đứng vận chiêu chờ; người cuối cùng ra chiêu thì kích hoạt. Đang chờ mà có người ngã xuống hoặc rời trận thì thất bại, ai đã ra chiêu bị phản phệ.",
    "Học sát chiêu: học đường truyền sát chiêu nhập môn ở bước chính tuyến \"Săn dã thú\"; chiêu thư có ở thương đoàn, đấu giá, đôi khi trên thi thể Cổ Sư; hoặc tự suy diễn.",
  ] },
  "suy-dien": { title: "Suy diễn", body: [
    `Chọn một Cổ làm hạch tâm và tối đa ${DEDUCE_MAX_SUPPORTS} Cổ phụ rồi ngồi suy diễn.`,
    "Trúng tổ hợp thì có cơ hội ngộ ra sát chiêu, kể cả chiêu ẩn không có chiêu thư; thất bại vẫn nhận gợi ý.",
    "Tốn nguyên thạch; trong lúc suy diễn không tu luyện hay thám hiểm được. Tư chất thấp khiến suy diễn khó thành hơn.",
  ] },
  "hop-luyen": { title: "Hợp luyện", body: [
    "Phân ý niệm giữ từng Cổ (chạm vào sợi ý niệm để củng cố — buông một sợi là ánh sáng tắt).",
    "Ném nguyên thạch giữ luồng sáng trong vùng vừa đủ (yếu thì không tiến, tắt là hỏng, quá sáng thiêu Cổ).",
    "Tới mỗi bước của cổ phương thì đặt đúng hỏa hầu (đổi lửa mất 1 giây mới ổn định) rồi giữ đúng vật liệu đẩy vào lò tới khi tan hết.",
    "Chân nguyên bao quanh hao dần, cạn là hỏng.",
    "Trước khi đặt lò, xử lý từng vật liệu: giữ để nung, thả tay khi nhiệt vào giữa vùng vừa độ; quá lửa làm vật liệu tổn hại. Phẩm mỗi vật liệu nhân thẳng vào tỉ lệ thành công.",
    "Tỉ lệ thành công theo chuyển Cổ và cảnh giới Luyện đạo. Đại sư Luyện đạo thấy trước bước kế; chuẩn tông sư cảm được tỉ lệ, dừng tay giữa chừng còn giữ nửa vật liệu.",
    "Cổ phương tàn: có bước không rõ hỏa hầu và vật liệu, phải đoán; luyện tới đâu, lộ bước tới đó.",
    "Thất bại: mất vật liệu và nguyên thạch đã ném, Cổ thành phần có thể chết (bản mệnh chỉ bị thương), bị phản phệ mất khí huyết; từ tam chuyển hồn bị thương.",
    "Cổ phương thăng luyện bản mệnh do học đường trao khi đạt nhị chuyển; Cổ phương khác thỉnh thoảng lên sàn đấu giá.",
  ], canon: "phân ý niệm giữ các Cổ, chân nguyên bao quanh, liên tục ném nguyên thạch vào luồng sáng, cho vật liệu theo trình tự với hỏa hầu đúng." },
  kv: { title: "Cột vàng · Khuyển Vương", body: [
    `100 vòng đấu bầy chó, cứ 10 vòng độ khó tăng vọt. Muốn vào phải luyện hóa Nô Khuyển Cổ nhất chuyển.`,
    `Vào: −${KV_STAMINA} thể lực, ${KV_ENTRIES_PER_DAY} lần mỗi ngày. Lối ra chỉ mở sau mỗi ${KV_EXIT_EVERY} vòng; ra thì lưu mốc.`,
    "Thua: cả bầy chó tan tác, bị đẩy ra; lần sau làm lại từ vòng 1 (Cổ đã nhận vẫn giữ).",
    "Mùa 4 tuần, 4 đợt; mỗi đợt mở 4 ngày rồi đóng 3 ngày. Sang mùa mới mọi người làm lại từ vòng 1.",
    "Sĩ khí và chỉ huy (theo cảnh giới Nô đạo) quyết định sức bầy chó. Mỗi Nô Khuyển Cổ giữ được một số chó (và thú vương) theo chuyển: {cap}.",
    `Chân truyền vòng ${KV_ROUNDS} (chỉ người đầu tiên mỗi mùa): một khuyển hoàng (Ứng Minh hoặc Bá Hoàng) theo về làm thú nô dịch.`,
  ], canon: "truyền thừa ma đạo của ba vương ngũ chuyển trên Tam Xoa sơn. Cột vàng là Khuyển Vương (Nô đạo); vòng 1–30 loại người không chuyên Nô đạo, vòng 90–100 thường phải ngũ chuyển." },
  tv: { title: "Cột lam · Tín Vương", body: [
    "Mỗi vòng đấu luyện Cổ với mao nhân, càng về sau mao nhân càng to lớn khôn ngoan; khoảng 20 vòng đầu có thể nịnh cho chúng phân tâm (đôi khi bị nhìn thấu).",
    `Vật liệu thắng được giữ lại cho vòng sau; từ vòng ${TV_REWARD_FROM} có thưởng lớn (cổ phương, nguyên thạch). Muốn vào phải có Chỉ Hạc Cổ.`,
    `Vào: −${TV_STAMINA} thể lực, ${TV_ENTRIES_PER_DAY} lần mỗi ngày (cùng lịch cột vàng); lối ra sau mỗi ${KV_EXIT_EVERY} vòng.`,
    "Thua: bị đẩy ra, mất vật liệu đã tích; lần sau làm lại từ vòng 1. Đề là Cổ cao chuyển hơn ta thì bị loại.",
    "Sức luyện gốc theo chuyển và cảnh giới Luyện đạo.",
    `Chân truyền vòng ${KV_ROUNDS} (chỉ người đầu tiên mỗi mùa): Bách Chiến Bất Bại Cổ.`,
  ], canon: "cột lam là Tín Vương (Luyện đạo); đấu luyện Cổ với mao nhân." },
  bv: { title: "Cột đỏ · Bạo Vương", body: [
    "Bên trong là Hồng Đản thôn — Hồng Đản nhân đánh theo bầy, phải dùng Bạo Đản Cổ diệt sạch mới sang vòng sau; tám Đản Hậu che chở các bầy; cuối cùng là cửa đá phải phá nổ. Muốn vào phải có Bạo Đản Cổ.",
    `Vào: −${BV_STAMINA} thể lực, ${BV_ENTRIES_PER_DAY} lần mỗi ngày (cùng lịch cột vàng); lối ra sau mỗi ${KV_EXIT_EVERY} vòng.`,
    `Khí huyết trong truyền thừa đầy ${BV_HP} mỗi lần vào; về 0 là làm lại từ vòng 1. Chưa diệt được bầy thì mất khí huyết, ở lại vòng đó.`,
    "Sức phá gốc theo chuyển và cảnh giới Viêm đạo.",
    `Chân truyền vòng ${BV_DOOR_ROUND} (chỉ người đầu tiên mỗi mùa): Tuyền Noãn Cổ.`,
  ], canon: "cột đỏ là Bạo Vương (Viêm đạo); Hồng Đản thôn, Đản Hậu, cửa đá." },
  tide: { title: "Thú triều", body: [
    "Định kỳ có báo động: Điện Lang xuất hiện dày đặc quanh núi, rồi lang triều ập tới theo từng đợt sói; cuối cùng Lôi Quan Lang (vạn thú vương) xuất hiện.",
    "Thủ làng: mỗi đợt phải diệt đủ số sói; tổ máy cũng chiến đấu, kết quả của họ có khi đợt kết thúc. Không đủ thì sói tràn qua tường, nhà cửa bị cướp phá.",
    "Không đánh lui được Lôi Quan Lang thì nó tràn vào làng, làng bị tàn phá một thời gian.",
    "Nhất chuyển ở tổ hậu cần: nộp lá sinh cơ đổi công trạng. Công trạng đổi đồ ở bảng tài nguyên.",
    "Nguyệt Quang Cổ, Hùng Lực Cổ, Khê Lưu Cổ là Cổ đặc trưng của ba nhà, không đổi được.",
    "Chế độ thử: mỗi 3 giờ một đợt (báo động 10 phút, lang triều 1 giờ, mỗi đợt sói 15 phút). Người cùng test phải cùng bật.",
  ] },
  lair: { title: "Sào huyệt thú vương", body: [
    "Bầy thú lớn sinh ra thú vương; thú vương chuyển cao nô dịch cả bầy thú thấp hơn, trong người có dã Cổ cộng sinh.",
    `Mỗi sào huyệt vào một lần mỗi ngày (−${LAIR_STAMINA} thể lực); qua từng tầng rồi mới tới thú vương.`,
    "Qua một tầng thì được nghỉ lấy sức; giữa tầng không có lúc ngơi tay, khí huyết không hồi.",
    "Rút lui giữa chừng vẫn giữ đồ đã nhặt; chết thì mất đồ mang theo.",
    "Đi cùng tổ: trận do phòng tổ đội điều khiển, chủ phòng mở trận kế tiếp thì vào phòng để đánh tiếp.",
  ] },
  inherit: { title: "Bí cảnh · Truyền thừa", body: [
    "Cổ Sư trước khi chết để lại truyền thừa: nhiều ải nối nhau, ải trước cho đồ để qua ải sau. Mỗi lần vào chỉ phá một ải rồi phải ra.",
    "Có truyền thừa là cạm bẫy ma đạo. Chết trong bí cảnh mất sạch đồ mang theo.",
    "Manh mối truyền thừa riêng: thám hiểm vùng càng hiểm càng dễ gặp.",
    "Truyền thừa chung mở 08:00 và 20:00 mỗi ngày, mỗi đợt 2 giờ. Người phá ải trước lấy phần thưởng chính, người sau chỉ nhận 30% nguyên thạch. Ai phá ải cuối trước thì truyền thừa đóng với mọi người.",
    "Chế độ thử: luôn có đợt mở (mỗi 2 giờ một đợt). Người cùng test phải cùng bật.",
  ] },
  "ban-co": { title: "Trận bàn cờ", body: [
    "Cách đánh dễ nhất: chạm một thẻ, chạm vào thú, rồi bấm Ra tay. Còn xa thì ngươi tự đi tới tầm rồi đánh. Dòng Mẹo luôn chỉ việc nên làm tiếp; nút Gợi ý xếp sẵn một cách hay.",
    "Cách né: thú nhắm ở đầu ô đỏ và đánh ở cuối ô đỏ. Đánh hoặc bấm Chờ cho tới lúc nó nhắm, rồi mới chạm một ô xanh. Thấy chữ Né được là đúng.",
    "Mỗi lượt có {beats} nhịp. Thú báo trước việc nó làm, ngươi xếp việc vào dòng nhịp, bấm Ra tay thì hai bên cùng làm một lúc. Cùng một nhịp thì bên nhanh hơn ra tay trước.",
    "Sân rộng 18×9 ô, hai bên đi khắp sân được, nhưng không đứng chung ô. Chạm một ô để đi tới đó, chạm vào thú để lại gần; chạm nhầm thì chạm ô khác, đường đi đổi theo. Đi một ô tốn 1 nhịp; nhanh hơn thú từ {gap} tốc độ thì một nhịp đi được 2 ô.",
    "Giá nhịp: Cổ công kích và quyền cước {gu}, Cổ khống chế và vật phẩm {ctrl}, sát chiêu {cast} đến {castMax}. Mỗi Cổ dùng một lần mỗi lượt. Sát chiêu vận chưa xong thì nối sang lượt sau.",
    "Vùng đỏ là chỗ thú sắp đánh, số trong dòng của thú là nhịp ra đòn. Thú thu mình nhắm vào chỗ ngươi đang đứng, rồi vồ tới và đứng lại ngay đó: rời vùng đỏ sau lúc nó thu mình thì né được, chạy sớm quá thì nó nhắm vào chỗ mới. Thú nhanh hơn ngươi từ {gap} tốc độ thì vồ rộng thêm một ô: đi bộ không kịp, phải Lướt hoặc bật Hộ thể.",
    "Thú phải tới gần mới đánh được: thú nhất chuyển vồ xa {pounce} ô, cao thêm một chuyển thì xa thêm một ô. Đòn nặng, hoặc thú nhanh hơn ngươi từ {gap} tốc độ, cũng xa thêm một ô. Thú phun độc, ném đá, thét sóng âm thì đánh xa {spit} ô. Góc trên bên phải ghi tầm của nó trong lượt này: ngươi còn ở ngoài tầm đó thì nó chỉ chạy lại gần.",
    "Thanh trên đầu ngươi là khí huyết và chân nguyên, thanh trên đầu thú là khí huyết của nó. Mọi nút nằm ngay dưới sân. Góc trên bên phải báo thú sắp làm gì. Cầm máy dọc hay ngang đều chơi được: cầm dọc thì ngươi ở dưới, thú ở trên; cầm ngang thì ngươi bên trái, thú bên phải.",
    "Chạm số nhịp ở dòng của thú để xem lúc đó ai đứng đâu. Chạm việc đã xếp để bỏ; chiêu đánh thì chạm thêm một ô để nhắm lại.",
    "Số ~ trên thẻ là sát thương ước tính lên con thú này, đã trừ phòng thủ của nó; lúc nó thủ thế thì số tụt, lúc nó lộ sơ hở thì số tăng. Thẻ sát chiêu ghi thêm % hỏng: hỏng thì không ra đòn mà còn phản phệ, dùng nhiều cho thuần thục thì giảm.",
    "Ô ngả xanh là chỗ còn đủ nhịp đi tới. Chạm một thẻ đánh thì các ô trong tầm ngả vàng, chọn ô nào cũng được, kể cả ô trống. Máy có chuột thì rê tới ô nào sẽ hiện vùng trúng ở đó. Ô ngoài tầm: ngươi tự đi đường ngắn nhất tới chỗ đánh được, nếu còn đủ nhịp. Chạm thẳng vào thú thì chiêu tự nhắm chỗ nó sẽ đứng.",
    "Góc dưới bên phải có hai ngăn: ngăn Cổ và sát chiêu lọc theo loại hoặc tìm theo tên, ngăn đồ hồi khí huyết và vật phẩm xếp món hồi nhiều lên trước.",
    "Dòng Dự kiến ở góc trên bên phải cộng sát thương các chiêu đã xếp, không tính thú nô dịch, vật phẩm và bạo kích. Đủ hạ: tính cả lúc đánh nhẹ nhất vẫn hạ được. Có thể hạ: còn tùy may rủi.",
    "Tầm đánh: kề 1 ô, vừa {mid} ô, xa {far} ô. Chiêu bay vào ô đã chọn, thú rời khỏi vùng trúng thì trượt.",
    "Sát chiêu Vạn Ngã ra đòn thì chiếu một đoạn phim ngắn, bấm Bỏ qua để vào thẳng lúc đại quân ập tới. Tắt hiệu ứng thì không chiếu.",
    "Nút hình loa cạnh số lượt chỉnh tiếng trận: Tắt, Nhỏ, Vừa, To. Sân đấu có nhạc riêng, to nhỏ theo nút nhạc nền.",
    "Phạm vi trúng ghi trên thẻ, xếp chiêu xong thì vùng đó hiện màu xanh lam. Xuyên: mọi ô trên đường thẳng tới hết tầm. Quạt: hình nón dài {cone} ô. Nổ: ô nhắm và 6 ô quanh nó, rìa còn {rim}%. Giăng: cũng 7 ô, rìa còn {net}%. Nổ lớn (sát chiêu diện rộng): rộng {bigR} ô, rìa còn {bigRim}%. Thẻ không ghi gì thêm thì chỉ trúng một ô.",
    "Địa hình: rừng chắn đòn bắn xa, đầm đi tốn gấp {swamp}, đứng trên núi bắn xa thêm {hill} ô, vực không vào được.",
    "Lướt (Cổ di chuyển): 1 nhịp, tới {dash} ô, mỗi lượt một lần. Ẩn thân: thú mất dấu {hide} nhịp, ra đòn thì lộ.",
    "Hộ thể (Cổ phòng ngự): bật lên thì đỡ bớt mỗi đòn, tốn {drain}% chân nguyên mỗi nhịp cho tới khi tắt hoặc cạn. Thú cao chuyển hơn Cổ thì chỉ đỡ được {pierced}%.",
    "Choáng: trúng đòn của thú Lực đạo, Lôi đạo có thể bị choáng, mất trọn lượt sau, kể cả khi Hộ thể đã đỡ hết. Chỉ né mới chắc chắn tránh được.",
    "Đòn nặng của thú bị ngắt nếu trúng choáng, trói chân hoặc đóng băng lúc nó đang thu mình; ngắt xong nó lộ sơ hở. Thú vương không bị ngắt, chỉ yếu đòn đi, và giấu các đòn sau trừ khi ngươi có Cổ trinh sát.",
    "Gặp bầy: mỗi con một thanh khí huyết riêng dưới chân, tổng cả bầy ghi ở góc trên bên phải. Chiêu trùm tới con nào thì con đó mất khí huyết, phần thừa không tràn sang con khác. Muốn đánh con nào thì chọn thẻ rồi chạm con đó. Cả bầy đi và đánh theo một kế hoạch, mỗi đòn một con lao ra, trúng choáng hay trói chân thì cả bầy cùng chịu. Hạ đầu đàn thì bầy yếu đi và một phần bỏ chạy.",
    "Bỏ chạy: chạy ra ô ở mép sân rồi mất {escape} nhịp để rời trận, trúng đòn thì phải làm lại. Quá {limit} lượt thì bất phân thắng bại.",
    "Tự đánh không ăn đồ hồi khí huyết và không phải lúc nào cũng hay nhất. Đây là chế độ thử nghiệm.",
  ], canon: "Cổ Sư thôi động Cổ bằng chân nguyên, Cổ phòng ngự và Cổ ẩn nấp ngốn chân nguyên suốt lúc dùng, sát chiêu bị đứt giữa chừng thì phản phệ. Lượt, nhịp, ô lục giác, tầm đánh và phạm vi trúng là của game." },
  "danh-luot": { title: "Đánh theo lượt", body: [
    "Ai chạy tới cuối thanh tốc độ trước thì được ra tay. Tới lượt ta, chọn một Cổ, một sát chiêu, một vật phẩm hoặc bỏ chạy.",
    "Đủ tâm lực thì làm thêm việc trong cùng lượt, mỗi việc thêm tốn {tam} tâm lực. Mỗi Cổ, mỗi sát chiêu chỉ dùng một lần trong một lượt.",
    "Trên đầu địch ghi việc nó sắp làm. Đòn nặng đau gấp {nang} lần đòn thường và không ra hai lượt liền; lúc nó thủ thế thì nhận ít hơn {nhe}% sát thương, nên để dành sát chiêu.",
    "Địch dồn đòn nặng thì trói chân, đóng băng hoặc làm choáng nó: đòn bị ngắt, nó mất lượt và lộ sơ hở. Thẻ nào ngắt được sẽ ghi rõ. Thú vương không mất lượt, chỉ hụt đà còn đòn thường.",
    "Không có chiêu ngắt thì bấm Thủ thế: lượt địch tới bớt {cut}% sát thương. Đỡ trúng đòn nặng thì địch lộ sơ hở. Đang lộ sơ hở thì nhận thêm {ho}% sát thương tới hết lượt kế của ta.",
    "Có Cổ trinh sát đã luyện hóa thì thấy thêm sát thương ước tính và việc địch làm lượt sau nữa.",
    "Thẻ chiêu ghi chân nguyên phải tốn và tác dụng. Số ST là ước tính, chưa trừ phòng thủ của địch; ×3 là đánh ba lần.",
    "Sát chiêu mạnh hơn nhưng phải hồi vài lượt và có thể hỏng: hỏng thì bị phản phệ, mất khí huyết. Chiêu ghi \"thủ\" vừa che thân vừa có thể gây sát thương.",
    "Hết chân nguyên thì chỉ còn quyền cước. Tự đánh không ăn đồ hồi khí huyết, cũng không biết thủ thế hay chờ ngắt đòn; gặp thú mạnh thì nên tự bấm.",
    "Chờ lâu thì bấm 1× để đổi sang 2×, hoặc chạm vào sân để bỏ qua phần diễn.",
  ], canon: "Cổ điều tra là một nhóm Cổ riêng; sát chiêu có thể bị ngắt giữa chừng. Cách đọc ý định và các con số là của game." },
  party: { title: "Tổ đội", body: [
    `Tiểu tổ ${PARTY_MAX} người là đơn vị tính chiến công khi có lang triều. Ai giết sói người đó nhận công trạng; bảng chiến công cộng điểm cả tổ.`,
    "Thuê Cổ Sư gia tộc (1 ngày): sức chiến đấu bằng một phần người cùng chuyển, giữ một phần công trạng tự kiếm làm tiền công. Theo ta ra thủ làng khi lang triều; có thể tử trận, không hoàn tiền.",
  ] },
  "do-thach": { title: "Sòng đổ thạch", body: [
    "Sòng là lều của thương đoàn: chỉ mở khi thương đoàn ghé làng.",
    "Ba quầy đá 5, 10, 20 nguyên thạch. Nhìn ngoài viên nào cũng giống nhau; mở ra mới biết Cổ sống, Cổ chết hay đá đặc. Chín phần mười là đá đặc; Cổ chết thì bỏ.",
    "Tử kim hóa thạch (quầy 10) hiếm khi có Nê Bì Thiềm nhị chuyển. Quầy cao giá có thể ra Cổ nhị chuyển.",
    "Nhờ sòng mở: miễn phí; ra Cổ sống thì chủ quán trả giá mua lại, bán hay giữ tùy ngươi — ép mua là phá luật sòng.",
    "Tự mài: cần một Cổ chiến đấu đã luyện hóa, mỗi viên tốn chân nguyên; Cổ vào thẳng không khiếu; mài tử kim hóa thạch đôi khi giữ được bột đá Tử Kim Thạch. Đá đã mua mang về, mài ở mục Cổ trùng lúc nào cũng được.",
    "Cổ chui ra khỏi đá đang đói (tự bọc đá khi đói) và còn ý chí hoang, phải luyện hóa.",
  ], canon: "sòng đổ thạch của thương đoàn Giả gia ở làng Cổ Nguyệt (ch. 40–43): quầy 5 / 10 / 20, chín phần mười đá đặc; Phương Nguyên tự mài bằng Nguyệt Quang Cổ, mở ra Nê Bì Thiềm, Giả Kim Sinh mua lại 500." },
  "tu-luyen": { title: "Bế quan tu luyện", body: [
    "Bế quan được ở bất cứ đâu, trong trại hay giữa rừng, chỗ nào cũng nhanh như nhau. Chỉ ngồi cạnh nguyên tuyền trong Bí địa là nhanh hơn.",
    "Ngoài bản đồ thì bấm nút Tu luyện ở thanh dưới. Ở nơi khác thì bấm chân dung góc trên rồi chọn Tu luyện, hoặc vào Nhà.",
    "Bế quan tiêu chân nguyên để ôn dưỡng khiếu bích, đủ thì lên tiểu cảnh giới. Cạn chân nguyên vẫn ngồi tiếp, chỉ chậm lại.",
    "Cảnh mở ra sau lưng lúc bế quan là nguyên hải trong không khiếu của ngươi: nước theo màu chân nguyên của chuyển, vách sau lưng đổi theo tiểu cảnh giới.",
    "Đang bế quan thì ngồi yên một chỗ, không làm việc khác. Muốn đi tiếp thì bấm Xuất quan. Gặp chuyện trên đường thì xử lý xong mới ngồi được.",
    "Thoát game thì tu vi không tăng. Lúc vắng mặt tính như nghỉ ngơi, mở lại thì ngồi tiếp.",
  ], canon: "Cổ Sư tu luyện bằng cách tiêu chân nguyên trong không khiếu của chính mình để ôn dưỡng khiếu bích." },
  "hap-thu": { title: "Hấp thu nguyên thạch", body: [
    "Mỗi lần bấm hấp thu 1 viên nguyên thạch trong túi, thêm {per} chân nguyên. Không còn tự hấp thu: chỉ tiêu khi ngươi bấm và xác nhận.",
    "Chân nguyên tự hồi theo thời gian; hấp thu chỉ để đẩy nhanh khi bế quan hoặc luyện hóa.",
  ], canon: "Cổ Sư hấp thu nguyên khí trong nguyên thạch để bổ sung chân nguyên khi tu luyện." },
  "kho-gia-toc": { title: "Kho gia tộc", body: [
    "Kho luôn khoá. Vào được khi: chưa có bản mệnh (chọn Cổ thưởng), hoặc đủ cống hiến đổi một món.",
    "Cống hiến kiếm từ nhiệm vụ gia tộc, nộp Cổ và vật liệu ở Bảng nhiệm vụ, và vài bước chính tuyến. Cống hiến khác công trạng Lang triều.",
    "Lệnh bài đặc cách: qua chương Lang triều, tổ lọt top 3 bảng công trạng một đợt, hoặc mỗi 2000 cống hiến tích luỹ. Dùng ở hầm Cổ trong Bí địa.",
  ], canon: "Cổ Sư nộp Cổ cho tộc lấy điểm, dùng điểm đổi Cổ, nguyên thạch, lương thực; Cổ đặc trưng không đổi được (ch. 123–132)." },
  "dai-dien": { title: "Đại điện", body: [
    "Từ đường: mỗi ngày giữ nút để thắp hương, được cống hiến; thắp nhiều ngày liền thưởng thêm. Thắp xong đọc một dữ kiện về gia tộc.",
    "Lên tam chuyển thì được phong trưởng lão: nhận quà phong một lần, sau đó mỗi tuần nhận bổng lộc.",
  ], canon: "Cổ sư tam chuyển trong tộc được phong trưởng lão, hưởng bổng lộc của tộc." },
  "gio-vo": { title: "Giờ võ", body: [
    "Đấu quyền cước trong vòng phấn, không dùng Cổ. Chọn đối thủ rồi vào vòng, mỗi hiệp ra một thế: Đánh thắng Xô, Xô thắng Đỡ, Đỡ thắng Đánh.",
    "Thua thế thì bị đẩy lùi một bước (Đỡ thua bị đẩy 2 bước). Cùng ra Đánh hoặc Xô thì cả hai cùng lùi. Ra khỏi vòng phấn là thua; hết {rounds} hiệp ai xa mép hơn thì thắng.",
    "Mỗi bên bắt đầu cách mép {start} bước, xem ở mấy vạch dưới tên. Còn một bước thì nửa vòng bên đó đỏ lên.",
    "Mỗi đối thủ có thói quen riêng, đôi khi đoán thế bạn. Thắng được cống hiến, thắng liên tiếp đủ chuỗi thưởng thêm.",
  ], canon: "Học viên Cổ Nguyệt luyện quyền cước, đấu võ trên sân trước khi có Cổ chiến đấu." },
  "khao-hach": { title: "Khảo hạch tuần", body: [
    "Mỗi tuần ghi danh một lần: 8 người cùng chuyển đấu loại 3 vòng, dùng Cổ như trận thường.",
    "Trước mỗi vòng được chữa lành, đầy chân nguyên; thua không chết, không mất khí huyết. Cổ vẫn hao độ bền, vật phẩm sát chiêu vẫn tiêu.",
    "Đối thủ mạnh dần qua từng vòng. Vào tứ cường trở lên có giải nguyên thạch và cống hiến.",
  ], canon: "Khảo hạch học đường đấu loại, giữa các vòng được trị thương (ch. 60–62)." },
  "giang-duong": { title: "Giảng đường", body: [
    "Mỗi ngày học đường giảng một lưu phái (lưu phái chính được giảng nhiều hơn). Nghe đủ 10 phút được lĩnh ngộ; đang nghe thì không tu luyện, thám hiểm, phải dừng nghe mới ra khỏi sơn trại được. Trong ngày quay lại thì nghe tiếp phần còn lại.",
    "Nghe xong có 3 câu vấn đáp bằng hình; mỗi câu trả lời một lần, đúng thì thêm lĩnh ngộ, đúng hết thêm nữa.",
    "Cổ kinh: trả cống hiến đọc kinh nghiệm một lưu phái tự chọn, mỗi tuần có hạn. Đường này chỉ đưa tới Chuẩn đại sư.",
  ], canon: "Học đường trưởng lão giảng cho học viên ngồi nghe (ch. 7); cảnh giới lưu phái cô đọng từ kinh nghiệm." },
  "duoc-duong": { title: "Dược đường", body: [
    "Trả phí để hồi đầy khí huyết, hết trọng thương ngay. Phí theo phần khí huyết đã mất và theo chuyển; trả bằng nguyên thạch hoặc cống hiến.",
    "Nộp thảo dược, lá sinh cơ, Cửu Diệp Sinh Cơ Thảo lấy cống hiến. Mỗi ngày Dược đường nhận có hạn.",
    "Trong đợt lang triều: phí trị thương ×2, cống hiến trưng thu ×1,5.",
  ], canon: "Dược đường giữ các Cổ Sư trị thương của tộc; thời lang triều ra lệnh mọi người có Cửu Diệp Sinh Cơ Thảo phải tạm giao cho tộc (ch. 148–159)." },
  "bi-dia": { title: "Bí địa", body: [
    "Hầm Cổ: có lệnh bài đặc cách mới xuống được và mới thấy Cổ bày tuần này; mỗi lệnh bài chọn một con (Cổ tam chuyển; từ tam chuyển có thêm Cổ tứ chuyển).",
    "Tàng phương thất: chép Cổ phương, trả nguyên thạch hoặc cống hiến. Nhất, nhị chuyển nộp cống hiến mới được vào; chỉ xem được Cổ phương tới chuyển của mình (ít nhất nhị chuyển).",
    "Nguyên tuyền: trưởng lão (từ tam chuyển) ngồi tu luyện cạnh nguyên tuyền, tu luyện và hồi chân nguyên nhanh hơn, mỗi ngày có hạn.",
  ], canon: "Hang dưới sơn trại có nguyên tuyền nuôi cả tộc; Cổ Sư thường không được xuống; mật thất giữ Cổ phương; hầm Cổ giữ Cổ tam, tứ chuyển, có Thưởng lệnh mới được chọn (ch. 156–158)." },
  "khach-diem": { title: "Khách điếm", body: [
    "Thuê phòng: thể lực hồi nhanh gấp đôi trong một giờ. Thuê thêm thì cộng dồn thời gian.",
    "Chỉ để nghỉ, không cất đồ. Ở nhà cũng nghỉ được, hồi chậm hơn nhưng không tốn tiền.",
  ], canon: "Cổ Sư không nhà ở sơn trại thuê khách điếm, 2 viên nguyên thạch một lần." },
  "thu-co-ban-do": { title: "Đi lại, thú và Cổ trên bản đồ", body: [
    "Bản đồ chia thành ô lục giác, bước là tới ngay, không phải chờ. Chạm ô kề để bước; chạm ô xa hơn để xem đường rồi bấm Đi tới đây (hoặc chạm lại ô đó). Đang đi thì chạm bất kỳ chỗ nào để dừng.",
    "Mỗi ô tốn thể lực theo địa hình: đường mòn, thành trấn {road}, đất bằng {plain}, rừng {woods}, đầm lầy {marsh}, núi {hill}; Cổ bộ pháp làm giảm. Sông chỉ qua được ở cầu và bến đò (dấu vàng). Bay thì không theo ô, vẫn mất thời gian.",
    "Mình bước một bước, thú quanh đó cũng bước một bước; mình đứng yên thì chúng đứng yên. Thú dữ trong {hunt} ô sẽ đuổi (mình ở trong rừng thì {huntWoods} ô), ô đỏ là chỗ nó sắp tới: bước vào đó, hoặc để nó bắt kịp, là phải đánh. Thú nhát trong {prey} ô thường bỏ chạy.",
    "Dã thú, vật liệu và dã Cổ không nằm sẵn trên bản đồ mà tự xuất hiện ngẫu nhiên trong vòng tầm nhìn quanh mình, tuỳ địa hình; trong thành và sơn trại không có. Vật liệu mọc thành bãi, dã Cổ ẩn lẻ, thú có con lẻ hoặc cả bầy (có số con ở góc hình); săn bầy là đánh cả bầy trong một trận, hạ con đầu đàn thì bầy rã, không nô dịch được giữa bầy, đi tới đâu hiện tới đó; cứ {slot} phút thú chưa săn, vật liệu thường chưa nhặt biến mất, chỗ khác ra lượt mới. Sương mù che kín những nơi chưa tới, không thấy cả hình lẫn tên: chỉ thấy quanh chỗ đang đứng, quanh sơn trại và những nơi đã đi qua. Nơi đã đi qua thì tan sương mãi, nhưng thú và vật phẩm chỉ thấy khi mình ở gần.",
    "Rê chuột lên hình để xem tên và chỗ; vật liệu, dã Cổ thì thấy bậc hiếm, mình đang có bao nhiêu, có phải vật phẩm giới hạn không và dùng luyện Cổ gì; dã thú thì thấy nó mạnh hay yếu hơn mình (theo {sims} trận đánh thử với Cổ và khí huyết hiện tại: thắng từ {easy} trận là yếu hơn, dưới {risky} trận là mạnh hơn), chỉ số và gợi ý đối phó (chạm vào thú trên điện thoại cũng thấy mạnh / yếu). Chạm vào hình là tự đi tới đó theo đường đỡ tốn sức nhất, tới nơi tự săn / nhặt. Rê chuột lên hình xem trước tốn bao nhiêu thể lực, qua mấy ô. Không đủ thể lực thì đi một đoạn rồi nghỉ. Tới đâu sương tan tới đó.",
    "Tới nơi thì tự săn (vào trận như gặp thú, vẫn chọn đánh hay chạy) hoặc bắt / nhặt, mỗi lần thêm {act} thể lực; đang đứng sẵn ở hình thì chạm là săn / nhặt ngay. Tới cửa sơn trại là vào trại ngay, đang trọng thương cũng vào được.",
    "Dấu ? nền sáng trên sương là nơi gần nhất mình chưa tới. Chạm (hoặc rê chuột) vào dấu để nghe lời đồn về nơi ấy. Không có đường đi thẳng: phải tự bước từng chặng trong sương tới đó. Tới gần nơi ấy hoặc nhặt được đồ ở đó là xong, dấu ? mất hẳn.",
    "Dọc đường có thể gặp Cổ Sư qua đường: bắt chuyện thì người ấy chỉ một chỗ mình chưa tới, hay có đồ hợp tu vi. Quanh chỗ đó tan sương, có thẻ ghi địa hình, đồ và thú hay gặp và quãng đường; chạm vào thẻ để đi. Tới gần thì dấu mất, rồi mới có thể được chỉ chỗ khác.",
    "Dã Cổ và vật liệu từ bậc Hiếm trở lên là vật phẩm giới hạn: mỗi {window} giờ mới đổi một lần, đứng chờ không ra thêm. Ai tới trước được trước.",
    "Chỉ hiện những con mình lấy được: chỗ chưa đủ chuyển, thú mạnh hơn mình quá một chuyển hay dã Cổ cao chuyển hơn mình thì không hiện. Độ mạnh của thú theo chuyển của mình: phần lớn ngang chuyển, có con yếu hơn một chuyển, thỉnh thoảng gặp con mạnh hơn một chuyển.",
    "Hình có quầng sát khí đỏ là thú mạnh: nhãn ghi số chuyển là hơn mình một chuyển, vương miện ♛ là thú vương. Thú vương khí huyết gấp {kingHp}, công gấp {kingAtk} con thường, trong người có một hai dã Cổ trợ chiến, thưởng gấp {kingReward}; hạ rồi thì chờ khung {window} giờ sau. Nó cũng là thú dữ, thấy là đuổi: chưa đủ sức thì tránh xa.",
  ] },
  "ten-id": { title: "Tên và ID", body: [
    "Tên hiện dạng Tên#ID. ID là 6 chữ số do game tự cấp cho tài khoản, không ai trùng và không đổi được.",
    "Đổi tên lúc nào cũng được, miễn phí. Nhiều người có thể trùng tên, ID mới phân biệt ai là ai.",
    "Đổi tên không ảnh hưởng tổ đội, xếp hạng hay tên đăng nhập. Cần quản trị giúp thì gửi kèm ID.",
  ] },
  "hieu-ung": { title: "Hiệu ứng", body: [
    "Đổi độ đẹp của bản đồ, trận đánh, không khiếu, luyện hóa và hợp luyện. Chỉ là hình ảnh: không đổi sức mạnh, tỉ lệ hay đồ rơi, không tốn gì.",
    "Tự chỉnh: bắt đầu ở mức Đầy đủ, máy chạy dưới {fps} hình mỗi giây một lúc thì tự hạ một mức. Tự tay chọn mức nào thì giữ mức đó.",
    "Nhẹ hoặc Tắt đỡ nóng máy và đỡ tốn pin. Lựa chọn nhớ theo máy, đổi máy thì chọn lại.",
    "Tiếng trận: chọn Tắt, Nhỏ, Vừa hoặc To. Chỉ chỉnh tiếng đánh. Nhạc nền và nhạc sân đấu chỉnh ở nút nhạc.",
    "Ngày đêm và bóng mây trên bản đồ là của game, chỉ để ngắm: đêm xuống thú và Cổ vẫn ra như ban ngày.",
  ], canon: "Tuyết Lôi sơn có tuyết và sấm sét, Hỏa Thán sơn là núi lửa ngủ, Tụ Vũ sơn mưa như trút, Bạch Cốt sơn là núi xương trắng." },
  npc: { title: "Người trên đường", body: [
    "Ngoài sơn trại có người đứng chờ: tuần tra các gia tộc, phàm nhân bẫy chim, săn thú, hái thuốc. Chạm vào người đó để đi tới, đứng cạnh thì nói chuyện được.",
    "Mỗi người nhờ mỗi ngày {perDay} việc: săn thú hoặc mang đồ tới. Làm xong quay lại trả thì nhận nguyên thạch; tuần tra gia tộc trả thêm cống hiến.",
    "Tuần tra chỉ giao việc cho người cùng nhà còn ở gia tộc, người ngoài chỉ được chào. Mỗi ngày một tuần tra ra Dốc Liên Minh treo thưởng chung săn Điện Lang cho cả ba nhà.",
    "A Thảo đi khắp các vùng gần trại, Vương lão hán lúc có lúc không: cứ {roamH} giờ họ đổi chỗ. Còn sương thì không thấy ai; việc đang nhận vẫn có dấu trên sương.",
    "Qua ngày mới thì việc chưa trả bị bỏ, ai cũng nhờ việc mới.",
  ], canon: "Thanh Mao sơn có ba nhà Cổ Nguyệt, Bạch, Hùng, hay hội họp ở một con dốc; Vương lão hán là thợ săn phàm nhân ở sơn trại Cổ Nguyệt." },
  "hang-ngay": { title: "Việc hằng ngày", body: [
    "Mỗi ngày chấp sự giao {count} việc. Xong việc nào nhận việc đó ở sơn trại: {stones} nguyên thạch × chuyển và {contrib} cống hiến.",
    "Xong cả {count} việc thì mở rương: {chestStones} nguyên thạch × chuyển, {chestContrib} cống hiến và {chestMats} vật liệu, có lúc ra vật liệu hiếm.",
    "Qua ngày mới thì giao bộ việc mới, việc cũ chưa nhận thưởng bị bỏ.",
  ] },
  "ren-luyen": { title: "Rèn luyện", body: [
    "Chọn một bài tập trong sơn trại: tốn {stamina} thể lực, tập {minutes} phút. Xong bài thì chỉ số đó tăng thêm một chút, ngẫu nhiên mỗi lần.",
    "Mỗi chuyển có trần riêng cho từng chỉ số; chạm trần thì phải lên chuyển mới tập tiếp được.",
    "Đổi sang việc khác giữa chừng thì bài đang tập bị bỏ, không hoàn thể lực. Đang tập thì phải dừng mới ra khỏi sơn trại được.",
  ] },
  pvp: { title: "Thiện ác · Truy nã", body: [
    "Chủ động đánh người không bị truy nã thì thêm {attack} ma tâm, hạ được thêm {kill}. Giết người cùng gia tộc thì bị trục xuất ngay.",
    "Từ {wanted} ma tâm thì bị Thiết gia truy nã, không vào được Thiết gia thành; tiền thưởng tăng theo ma tâm. Tới {expel} thì bị trục xuất thành ma đạo, đồ trong nhà mất hết, không quay đầu được.",
    "Muốn săn kẻ bị truy nã thì nhận lệnh ở Thiết gia thành. Mỗi người chỉ lĩnh thưởng một lần mỗi ngày.",
    "Sơn trại và các thành là chỗ an toàn. Chênh từ {gap} chuyển thì không đánh nhau được, trừ khi kẻ thấp hơn đang bị truy nã. Thua thì được miễn đánh {shield} phút.",
  ], canon: "Thiết gia ở Nam Cương chuyên truy bắt ma đạo; Thiết Huyết Lãnh là thần bổ của Thiết gia." },
} satisfies Record<string, HelpText>;

export type HelpId = keyof typeof HELP;

/** Cảnh hướng dẫn lần đầu (chạm để tiếp). Khóa = id lưu trong Progress.seenHelp. */
export const FIRST_SCENES: Record<string, SceneLine[]> = {
  npc: [
    { who: "ke", text: "Ngoài trại không chỉ có thú dữ: tuần tra, thợ săn, người hái thuốc cũng vào núi." },
    { who: "ke", text: "Đứng cạnh thì họ nhờ việc. Làm xong quay lại, họ trả công." },
  ],
  "do-thach": [
    { who: "ke", text: "Thương đoàn dựng một lều xám lớn: sòng đổ thạch." },
    { who: "ke", text: "Cổ đói hay tự bọc mình vào đá. Mở ra mới biết sống, chết hay đá đặc." },
    { who: "ke", text: "Chín phần mười là đá đặc. Chơi được thì chịu được." },
  ],
  "tam-vuong": [
    { who: "ke", text: "Trên Tam Xoa sơn có ba cột đá: truyền thừa ma đạo của ba vương ngũ chuyển." },
    { who: "ke", text: "Cột vàng đấu bầy chó, cột lam đấu luyện Cổ, cột đỏ diệt Hồng Đản nhân." },
    { who: "ke", text: "Mỗi cột trăm vòng. Ai qua vòng cuối đầu tiên trong mùa thì lấy chân truyền." },
  ],
  tide: [
    { who: "lao", text: "Điện Lang dày đặc quanh núi là lang triều sắp tới." },
    { who: "lao", text: "Diệt sói giữ tường làng, góp công trạng đổi đồ." },
    { who: "lao", text: "Lôi Quan Lang mà lọt vào thì làng tan hoang." },
  ],
  lair: [
    { who: "ke", text: "Bầy thú lớn sinh ra thú vương; trong người nó có dã Cổ cộng sinh." },
    { who: "ke", text: "Phá từng tầng mới tới hang thú vương. Rút lui vẫn giữ được đồ đã nhặt." },
  ],
  "danh-luot": [
    { who: "ke", text: "Nhìn chữ trên đầu thú: đó là việc nó sắp làm." },
    { who: "ke", text: "Đòn nặng thì trói chân để ngắt, hoặc bấm Thủ thế để đỡ." },
    { who: "ke", text: "Ngắt hay đỡ trúng thì nó lộ sơ hở. Lúc đó hãy tung sát chiêu." },
  ],
  "ban-co": [
    { who: "ke", text: "Thú sắp làm gì đều hiện trên sân. Ngươi xếp việc trước, rồi hai bên cùng ra tay." },
    { who: "ke", text: "Chạm ô để đi, chạm thẻ rồi chọn ô để đánh. Vùng đỏ là chỗ thú sắp vồ." },
    { who: "ke", text: "Hai bên đi khắp sân được. Đợi thú thu mình nhắm xong rồi hãy rời vùng đỏ." },
  ],
  "ne-don": [
    { who: "ke", text: "Kéo tay trên sân để chạy. Đứng yên thì tự thôi động Cổ." },
    { who: "ke", text: "Vệt đỏ là đường thú sắp lao. Bước ra khỏi đó trước khi nó đậm hẳn." },
    { who: "ke", text: "Đánh lúc thú choáng thì đau hơn hẳn. Áp sát cũng vậy, nhưng khó né." },
  ],
  "di-theo-o": [
    { who: "ke", text: "Chạm ô kề bên để bước, chạm ô xa để xem đường." },
    { who: "ke", text: "Mình bước một bước, thú quanh đó cũng bước một bước." },
    { who: "ke", text: "Ô đỏ là chỗ thú dữ sắp vồ tới. Tránh đi, hoặc bước vào mà đánh." },
  ],
  inherit: [
    { who: "ke", text: "Cổ Sư trước khi chết thường để lại truyền thừa, ải nọ nối ải kia." },
    { who: "ke", text: "Có truyền thừa là cạm bẫy ma đạo. Chết trong đó thì mất sạch đồ mang theo." },
  ],
};
