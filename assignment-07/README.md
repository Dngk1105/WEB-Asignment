# Assignment 07 — Bài tập tình huống Web API: Hệ thống Quản lý Người dùng & Phân quyền (RBAC)

> Bài tập môn **Lập trình Web (IT4409)** — Khoa CNTT, Đại học Bách Khoa Hà Nội (HUST).  
> **Sinh viên thực hiện:** Hà Tuấn Dũng — MSSV: `20235299`

---

## 1. Bối cảnh & Mục tiêu

Case study xây dựng đặc tả Web API cho **IAM Portal** (`https://api.iam.example.edu.vn`), phục vụ trang quản trị chạy ở origin `https://admin.example.edu.vn` theo mô hình phân quyền **RBAC (Role-Based Access Control)**.

Bài làm gồm 2 nhiệm vụ chính:
1. **Nhiệm vụ 1 — Review thiết kế API Nhóm 07:** Chỉ ra toàn bộ lỗi bảo mật, sai lệch RESTful, vi phạm nghiệp vụ RBAC, bất nhất quán dữ liệu và hiệu năng; phân loại mức độ (`Nghiêm trọng`, `Cao`, `Trung bình`, `Thấp`) kèm cách khắc phục.
2. **Nhiệm vụ 2 — Thiết kế Web API chuẩn RESTful cho IAM Portal:** Xây dựng đặc tả đầy đủ 6 phần (Tài nguyên & ERD, Quy ước chung, Ma trận RBAC, Bảng tổng hợp 26 endpoint, Đặc tả chi tiết 10 endpoint trọng tâm kèm mọi mã lỗi, Chính sách CORS/Rate Limit/Cache).

---

## 2. Cấu trúc Thư mục `assignment-07/`

```text
assignment-07/
├── index.html                  # Trang cây thư mục điều hướng Assignment 07
├── README.md                   # Tài liệu tổng quan Assignment 07
├── nhiem-vu-1-review-api.md    # Báo cáo Review chi tiết 26 lỗi của Nhóm 07
├── nhiem-vu-2-thiet-ke-api.md  # Đặc tả thiết kế Web API RBAC hoàn chỉnh (6 phần)
└── bai-tap-1/
    └── index.html              # Trang tra cứu trực quan đặc tả API & Review lỗi (Monospace UI)
```

---

## 3. Liên kết Nhanh

- **Báo cáo Nhiệm vụ 1 (Review API Nhóm 07):** [nhiem-vu-1-review-api.md](./nhiem-vu-1-review-api.md)
- **Báo cáo Nhiệm vụ 2 (Thiết kế API RBAC):** [nhiem-vu-2-thiet-ke-api.md](./nhiem-vu-2-thiet-ke-api.md)
- **Trang tra cứu trực quan (HTML):** [bai-tap-1/index.html](./bai-tap-1/index.html)
