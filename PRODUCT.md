# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary audience:** Giảng viên và trợ giảng học phần IT4409 (Công nghệ Web và Dịch vụ trực tuyến, ĐH Bách Khoa Hà Nội) truy cập trực tiếp để kiểm tra, chạy thử và chấm điểm các bài tập thực hành hàng tuần.
- **Author/Operator:** Sinh viên Hà Tuấn Dũng (MSSV: `20235299`), người xây dựng, kiểm thử, nộp bài và duy trì cấu trúc điều hướng toàn repo.

## Product Purpose

Cổng lưu trữ và nộp bài tập thực hành môn IT4409 trực tuyến tại `https://dngk2408.id.vn/` (tự động deploy từ GitHub `Dngk1105/WEB-Asignment` qua GitHub Pages). Mục tiêu là giúp người chấm dễ dàng duyệt theo cấu trúc cây thư mục từ trang chủ đến từng bài tập con (`assignment-XX/bai-tap-Y/`), trải nghiệm mượt mà hơn trên cả các bài cũ, bài hiện tại và bài mới, đồng thời đảm bảo mỗi bài nộp chạy ổn định và độc lập.

## Positioning

Hệ thống mini-site học thuật đa module độc lập: mỗi tuần và mỗi bài tập tự chứa toàn bộ mã nguồn và tài nguyên riêng, không phụ thuộc chéo giữa các tuần, nhưng được thống nhất dưới một cây điều hướng chung và bộ quy chuẩn kỹ thuật tại `AGENTS.md` / `DESIGN_SYSTEM.md`.

## Operating Context

- **Triển khai & truy cập:** Static hosting qua GitHub Pages (`.github/workflows/deploy.yml`, `CNAME`, `.nojekyll`) với domain `https://dngk2408.id.vn/`, đồng thời chạy được trên localhost và liên kết tương đối chuẩn xác.
- **Quy trình nộp bài:** Thêm module `assignment-XX/` mới với `index.html`, `README.md`, các thư mục `bai-tap-Y/`, sau đó cập nhật cây điều hướng ở `index.html` và `README.md` tại root.
- **Kiểm thử:** Một số bài tập đi kèm bộ test tự động (`kiem-tra.js`); yêu cầu đạt 100% testcases trước khi hoàn thành.

## Capabilities and Constraints

- **Độc lập theo module (Mini-Site Independence):** Mọi bài tập phải nằm trong `assignment-XX/bai-tap-Y/` kèm tài nguyên riêng (`css/`, `js/`, `images/`, `fonts/`), không phụ thuộc chéo sang tuần khác và tuyệt đối không đặt file bài tập rời rạc tại root.
- **Ngoại lệ theo đề bài:** Một số assignment có yêu cầu thiết kế riêng của đề bài (ví dụ giao diện báo chí ở `assignment-02`, giao diện IDE Dark Theme ở `assignment-03/bai-tap-4`) được phép lệch khỏi hệ thống giao diện chung khi cần thiết.
- **Ngôn ngữ & mã hóa:** Giao diện và tài liệu chính dùng tiếng Việt (`lang="vi"`), mã hóa UTF-8 không BOM, đường dẫn tương đối hoạt động tốt trên cả môi trường local và GitHub Pages.
- **Công nghệ hiện có:** HTML5 ngữ nghĩa, CSS3 với token dùng chung tại `shared/css/design-tokens.css`, JavaScript ES6+, và React 18 qua CDN trong các bài đơn lẻ (`assignment-06`). Không có build step hay backend runtime trong repo hiện tại.

## Brand Commitments

- **Danh tính tác giả cố định:** Hà Tuấn Dũng — MSSV `20235299` — Học phần IT4409 (Lập trình Web) | HUST, liên kết repo `Dngk1105/WEB-Asignment`.
- **Ràng buộc giao diện người dùng chốt:**
  - Giữ các quy tắc hiện có trong `AGENTS.md` và `DESIGN_SYSTEM.md`.
  - Giữ phông chữ monospace làm mặc định cho giao diện hệ thống.
  - Tuyệt đối không dùng emoji trong UI, không dùng gradient màu mè, không dùng shadow nặng/phát sáng.
  - Không màu mè; cải thiện trải nghiệm người dùng và cách phối màu trong phạm vi giữ vững các luật hiện có.

## Evidence on Hand

- Trang chủ cây thư mục điều hướng: `index.html`, `README.md`, `404.html`
- Quy chuẩn kiến trúc & thiết kế hiện hành: `AGENTS.md`, `DESIGN_SYSTEM.md`, `shared/css/design-tokens.css`
- Các module bài tập hiện có: `assignment-02/`, `assignment-03/`, `assignment-04/`, `assignment-06/`, `assignment-07/` (cùng các file chuyển hướng cũ ở root như `register.html`, `media.html`, `about.html`, `news.html`, `blog.html` và thư mục `week-01/`).
- Hệ thống chưa có số liệu đo lường người dùng hay phản hồi chấm điểm được lưu trong repo (không tự suy diễn hoặc bịa đặt bằng chứng ngoài repo).

## Product Principles

1. **Độc lập tuyệt đối giữa các bài nộp:** Không làm hỏng đường dẫn, giao diện hay hành vi của các assignment trước khi thêm hoặc chỉnh sửa assignment mới.
2. **Nghiêm túc học thuật, không phô trương:** Cải thiện trải nghiệm đọc, điều hướng, tương phản và màu sắc có chủ đích nhưng giữ nguyên kỷ luật không emoji, không gradient, không shadow nặng và dùng monospace.
3. **Linh hoạt khi đề bài yêu cầu:** Hệ thống chung áp dụng xuyên suốt quá khứ, hiện tại và tương lai, nhưng tôn trọng các ngoại lệ khi bài tập cụ thể có yêu cầu thiết kế riêng.
4. **Chạy trực tiếp, kiểm chứng được:** Mọi bài tập phải tự vận hành sạch sẽ qua đường dẫn tương đối trên GitHub Pages và vượt qua đầy đủ các bộ test đi kèm.
