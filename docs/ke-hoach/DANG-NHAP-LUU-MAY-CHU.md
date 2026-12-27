# Đăng nhập Google / Discord và lưu ván chơi lên máy chủ

Lập 2026-12-27 [A]. **Trạng thái: người chơi đã chốt câu 2–6 ở mục 2 (2026-12-27); câu 1 đã có địa chỉ; còn chờ câu 7. Code bước 3–5 đã xong (2026-12-27), thử với máy chủ giả. SQL đã chạy và đã kiểm RLS trên dự án mới `oyokaiiokbbapyrjzbut`. Chưa bật Google / Discord nên chưa đẩy lên.**

> **Đổi hướng 2026-12-27 (người chơi):** đăng nhập bằng **tên + mật khẩu**, có thêm nút **Google** và **Discord** như bên dưới; phần bảng `saves`, RLS và đồng bộ giữ nguyên.
> - **Bắt buộc đăng nhập**, thay câu 2 ở mục 2 và ý "không đăng nhập vẫn chơi" ở mục 1.
> - Tên ghép thành địa chỉ nội bộ `<tên>@co-chan-nhan-game.pages.dev` (`src/game/account.ts`) vì Supabase cần email; không gửi thư.
> - Supabase phải: bật Email provider, **tắt Confirm email**, đặt Minimum password length = 8.
> - Không có email thật nên không tự lấy lại mật khẩu được; quản trị đặt lại giúp trong Supabase.

## 1. Mục tiêu

- Đăng nhập bằng Google hoặc Discord. Không có mật khẩu riêng.
- Đổi máy, xoá trình duyệt vẫn còn nhân vật.
- Không đăng nhập vẫn chơi như hiện nay. Mất mạng vẫn chơi được, có mạng thì gửi sau.
- Không bao giờ tự ghi đè một ván đang chơi mà không hỏi.

**Không làm trong đợt này:** chống gian lận, đấu giá / tổ đội / xếp hạng chung, đăng nhập bằng email, gộp hai tài khoản khác email.

Ván chơi vẫn do trình duyệt tính rồi gửi lên, nên người chơi sửa được save của chính mình. RLS chỉ ngăn đọc và ghi save của **người khác**. Vì vậy không dùng số liệu trong `saves` làm căn cứ cho xếp hạng hay giao dịch chung.

## 2. Các câu người chơi chốt

| # | Câu hỏi | Đề xuất / đã chốt |
|---|---|---|
| 1 | Địa chỉ game chính thức là gì? (cần để khai báo đăng nhập) | **Đã chốt:** `https://co-chan-nhan-game.pages.dev/`. Save ở trang GitHub Pages cũ không tự đi theo |
| 2 | Có bắt buộc đăng nhập không? | **Đã chốt:** không |
| 3 | Hai máy có hai ván khác nhau thì sao? | **Đã chốt:** hiện hai ván cạnh nhau cho chọn, ván bị bỏ được cất một bản trên máy |
| 4 | Đăng xuất thì ván trên máy còn không? | **Đã chốt:** còn, có dòng nhắc nếu dùng máy chung |
| 5 | Bao lâu gửi lên một lần? | **Đã chốt:** 5 phút, cộng lúc rời trang |
| 6 | Xoá tài khoản | **Đã chốt:** đợt đầu người chơi nhắn, quản trị xoá trong Supabase. Nút tự xoá làm sau |
| 7 | Ai giữ tài khoản Supabase, Google Cloud, Discord Developer? | *Chờ trả lời.* Một người, bật xác thực hai lớp |

## 3. Hiện trạng liên quan

- Ván chơi nằm ở `localStorage["ccn-save-v1"]`, lưu mỗi 10 giây và lúc ẩn trang (`useGameLoop` trong `MainScreen.tsx`).
- `gameStore.ts` nạp save ngay khi mở trang và tính luôn tiến trình vắng mặt từ `lastSaved`.
- `loadSave()` nâng cấp save cũ; `dropOldSave()` bỏ save khác `SAVE_EPOCH`.
- `supabase.ts` gọi REST bằng khoá công khai, chưa biết người dùng là ai. Đang dùng cho thông báo.
- Cỡ save đo được: nhân vật mới khoảng 3 KB. Chưa đo nhân vật chơi lâu; bước 0 phải đo.

## 4. Cơ sở dữ liệu

File chạy thật: `docs/supabase-saves.sql`. Mỗi tài khoản một dòng.

```sql
begin;

create table public.saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       json,                      -- cả SaveData; null = đã xoá nhân vật
  rev        bigint not null default 1, -- tăng 1 mỗi lần ghi, dùng để phát hiện máy khác đã ghi
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint saves_size  check (data is null or octet_length(data::text) <= 262144),
  constraint saves_shape check (data is null or coalesce(
    json_typeof(data -> 'character') = 'object' and json_typeof(data -> 'progress') = 'object', false))
);

-- rev và giờ do máy chủ đặt; bản game cũ không được ghi đè save của đợt chơi mới
create function public.saves_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.rev := 1;
    new.created_at := now();
  else
    if new.data is not null
       and coalesce((new.data ->> 'epoch')::int, 0) < coalesce((old.data ->> 'epoch')::int, 0) then
      raise exception 'epoch_cu';
    end if;
    new.rev := old.rev + 1;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger saves_stamp before insert or update on public.saves
  for each row execute function public.saves_stamp();

alter table public.saves enable row level security;

create policy "Doc save cua minh" on public.saves for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Tao save cua minh" on public.saves for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Sua save cua minh" on public.saves for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Quyền theo cột: người chơi không tự sửa được rev, giờ, user_id. Không ai có quyền xoá dòng.
revoke all on public.saves from anon, authenticated;
grant select on public.saves to authenticated;
grant insert (user_id, data), update (data) on public.saves to authenticated;

commit;
```

- Dùng `json` thay `jsonb` vì `jsonb` đảo thứ tự khoá, có thể làm đổi thứ tự túi đồ.
- 256 KB là trần tự đặt để chặn dữ liệu rác, chỉnh lại sau khi đo ở bước 0.
- `user_id` là khoá chính nên đã có chỉ mục cho RLS.

**Ghi có kiểm tra phiên bản:** `PATCH /saves?user_id=eq.<id>&rev=eq.<rev đã biết>`. Trả về một dòng là ghi được; trả về rỗng là máy khác đã ghi trước, chuyển sang xử lý xung đột. Hai máy gửi cùng lúc thì chỉ một máy ghi được. Lần đầu dùng `INSERT`; báo trùng khoá cũng coi là xung đột.

**Xoá nhân vật:** ghi `data = null` thay vì xoá dòng, để máy khác biết là đã xoá và không gửi nhân vật cũ lên lại.

### Kiểm tra RLS (bắt buộc trước khi mở)

Dùng hai tài khoản thử A và B, gọi REST bằng token của từng người:

| Thử | Kết quả phải có |
|---|---|
| Không đăng nhập, đọc `saves` | Bị từ chối quyền |
| A đọc không kèm bộ lọc | Chỉ thấy dòng của A |
| A đọc hoặc sửa dòng của B | Rỗng, dòng của B không đổi |
| A tạo dòng với `user_id` của B | Bị RLS từ chối |
| A sửa `rev`, `updated_at`, `user_id` | Bị từ chối quyền |
| A xoá dòng của mình | Bị từ chối quyền |
| A ghi với `rev` cũ | Rỗng, dữ liệu không đổi |
| A ghi `epoch` thấp hơn, hoặc quá 256 KB | Báo lỗi |

Chạy thêm Security Advisor trong Supabase, không còn cảnh báo cho bảng `saves`.

## 5. Cài đặt dịch vụ (người chơi làm, [A] hướng dẫn từng màn)

1. **Supabase › Auth › URL Configuration:** Site URL là `https://co-chan-nhan-game.pages.dev/`. Redirect URLs: đúng địa chỉ đó và `http://localhost:5173/**`.
2. **Google Cloud:** tạo OAuth client loại *Web application*. Origin là địa chỉ game; redirect URI là `https://<mã dự án>.supabase.co/auth/v1/callback`. Chỉ dùng quyền `openid`, email, hồ sơ. Đưa ứng dụng ra khỏi chế độ thử để ai cũng đăng nhập được.
3. **Discord Developer Portal:** tạo ứng dụng, thêm cùng redirect URI ở mục OAuth2.
4. **Supabase › Auth › Providers:** bật Google và Discord, dán Client ID / Secret. Tắt đăng ký bằng email.
5. Secret **chỉ** dán vào Supabase. Không đưa vào repo, `.env` hay GitHub Secrets. Game vẫn chỉ dùng hai biến đang có.

Lưu ý:
- Chưa có tên miền riêng cho Supabase thì màn đăng nhập Google hiện `<mã dự án>.supabase.co` thay vì tên game.
- Hai cách đăng nhập cùng email được Supabase gộp thành một tài khoản; khác email là hai tài khoản riêng.
- Cần một trang chính sách riêng tư ngắn: lưu gì (email, tên hiển thị, ván chơi), để làm gì, cách yêu cầu xoá.
- Gói miễn phí: 500 MB dữ liệu, 5 GB tải về mỗi tháng, dự án tự tạm dừng sau khoảng một tuần ít hoạt động. Save 30 KB (ước lượng) thì đủ cho hơn mười nghìn người.

## 6. Phần trong game

### Thư viện
Thêm `@supabase/supabase-js`, chỉ tải khi đã có phiên, vừa quay về từ trang đăng nhập, hoặc bấm đăng nhập. Không tự viết phần OAuth. Bật `flowType: "pkce"`: mã trả về nằm ở `?code=`, không đụng `#debug` đang dùng.

### File

| File | Việc |
|---|---|
| `src/game/cloudSync.ts` (mới) | Hàm thuần `decideSync(...)`, không gọi mạng, có test |
| `src/game/cloud.ts` (mới) | Đăng nhập, đăng xuất, đọc / ghi `saves`, hẹn giờ gửi |
| `src/game/save.ts` | Thêm đọc / ghi chuỗi save thô và cất bản sao. Không đổi khoá `ccn-save-v1` |
| `src/game/gameStore.ts` | Cho nạp lại save sau khi tải về; `resetGame` báo cả máy chủ |
| `src/App.tsx` | Chờ kiểm tra máy chủ trước khi vào game; nút DEV "Xoá save" xoá cả bản máy chủ |
| `src/screens/AccountPanel.tsx` (mới) | Nút đăng nhập, tên, lần lưu gần nhất, "Lưu ngay", đăng xuất |
| `src/screens/SaveConflict.tsx` (mới) | Hộp chọn một trong hai ván |
| `TitleScreen.tsx`, `CharacterTab.tsx` | Chỗ đặt `AccountPanel` ("Đã có nhân vật? Đăng nhập" và mục Cài đặt) |
| `src/data/helpTexts.ts` | `HelpTip` cho lưu máy chủ; số phút lấy từ hằng số |
| `public/sw.js` | Không lưu cache địa chỉ có `?code=` |
| `tests/cloud.test.ts` (mới) | Test ở mục 7 |

Không thêm trường nào vào `Progress`, nên save cũ không phải chuyển đổi.

### Dấu đồng bộ trên máy
Khoá mới `ccn-cloud-v1`: `{ user, rev, savedAt, pending }`.
- `savedAt`: `lastSaved` của bản gửi thành công gần nhất.
- `pending`: `lastSaved` của bản vừa gửi mà chưa nhận trả lời. Trang bị đóng giữa chừng thì lần sau nhận ra bản trên máy chủ là của chính mình, không báo xung đột nhầm.

### Quyết định khi mở game hoặc vừa đăng nhập

| Trên máy | Máy chủ | Làm gì |
|---|---|---|
| Không có | Không có | Tạo nhân vật như thường |
| Không có | Có | Tải về |
| Có, chưa thuộc tài khoản nào | Không có | Gửi lên |
| Có, chưa thuộc tài khoản nào | Có | **Hỏi** |
| Có, thuộc tài khoản khác | Bất kỳ | **Hỏi** |
| Có, cùng tài khoản | Cùng `rev`, hoặc khớp `pending` | Dùng bản trên máy, gửi lên |
| Có, chưa chơi thêm từ lần gửi cuối | `rev` mới hơn | Tải về |
| Có, đã chơi thêm | `rev` mới hơn | **Hỏi** |
| Có, cùng tài khoản | Đã xoá nhân vật (`data = null`, `rev` mới hơn) | **Hỏi**: xoá theo, hay giữ và gửi lên |
| Bất kỳ | Thuộc `SAVE_EPOCH` cũ | Coi như không có ván, vẫn ghi theo `rev` hiện tại |

"Chưa chơi thêm" cho lệch tối đa 15 giây (tự đặt), vì lúc rời trang game có thể lưu thêm một lần sau khi gửi.

Hộp hỏi hiện cho mỗi ván: tên, cảnh giới, nguyên thạch, giờ lưu. Không chọn sẵn, không đóng được bằng cách bấm ra ngoài. Ván bị bỏ cất vào `ccn-save-v1-truoc-dong-bo`.

### Tải về
Ghi nguyên chuỗi vào `ccn-save-v1` rồi chạy lại đúng đường nạp hiện có (`dropOldSave` → `loadSave` → tính vắng mặt). Nhờ vậy không có đường nâng cấp save thứ hai. Phải giữ nguyên `lastSaved` để thời gian vắng mặt tính đúng, và không cho vòng lưu 10 giây chạy trước khi tải xong.

Chờ máy chủ tối đa 4 giây (tự đặt). Quá thì vào chơi bằng bản trên máy, kiểm tra lại sau. Máy chưa có ván nào thì báo lỗi và cho thử lại, không mở màn tạo nhân vật như thể chưa từng chơi.

### Gửi lên
- Mỗi 5 phút nếu có thay đổi, lúc ẩn trang, sau khi tạo nhân vật, khi bấm "Lưu ngay", trước khi đăng xuất.
- Lúc ẩn trang gửi kèm `keepalive`; trình duyệt giới hạn khoảng 64 KB, save lớn hơn thì bỏ cờ này.
- Mỗi lúc chỉ một lần gửi. Lỗi mạng thì giãn dần 1, 2, 4… tối đa 30 phút.
- Gặp xung đột thì ngừng gửi và hiện hộp chọn, không thử lại mù.
- Quay lại tab thì chỉ hỏi `rev`, không tải cả save.

### Đăng nhập và phiên
- Gọi `persist()` trước khi rời sang Google / Discord. Quay về thì xoá `?code=` khỏi thanh địa chỉ, giữ tham số khác.
- Người chơi bấm huỷ hoặc có lỗi: về game, báo một dòng, ván trên máy không đổi.
- Phiên hết hạn: vẫn chơi, hiện "Cần đăng nhập lại để lưu lên máy chủ".
- Google chặn đăng nhập trong trình duyệt nhúng (mở link từ Zalo, Facebook…): hướng dẫn mở bằng Chrome / Safari.

## 7. Các bước làm

| Bước | Việc | Xong khi |
|---|---|---|
| 0 | Chốt câu 7 ở mục 2; đo cỡ save của nhân vật chơi lâu | Có câu trả lời, trần 256 KB còn hợp lý |
| 1 | Chạy SQL ở **dự án Supabase thử**, kiểm RLS | Bảng ở mục 4 đạt hết |
| 2 | Bật Google / Discord cho dự án thử | Đăng nhập được ở localhost |
| 3 | `cloudSync.ts` và test | Mỗi dòng bảng quyết định có một test |
| 4 | `cloud.ts`, nối vào nạp / lưu / xoá | Test giả lập mạng qua hết |
| 5 | Giao diện, hướng dẫn, trang riêng tư | Khung 390×844 không vỡ, không lỗi console |
| 6 | Thử tay theo danh sách dưới | Đạt hết |
| 7 | SQL và provider ở dự án thật, rồi mới đẩy code | Hai tài khoản thật đăng nhập và lưu được |

Trước bước 4, [A] nhận việc trong `BANG-VIEC.md` vì có sửa `save.ts` (file nóng).

**Test tự động:** từng dòng bảng quyết định; mất trả lời giữa chừng rồi mở lại; hai máy cùng gửi; save cũ thiếu trường tải từ máy chủ; `SAVE_EPOCH` cũ; tải về vẫn đúng thời gian vắng mặt và chỉ tính một lần; localStorage bị chặn; máy chủ lỗi thì ván trên máy còn nguyên.

**Thử tay:**
- Chrome máy tính, Chrome Android, Safari iPhone, và bản cài ra màn hình chính. Bản cài trên iPhone là chỗ rủi ro nhất vì đăng nhập phải rời khỏi app rồi quay lại.
- Chơi máy A, mở máy B, chơi cả hai, quay lại A: phải hiện hộp chọn.
- Tắt mạng 10 phút rồi bật lại. Huỷ đăng nhập giữa chừng. Đổi sang tài khoản khác trên cùng máy. Xoá nhân vật ở một máy.

## 8. Rủi ro

| Rủi ro | Cách giảm |
|---|---|
| Ghi đè mất ván | Kiểm `rev`, hỏi người chơi, cất bản bị bỏ trên máy |
| Mã độc trong trang lấy được phiên (token nằm ở `localStorage`) | Không chèn HTML từ người chơi khác, hạn chế script ngoài. Trang GitHub Pages khác của cùng chủ dùng chung `localStorage`; tên miền riêng tránh được |
| Tổ đội, truyền thừa, xếp hạng không theo sang máy mới | Chúng nằm ở `ccn-world-v2` và mã máy `ccn-device`, không nằm trong save. Ghi rõ trong hướng dẫn; chuyển lên máy chủ là đợt sau |
| Bảng debug mở bằng `#debug` làm ra save bất thường | Chấp nhận, vì save chưa dùng cho việc chung |
| Supabase tạm dừng hoặc hết hạn mức | Game vẫn chạy bằng bản trên máy; nâng gói khi đông |

**Quay lui:** hoàn lại commit và đẩy lại. Khoá save không đổi nên người chơi tiếp tục bằng bản trên máy; bảng `saves` để nguyên.

## 9. Đợt sau (không thuộc kế hoạch này)

1. Mã người chơi theo tài khoản thay `ccn-device`, rồi đưa tổ đội và xếp hạng lên máy chủ.
2. Đấu giá, giao dịch: máy chủ tự tính và chốt, không đọc số từ `saves`.
3. Nút tự xoá tài khoản; nối thêm Google / Discord khác email.

## Nguồn

- Supabase: [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow) · [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) · [Google](https://supabase.com/docs/guides/auth/social-login/auth-google) · [Discord](https://supabase.com/docs/guides/auth/social-login/auth-discord) · [Gộp danh tính](https://supabase.com/docs/guides/auth/auth-identity-linking) · [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Tối ưu RLS](https://supabase.com/docs/guides/database/postgres/row-level-security-performance) · [Giá](https://supabase.com/pricing)
- Google: [Chặn đăng nhập trong trình duyệt nhúng](https://developers.googleblog.com/en/upcoming-security-changes-to-googles-oauth-20-authorization-endpoint-in-embedded-webviews/)
