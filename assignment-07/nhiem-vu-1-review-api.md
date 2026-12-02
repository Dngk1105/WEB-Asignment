# Nhiệm vụ 1 — Review Thiết kế Web API Hệ thống Quản lý Người dùng & Phân quyền (Nhóm 07)

> **Học phần:** IT4409 — Công nghệ Web và Dịch vụ trực tuyến (HUST)  
> **Sinh viên thực hiện:** Hà Tuấn Dũng — MSSV: `20235299`  
> **Đối tượng đánh giá:** Đặc tả API hệ thống quản lý user và phân quyền của Nhóm 07 (21 endpoint + cấu hình chung + cấu trúc dữ liệu + code frontend mẫu).

---

## 1. Bảng tổng hợp các vấn đề phát hiện

| Mã lỗi | Mức độ | Vị trí | Tóm tắt vấn đề |
| :--- | :--- | :--- | :--- |
| **REV-01** | **Nghiêm trọng** | Mục 1 (Phân quyền), Mục 4 (Frontend) | Tin tưởng header `X-User-Role` do client gửi từ `localStorage`; ẩn nút ở UI thay cho phân quyền thực sự ở backend; trả `401` thay vì `403`. |
| **REV-02** | **Nghiêm trọng** | `#6 PUT /api/user/update` | Lỗ hổng Mass Assignment & IDOR (`UPDATE users SET ? WHERE id = body.id`), cho phép sửa `role`, `is_active`, `password` và ghi đè `null` các trường thiếu. |
| **REV-03** | **Nghiêm trọng** | `#15 POST /api/addRoleToUser` | Leo thang đặc quyền: bất kỳ `manager` nào cũng gán được vai trò `Admin` (vi phạm BR-02); cho phép chèn trùng dòng vào `user_role`. |
| **REV-04** | **Nghiêm trọng** | Mục 2 (`User`), `#1`, `#3`, `#4`, `#10` | Trả về trường `password` (bcrypt hash) và `salt` trong JSON response. |
| **REV-05** | **Nghiêm trọng** | Mục 1, `#1`, `#2`, `#3`, `#4`, `#7` | Truyền `email`, `password` và `token` qua URL query string (`?email=...&password=...`, `?token=...`) thay vì `POST` body và header `Authorization: Bearer`. |
| **REV-06** | **Nghiêm trọng** | Mục 1 (Địa chỉ server), `#1`, Mục 4 | Sử dụng giao thức `http://iam-app.com/api/` không mã hóa thay vì `https://`. |
| **REV-07** | **Nghiêm trọng** | Mục 1 (CORS), `#6` | Cấu hình `Access-Control-Allow-Origin: *` đi kèm `Access-Control-Allow-Credentials: true` (trình duyệt từ chối), đồng thời bỏ `PUT`/`DELETE` để né CORS. |
| **REV-08** | **Nghiêm trọng** | Mục 1 (Đăng nhập) | Dùng song song biến session phía server (`req.session.currentUser`) và token, vi phạm ràng buộc **Stateless** của REST. |
| **REV-09** | **Nghiêm trọng** | `#1 GET /api/login` | Không giới hạn số lần đăng nhập sai (vi phạm BR-09), mở đường cho tấn công Brute-force; đồng thời lộ thông tin tài khoản (User Enumeration). |
| **REV-10** | **Nghiêm trọng** | `#5`, `#14` | Trả về chi tiết lỗi SQL (`ER_DUP_ENTRY`, `ER_ROW_IS_REFERENCED_2`), đường dẫn thư mục server (`/srv/iam-app/...`), stack trace và câu lệnh SQL thô trong HTTP `500`. |
| **REV-11** | **Nghiêm trọng** | `#4 GET /api/getUserById` | Lỗ hổng IDOR: mọi user đã đăng nhập đều có thể truyền `id` bất kỳ để đọc hồ sơ người khác. |
| **REV-12** | **Cao** | `#3 getAllUsers`, `#20 audit_logs` | Không phân trang cho danh sách lớn (~50.000 user và ~2.000.000 dòng log), gây quá tải bộ nhớ, nghẽn mạng và DoS. |
| **REV-13** | **Cao** | `#7 deleteUser`, `#17 permissions/delete` | Dùng `GET` cho thao tác xóa (thay đổi trạng thái tài nguyên), vi phạm tính an toàn (Safe) của HTTP GET và dễ bị CSRF. |
| **REV-14** | **Cao** | `#7 GET /api/deleteUser/5` | Xóa cứng bản ghi `users` và cho phép tự xóa chính mình (vi phạm BR-03, BR-04 và phá vỡ toàn vẹn nhật ký kiểm toán BR-08). |
| **REV-15** | **Cao** | `#14 DELETE /api/role/3` | Cho phép xóa vai trò đang được gán cho user hoặc vai trò mặc định (vi phạm BR-05, BR-06); khi lỗi FK lại trả `500` thay vì `409`. |
| **REV-16** | **Cao** | Mục 1 (Quy ước response), `#1`–`#21` | Mọi API đều trả về `HTTP 200` (kể cả khi lỗi) hoặc `500` cho lỗi nghiệp vụ/validation, không sử dụng `400`, `401`, `403`, `404`, `409`. |
| **REV-17** | **Cao** | Mục 2 (`User`), `#1`, `#14`, `#19` | Thiết kế `User.role` là chuỗi đơn trị (`"manager"`), mâu thuẫn với mô hình RBAC nhiều-nhiều (1 user có nhiều vai trò). |
| **REV-18** | **Cao** | `#17 GET /api/roles/3/users/5/permissions/delete/user_edit` | Sai hoàn toàn ngữ nghĩa RBAC: xóa quyền khỏi một *vai trò* thông qua URL gắn với một *người dùng* cụ thể. |
| **REV-19** | **Cao** | `#18 POST /api/Roles/getPermissions` | Dùng `POST` kèm body để thực hiện thao tác đọc dữ liệu (đáng lẽ là `GET`). |
| **REV-20** | **Trung bình** | Mục 2, `#1`–`#21` | Cấu trúc JSON response và quy ước đặt tên trường hoàn toàn bất nhất (`status`/`success`/`result`/`data`/`list`, `text/plain`, mảng trần; `ID`, `Email`, `user_name`, `fullName`, `RoleName`). |
| **REV-21** | **Trung bình** | Mục 2 (`User`) | Định dạng ngày giờ và boolean không thống nhất (`"21/10/2026 15:07"` vs Unix timestamp `1760947200`; `is_active: "1"` kiểu chuỗi). |
| **REV-22** | **Trung bình** | Mục 2 (`Role`), `#12`, `#18`, `#21` | Lưu danh sách quyền `perms` dạng chuỗi ghép dấu phẩy (`"user_view,user_add"`) và đặt tên quyền không nhất quán (`user_view`, `UserDelete`, `role-manage`, `viewLog`). |
| **REV-23** | **Trung bình** | `#3`–`#21` | URI chứa động từ (`getAllUsers`, `createUser`, `deleteUser`, `searchUser`, `addRoleToUser`), lẫn số ít/số nhiều (`/role/` vs `/users/`), đưa tham số lọc/phân trang vào path (`#9`). |
| **REV-24** | **Trung bình** | Danh sách API tổng thể | Thiếu nhiều chức năng bắt buộc: làm mới token (FR-01), đổi mật khẩu (FR-02), lọc/tìm kiếm/sắp xếp đầy đủ cho user (FR-03) và audit log (FR-09), xem người dùng theo vai trò (FR-07), kiểm tra độ mạnh mật khẩu (`"123"`). |
| **REV-25** | **Thấp** | Mục 4 (Code frontend mẫu) | Lưu `user`/`token` trong `localStorage`, không kiểm tra `res.ok`, xóa dòng trên UI kể cả khi API lỗi, dùng `alert()`. |
| **REV-26** | **Thấp** | Mục 1 & toàn bộ API | Thiếu đặc tả `Cache-Control` (ngăn cache dữ liệu nhạy cảm / cache danh mục quyền) và header hướng dẫn retry (`Retry-After`, `X-RateLimit-*`). |

---

## 2. Phân tích chi tiết từng vấn đề

### Nhóm mức độ: Nghiêm trọng

#### REV-01: Tin tưởng header `X-User-Role` từ client & kiểm tra quyền ở UI
- **Vị trí:** Mục 1 (*Phân quyền*), Mục 4 (*Code gọi API mẫu phía frontend*).
- **Mô tả:** Backend lấy vai trò từ `req.headers["x-user-role"]` do frontend đọc từ `localStorage` gửi lên; với user thường chỉ ẩn nút trên giao diện; khi từ chối quyền lại trả `res.status(401)`.
- **Nguyên tắc bị vi phạm:** Bảo mật phân quyền phía server (OWASP API1/API5 — Broken Function Level Authorization), nguyên tắc Never Trust Client Input, ngữ nghĩa HTTP Status (`401` vs `403`).
- **Hậu quả:** Bất kỳ người dùng hoặc kẻ tấn công nào chỉ cần sửa `localStorage` hoặc dùng `curl`/Postman gửi header `X-User-Role: admin` là chiếm toàn quyền quản trị.
- **Cách sửa:** Xác thực danh tính qua chữ ký JWT / Access Token ở header `Authorization: Bearer <token>`; backend tự truy vấn danh sách vai trò và quyền hiệu lực hiện tại của `userId` từ CSDL/cache (đáp ứng BR-07). Trả `401 Unauthorized` nếu chưa xác thực/token lỗi, và `403 Forbidden` nếu đã đăng nhập nhưng thiếu quyền.

#### REV-02: Lỗ hổng Mass Assignment & IDOR khi cập nhật user
- **Vị trí:** `#6 PUT /api/user/update`.
- **Mô tả:** Backend chạy `UPDATE users SET ? WHERE id = body.id` trực tiếp từ toàn bộ `body`, cho phép sửa mọi cột (`role`, `is_active`, `password`), lấy `id` từ body, và gán `null` cho các trường không gửi lên.
- **Nguyên tắc bị vi phạm:** OWASP API3 (Broken Object Property Level Authorization), nguyên tắc Least Privilege, ngữ nghĩa `PUT` vs `PATCH`.
- **Hậu quả:** User thường dùng API sửa hồ sơ có thể tự nâng `role` thành `"admin"` hoặc kích hoạt/khóa tài khoản người khác bằng cách đổi `body.id`; đồng thời cập nhật một phần làm mất dữ liệu các cột không gửi lên.
- **Cách sửa:** Tách riêng endpoint `PATCH /api/v1/me` (chỉ cho phép sửa `fullName`, `phone` của chính `req.user.id`) và `PATCH /api/v1/users/{userId}` (chỉ cho phép trường whitelist cho phép sửa bởi người có quyền `users:update`). Tuyệt đối không cho sửa `role` hay `password` qua endpoint cập nhật hồ sơ; chỉ cập nhật các trường có mặt trong payload (`PATCH`).

#### REV-03: Leo thang đặc quyền & trùng lặp khi gán vai trò
- **Vị trí:** `#15 POST /api/addRoleToUser`.
- **Mô tả:** Bất kỳ `manager` nào cũng gán được mọi role kể cả `Admin`; mỗi lần gọi lại chèn thêm một dòng mới vào `user_role`.
- **Nguyên tắc bị vi phạm:** Quy tắc nghiệp vụ BR-02 (*Không ai được gán cho người khác quyền mà bản thân mình không có*), tính toàn vẹn dữ liệu và tính idempotent.
- **Hậu quả:** Quản lý người dùng dễ dàng tự gán hoặc gán cho đồng phạm vai trò `Admin` để chiếm toàn bộ hệ thống; bảng `user_role` bị phình to với các bản ghi trùng lặp.
- **Cách sửa:** Kiểm tra tập quyền của vai trò sắp gán phải là tập con của tập quyền hiệu lực mà người thực hiện đang sở hữu (BR-02); đặt khóa chính/ràng buộc duy nhất `(user_id, role_id)` trong DB và trả `409 Conflict` (hoặc xử lý idempotent) nếu đã tồn tại.

#### REV-04: Làm lộ `password` hash và `salt` trong API response
- **Vị trí:** Mục 2 (*Cấu trúc dữ liệu User*), `#1 Đăng nhập`, `#3 Lấy tất cả user`, `#4 Lấy thông tin 1 user`, `#10 Tìm kiếm user`.
- **Mô tả:** Trả về trực tiếp trường `"password": "$2b$10$..."` và `"salt": "a9f3e1"` cho client.
- **Nguyên tắc bị vi phạm:** Bảo mật dữ liệu nhạy cảm (OWASP API3 — Excessive Data Exposure).
- **Hậu quả:** Kẻ tấn công thu thập được toàn bộ hash và salt của 50.000 người dùng (đặc biệt qua `#3`) để dò mật khẩu ngoại tuyến (offline cracking).
- **Cách sửa:** Tạo lớp DTO/Serializer ở backend để loại bỏ hoàn toàn `passwordHash`, `salt` và các trường nội bộ khỏi mọi response trả ra ngoài.

#### REV-05: Truyền thông tin nhạy cảm (`email`, `password`, `token`) qua URL query string
- **Vị trí:** Mục 1, `#1 GET /api/login`, `#2 GET /api/logout`, `#3`, `#4`, `#7` và Mục 4.
- **Mô tả:** Dùng `GET` cho đăng nhập với `email` và `password` nằm trên URL; truyền `token` qua `?token=...` ở mọi API.
- **Nguyên tắc bị vi phạm:** Bảo mật truyền tải (OWASP API2), ngữ nghĩa HTTP `GET` vs `POST`.
- **Hậu quả:** Mật khẩu và token bị lưu rõ trong lịch sử trình duyệt, access log của Nginx/Apache/CDN, proxy và header `Referer` khi điều hướng.
- **Cách sửa:** Đổi đăng nhập và đăng xuất sang `POST /api/v1/auth/login` và `POST /api/v1/auth/logout` với dữ liệu nhạy cảm nằm trong JSON request body; truyền Access Token qua HTTP header `Authorization: Bearer <token>`.

#### REV-06: Dùng HTTP không mã hóa (`http://`)
- **Vị trí:** Mục 1 (*Địa chỉ server*), `#1`, Mục 4 (*Frontend mẫu*).
- **Mô tả:** Địa chỉ API là `http://iam-app.com/api/`.
- **Nguyên tắc bị vi phạm:** Yêu cầu phi chức năng (*Chỉ dùng HTTPS*), bảo mật truyền tải TLS.
- **Hậu quả:** Mật khẩu, token và dữ liệu cá nhân bị nghe lén (MITM) trên mạng công cộng.
- **Cách sửa:** Bắt buộc dùng `https://api.iam.example.edu.vn/api/v1`, chuyển hướng HTTP sang HTTPS và bật `Strict-Transport-Security` (HSTS).

#### REV-07: Cấu hình CORS sai chuẩn và né CORS bằng cách đổi HTTP method
- **Vị trí:** Mục 1 (*CORS*), `#6 PUT /api/user/update`.
- **Mô tả:** Khai báo đồng thời `Access-Control-Allow-Origin: *` và `Access-Control-Allow-Credentials: true`; chỉ cho phép `GET, POST` nên nhóm chuyển `PUT`/`DELETE` sang `GET`/`POST`.
- **Nguyên tắc bị vi phạm:** Chuẩn W3C Fetch/CORS, nguyên tắc Uniform Interface của REST.
- **Hậu quả:** Trình duyệt chặn toàn bộ request có credentials khi `Allow-Origin` là `*`; mở cửa cho mọi website độc hại gọi API nếu bỏ credentials; làm méo mó hoàn toàn HTTP method.
- **Cách sửa:** Cấu hình whitelist origin cụ thể `Access-Control-Allow-Origin: https://admin.example.edu.vn`, kèm `Vary: Origin`, `Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS`, `Access-Control-Allow-Headers: Authorization, Content-Type, X-Request-Id` và xử lý chuẩn preflight `OPTIONS` (`204 No Content`).

#### REV-08: Dùng `req.session.currentUser` song song với token
- **Vị trí:** Mục 1 (*Đăng nhập*).
- **Mô tả:** Server lưu thông tin user vào session trên server (`req.session.currentUser`) sau khi login để các API sau nhận biết người gọi.
- **Nguyên tắc bị vi phạm:** Nguyên tắc **Stateless** của kiến trúc REST.
- **Hậu quả:** Khó mở rộng theo chiều ngang (horizontal scaling) giữa nhiều server, xung đột với cơ chế Bearer token và không đáp ứng được yêu cầu thu hồi quyền tức thì khi chỉ dựa vào session cũ.
- **Cách sửa:** Loại bỏ hoàn toàn `req.session`; mỗi request tự mang `Authorization: Bearer <JWT>` và server xác thực chữ ký + đối chiếu trạng thái tài khoản/quyền hiện tại từ CSDL/Redis.

#### REV-09: Không giới hạn đăng nhập sai & lộ lỗi User Enumeration
- **Vị trí:** `#1 GET /api/login`.
- **Mô tả:** Tài liệu ghi rõ *"Không giới hạn số lần đăng nhập để người dùng không bị phiền"* và trả 2 thông báo khác nhau: `"Email không tồn tại trong hệ thống"` vs `"Sai mật khẩu"`.
- **Nguyên tắc bị vi phạm:** Quy tắc nghiệp vụ BR-09 (*đăng nhập sai quá 5 lần trong 15 phút bị tạm chặn*), OWASP API2/API4.
- **Hậu quả:** Kẻ tấn công thoải mái dò email hợp lệ (User Enumeration) và chạy Brute-force mật khẩu không giới hạn.
- **Cách sửa:** Trả thông báo chung `"Email hoặc mật khẩu không chính xác."` với mã `401 Unauthorized` cho cả hai trường hợp; áp dụng khóa tạm thời 15 phút sau 5 lần sai liên tiếp và rate limit trả `429 Too Many Requests` kèm `Retry-After`.

#### REV-10: Lộ thông tin nội bộ (SQL, Stack Trace, Đường dẫn Server)
- **Vị trí:** `#5 Tạo user`, `#14 Xóa role`.
- **Mô tả:** Trả nguyên `ER_DUP_ENTRY`, `ER_ROW_IS_REFERENCED_2`, stack trace chứa `/srv/iam-app/node_modules/mysql/...` và câu lệnh SQL trong HTTP `500`.
- **Nguyên tắc bị vi phạm:** Yêu cầu phi chức năng (*không làm lộ thông tin nội bộ*), OWASP API8 (Security Misconfiguration).
- **Hậu quả:** Kẻ tấn công nắm được công nghệ (Node.js + MySQL), cấu trúc bảng/cột và đường dẫn hệ thống để khai thác sâu hơn.
- **Cách sửa:** Bắt các ngoại lệ CSDL ở tầng service/error-handler: map lỗi trùng email (`ER_DUP_ENTRY`) sang `409 Conflict` (`EMAIL_ALREADY_EXISTS`), map lỗi khóa ngoại sang `409 Conflict` (`ROLE_IN_USE`), ghi log chi tiết nội bộ kèm `traceId` và chỉ trả JSON lỗi sạch cho client.

#### REV-11: Lỗ hổng IDOR khi xem chi tiết người dùng
- **Vị trí:** `#4 GET /api/getUserById?id=5`.
- **Mô tả:** Mọi user đã đăng nhập đều gọi được API này với `id` bất kỳ do frontend truyền lên.
- **Nguyên tắc bị vi phạm:** OWASP API1 (Broken Object Level Authorization — BOLA/IDOR), phân quyền Thành viên (chỉ xem hồ sơ của chính mình).
- **Hậu quả:** Sinh viên/thành viên bình thường có thể quét `id=1, 2, 3...` để đọc toàn bộ dữ liệu cá nhân (và hash mật khẩu) của hiệu trưởng, quản trị viên.
- **Cách sửa:** Tách endpoint `GET /api/v1/me` (lấy `userId` từ token, không nhận `id` từ client) cho hồ sơ cá nhân; endpoint `GET /api/v1/users/{userId}` chỉ cho phép người có quyền `users:read`.

---

### Nhóm mức độ: Cao

#### REV-12: Không phân trang danh sách lớn (`users` & `audit_logs`)
- **Vị trí:** `#3 GET /api/getAllUsers` (~50.000 bản ghi), `#20 GET /api/audit_logs/` (~2.000.000 dòng).
- **Mô tả:** Trả toàn bộ bảng trong một response duy nhất.
- **Nguyên tắc bị vi phạm:** Yêu cầu phi chức năng (*Danh sách lớn phải phân trang*), hiệu năng và khả năng chịu tải (OWASP API4).
- **Hậu quả:** Tràn RAM server, timeout truy vấn, trình duyệt treo khi parse JSON hàng trăm MB.
- **Cách sửa:** Bắt buộc phân trang qua query (`?page=1&limit=20`, giới hạn `limit <= 100`) cho `/users` và hỗ trợ cursor pagination cho `/audit-logs`.

#### REV-13: Dùng `GET` để thực hiện thao tác xóa
- **Vị trí:** `#7 GET /api/deleteUser/5`, `#17 GET /api/roles/3/users/5/permissions/delete/user_edit`.
- **Mô tả:** Thao tác xóa tài nguyên sử dụng HTTP `GET`.
- **Nguyên tắc bị vi phạm:** Ngữ nghĩa HTTP `GET` phải Safe & Idempotent (Uniform Interface).
- **Hậu quả:** Trình thu thập dữ liệu, chức năng prefetch của trình duyệt hoặc thẻ `<img src="...">` (CSRF) có thể vô tình kích hoạt lệnh xóa dữ liệu.
- **Cách sửa:** Sử dụng `DELETE /api/v1/users/{userId}` và kiểm tra xác thực qua `Authorization: Bearer`.

#### REV-14: Xóa cứng user và cho phép tự xóa chính mình
- **Vị trí:** `#7 GET /api/deleteUser/5`.
- **Mô tả:** Xóa vật lý bản ghi khỏi bảng `users` và cho phép xóa chính mình.
- **Nguyên tắc bị vi phạm:** BR-03 (*Không được tự xóa, tự khóa tài khoản của mình*), BR-04 (*Luôn còn ít nhất 1 quản trị viên tối cao hoạt động*), BR-08 (*Ghi nhật ký kiểm toán*).
- **Hậu quả:** Quản trị viên duy nhất tự xóa mình làm hệ thống mất quyền quản trị; xóa cứng làm đứt gãy khóa ngoại hoặc mất vết người thực hiện trong `audit_logs`.
- **Cách sửa:** Áp dụng xóa mềm (`deletedAt`, `status = "deleted"`), chặn tự xóa (`403`/`409 SELF_ACTION_FORBIDDEN`), chặn xóa quản trị viên tối cao cuối cùng (`409 LAST_SUPER_ADMIN`) và ghi log bắt buộc.

#### REV-15: Xóa vai trò đang sử dụng hoặc vai trò mặc định
- **Vị trí:** `#14 DELETE /api/role/3`.
- **Mô tả:** Xóa luôn role kể cả khi có user đang dùng (hoặc văng lỗi `500` FK), không phân biệt vai trò mặc định.
- **Nguyên tắc bị vi phạm:** BR-05 (*Không xóa/sửa tập quyền vai trò mặc định*), BR-06 (*Không xóa vai trò đang gán cho user*).
- **Hậu quả:** User trỏ vào role không tồn tại gây lỗi phân quyền hoặc sập hệ thống; mất các vai trò nền tảng của IAM Portal.
- **Cách sửa:** Kiểm tra `role.isSystem === true` -> trả `403`/`409 SYSTEM_ROLE_IMMUTABLE`; kiểm tra số lượng user đang gán `> 0` -> trả `409 Conflict` (`ROLE_IN_USE`).

#### REV-16: Lạm dụng `HTTP 200` cho mọi kết quả và `HTTP 500` cho lỗi nghiệp vụ
- **Vị trí:** Mục 1 (*Quy ước response*), `#1`, `#4`, `#5`, `#6`, `#14`.
- **Mô tả:** Mọi lỗi đăng nhập, không tìm thấy user đều trả `HTTP 200` kèm `success: false`; lỗi thiếu trường hoặc trùng email lại trả `HTTP 500`.
- **Nguyên tắc bị vi phạm:** REST Uniform Interface & chuẩn mã trạng thái HTTP (`2xx`, `4xx`, `5xx`).
- **Hậu quả:** Công cụ giám sát, cache, gateway và frontend không phân biệt được lỗi client (`4xx`) với sự cố server (`5xx`).
- **Cách sửa:** Dùng đúng mã trạng thái: `200`/`201`/`204` cho thành công; `400`/`422` cho dữ liệu đầu vào sai; `401` cho lỗi xác thực; `403` cho thiếu quyền; `404` cho không tìm thấy; `409` cho xung đột nghiệp vụ; `429` cho giới hạn tần suất; `500` chỉ cho lỗi hệ thống không mong muốn.

#### REV-17: Mô hình `User.role` đơn trị trái với RBAC nhiều-nhiều
- **Vị trí:** Mục 2 (`User`), `#1`, `#14`, `#19` (`Response: 200 "manager"`).
- **Mô tả:** Mỗi user chỉ lưu một chuỗi `role: "manager"`, trong khi đề bài quy định 1 user có nhiều vai trò.
- **Nguyên tắc bị vi phạm:** Mô hình nghiệp vụ RBAC N-N.
- **Hậu quả:** Không thể gán đồng thời nhiều vai trò (ví dụ vừa `USER_MANAGER` vừa `AUDITOR`), dữ liệu giữa bảng `users` và `user_role` mâu thuẫn nhau.
- **Cách sửa:** Loại bỏ cột `role` đơn lẻ trên `User`; quản lý quan hệ N-N qua `UserRole` và trả về mảng `roles: [...]` khi cần.

#### REV-18: Endpoint `#17` sai ngữ nghĩa RBAC
- **Vị trí:** `#17 GET /api/roles/3/users/5/permissions/delete/user_edit`.
- **Mô tả:** Xóa một quyền khỏi vai trò của một user cụ thể.
- **Nguyên tắc bị vi phạm:** Mô hình RBAC chuẩn (Quyền gắn với Vai trò, không gắn riêng với cặp Vai trò–User).
- **Hậu quả:** Gây hiểu nhầm nghiêm trọng: nếu sửa quyền của role `3`, toàn bộ user khác giữ role `3` đều bị mất quyền; hoặc phải đẻ ra ngoại lệ phá vỡ RBAC.
- **Cách sửa:** Bỏ endpoint này. Nếu muốn thay đổi quyền của vai trò -> `PUT /api/v1/roles/{roleId}/permissions`; nếu muốn thay đổi vai trò của user -> `DELETE /api/v1/users/{userId}/roles/{roleId}`.

#### REV-19: Dùng `POST` để đọc danh sách quyền của vai trò
- **Vị trí:** `#18 POST /api/Roles/getPermissions`.
- **Mô tả:** Gửi `POST` kèm body `{ "roleId": 3 }` chỉ để đọc quyền.
- **Nguyên tắc bị vi phạm:** Ngữ nghĩa HTTP Method (`GET` dùng để đọc, có tính Safe & Cacheable).
- **Hậu quả:** Không tận dụng được cache, sai chuẩn REST.
- **Cách sửa:** Chuyển thành `GET /api/v1/roles/{roleId}/permissions`.

---

### Nhóm mức độ: Trung bình

#### REV-20: Định dạng JSON response và quy ước đặt tên trường bất nhất
- **Vị trí:** Mục 2 và toàn bộ `#1`–`#21`.
- **Mô tả:** Trộn lẫn `ID`, `Email`, `LastLogin` (PascalCase), `user_name`, `is_active`, `role_id` (snake_case), `fullName` (camelCase); response lúc là `{status, token}`, lúc `{success, data}`, lúc `{result, newId}`, lúc mảng trần (`#3`), chuỗi trần (`#19`), hoặc `text/plain` (`#7`).
- **Nguyên tắc bị vi phạm:** Uniform Interface & tính nhất quán của API contract.
- **Hậu quả:** Frontend phải viết logic xử lý riêng cho từng endpoint, rất dễ phát sinh lỗi runtime.
- **Cách sửa:** Thống nhất một quy ước `camelCase` cho toàn bộ JSON field, luôn trả `Content-Type: application/json; charset=utf-8` và chuẩn hóa cấu trúc `{ data, meta }` / `{ error }`.

#### REV-21: Định dạng thời gian và boolean thiếu nhất quán
- **Vị trí:** Mục 2 (`User`: `created_date`, `LastLogin`, `is_active`).
- **Mô tả:** `created_date` dùng chuỗi `"21/10/2026 15:07"` (không rõ múi giờ), `LastLogin` dùng Unix timestamp `1760947200`, `is_active` dùng chuỗi `"1"`.
- **Nguyên tắc bị vi phạm:** Chuẩn biểu diễn dữ liệu JSON.
- **Hậu quả:** Khó parse, dễ sai lệch múi giờ và lỗi ép kiểu ở client (`"0"` là truthy trong JS).
- **Cách sửa:** Dùng chuẩn `ISO 8601 UTC` (`"2026-10-21T08:07:00Z"`) cho mọi mốc thời gian và `status: "active" | "locked" | "deleted"` (hoặc `boolean` chuẩn `true`/`false`).

#### REV-22: Lưu `perms` dạng chuỗi ghép và đặt tên quyền lộn xộn
- **Vị trí:** Mục 2 (`Role`), `#12`, `#18`, `#21`.
- **Mô tả:** `perms` là chuỗi `"user_view,user_add,user_edit"`; danh mục quyền ở `#21` pha trộn `user_view`, `UserDelete`, `role-manage`, `viewLog`.
- **Nguyên tắc bị vi phạm:** Chuẩn hóa dữ liệu (1NF) và quy ước đặt tên nhất quán.
- **Hậu quả:** Dễ sai chính tả khi kiểm tra quyền, khó mở rộng và truy vấn ngược từ quyền ra vai trò.
- **Cách sửa:** Chuẩn hóa bảng `Permission` và `RolePermission`, trả về mảng chuỗi theo quy ước thống nhất `resource:action` (ví dụ `["users:read", "users:create"]`).

#### REV-23: URI chứa động từ, lẫn số ít/số nhiều và đưa tham số lọc vào path
- **Vị trí:** `#3`–`#21` (ví dụ `/getAllUsers`, `/createUser`, `/deleteUser/5`, `/user/update`, `/role/`, `/users/status/active/page/2`).
- **Mô tả:** Đặt tên endpoint theo kiểu RPC (hàm), trộn `/role/` (số ít) với `/users/` (số nhiều), nhét bộ lọc và số trang vào path.
- **Nguyên tắc bị vi phạm:** Quy tắc thiết kế URI RESTful (danh từ số nhiều, path định danh tài nguyên, query cho lọc/phân trang).
- **Hậu quả:** URI khó đoán, khó mở rộng nhiều điều kiện lọc kết hợp (tên + trạng thái + vai trò + khoảng ngày).
- **Cách sửa:** Dùng danh từ số nhiều và query string, ví dụ `GET /api/v1/users?status=active&page=2&limit=20`.

#### REV-24: Thiếu các chức năng bắt buộc và kiểm tra độ mạnh mật khẩu
- **Vị trí:** Toàn bộ danh sách API, `#5` (`password: "123"`).
- **Mô tả:** Thiếu API làm mới token (FR-01), xem/sửa hồ sơ cá nhân & đổi mật khẩu (FR-02), lọc đầy đủ user (FR-03), xem quyền hiệu lực của user (FR-05), xem danh sách user theo vai trò (FR-07), lọc audit log (FR-09). Chấp nhận mật khẩu `"123"`.
- **Nguyên tắc bị vi phạm:** Đáp ứng đầy đủ Yêu cầu chức năng (FR-01–FR-09) và chính sách mật khẩu an toàn.
- **Hậu quả:** Hệ thống không vận hành được các luồng nghiệp vụ cốt lõi và dễ bị đoán mật khẩu.
- **Cách sửa:** Bổ sung đầy đủ nhóm endpoint `/auth/refresh`, `/me`, `/me/password`, `/users/{id}/effective-permissions`, `/roles/{id}/users`, bộ lọc chuẩn cho `/users` và `/audit-logs`, kèm validation độ mạnh mật khẩu.

---

### Nhóm mức độ: Thấp

#### REV-25: Lỗi trong code gọi API mẫu phía frontend
- **Vị trí:** Mục 4 (*Code gọi API mẫu phía frontend*).
- **Mô tả:** Lưu thông tin user/role vào `localStorage` để gửi header phân quyền; `deleteUser()` gọi `fetch` không kiểm tra `res.ok` mà vẫn `alert("Đã xóa")` và xóa dòng khỏi bảng ngay cả khi lỗi; dùng `alert()` chặn luồng UI.
- **Nguyên tắc bị vi phạm:** Thực hành tốt Frontend Security & Error Handling.
- **Hậu quả:** Trạng thái giao diện bị sai lệch với dữ liệu thật trên server khi thao tác thất bại.
- **Cách sửa:** Kiểm tra `if (!res.ok)` và parse cấu trúc `error.message` từ server trước khi cập nhật DOM; hiển thị thông báo lỗi/thành công qua toast hoặc inline banner.

#### REV-26: Thiếu chính sách Cache và header hướng dẫn Retry
- **Vị trí:** Mục 1 và toàn bộ đặc tả.
- **Mô tả:** Không quy định `Cache-Control` cho các endpoint nhạy cảm hay danh mục quyền cố định, không có cơ chế `429` + `Retry-After`.
- **Nguyên tắc bị vi phạm:** Nguyên tắc **Cacheable** của REST và Yêu cầu phi chức năng.
- **Hậu quả:** Dữ liệu nhạy cảm có thể bị proxy/trình duyệt lưu cache; client không biết thời điểm thử lại khi bị giới hạn tần suất.
- **Cách sửa:** Bổ sung `Cache-Control: no-store` cho dữ liệu nhạy cảm/auth, `ETag` + `private, max-age=3600` cho `/permissions`, và header `Retry-After` khi trả `429`.
