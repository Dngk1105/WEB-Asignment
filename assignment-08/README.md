# Assignment 08 — Fullstack Quản lý Người dùng & Phân quyền RBAC

> Học phần: **IT4409 — Công nghệ Web và Dịch vụ trực tuyến** | HUST  
> Sinh viên thực hiện: **Hà Tuấn Dũng** — MSSV: `20235299`

---

## 1. Tổng quan kiến trúc

Hệ thống được tổ chức độc lập trong thư mục `assignment-08/`:

```text
assignment-08/
├── index.html                                         # Trang Hub điều hướng Assignment 08
├── README.md                                          # Tài liệu kỹ thuật & hướng dẫn triển khai
├── Ex3-RBAC-20235299-HaTuanDung.docx                  # Báo cáo cá nhân theo template
├── backend/                                           # REST API (Node.js, Express 5, Mongoose, JWT)
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── seed.js
│   ├── models/ (Permission.js, Role.js, User.js)
│   ├── middleware/ (auth.js)
│   ├── routes/ (auth.js, users.js, roles.js, permissions.js)
│   └── utils/ (http.js, rbac.js)
├── frontend/
│   └── index.html                                     # React 18 CDN + Axios + Academic Monospace UI
├── postman/
│   └── IT4409_RBAC_T01_T24.postman_collection.json    # Bộ kiểm thử Postman T01–T24
└── screenshots/                                       # Ảnh chụp kiểm thử S00, S03–S19
```

### Quy tắc nghiệp vụ RBAC đã hiện thực (`BR-01` – `BR-09`)
- **BR-01:** Email người dùng duy nhất (kể cả đã xóa mềm), mã vai trò (`code`) duy nhất và `immutable`.
- **BR-02:** Chống leo thang đặc quyền (`403 PRIVILEGE_ESCALATION`) khi tạo user kèm `roleIds`, gán/gỡ vai trò, tạo vai trò hoặc thay đổi bộ quyền của vai trò.
- **BR-03:** Không tự khóa, tự xóa tài khoản của chính mình hoặc tự gỡ vai trò của mình (`403 SELF_ACTION_FORBIDDEN`).
- **BR-04:** Luôn giữ ít nhất 1 người dùng `active` mang vai trò `super-admin` (`409 LAST_SUPER_ADMIN`).
- **BR-05 & BR-06:** Vai trò hệ thống (`isSystem: true`) không bị xóa hay đổi bộ quyền (`409 SYSTEM_ROLE_PROTECTED`); vai trò đang có người dùng chưa xóa không thể xóa (`409 ROLE_IN_USE`).
- **BR-07 & BR-09:** Token JWT chỉ chứa `sub` (ID người dùng). Middleware `authenticate` tra quyền hiệu lực từ MongoDB ở **mỗi request**, bỏ qua mọi header/body tự đặt từ client.
- **BR-08:** Tài khoản `locked` trả `403 ACCOUNT_LOCKED` khi đăng nhập; tài khoản `deleted` coi như không tồn tại (`401` khi đăng nhập, `404` khi truy vấn).

---

## 2. Danh sách API Endpoints

- **Bắt buộc (18 endpoints):**
  - `POST /api/v1/auth/tokens`, `GET /api/v1/me`
  - `GET /api/v1/users`, `POST /api/v1/users`, `GET /api/v1/users/:userId`, `PATCH /api/v1/users/:userId`, `DELETE /api/v1/users/:userId`
  - `GET /api/v1/users/:userId/roles`, `PUT /api/v1/users/:userId/roles/:roleId`, `DELETE /api/v1/users/:userId/roles/:roleId`
  - `GET /api/v1/roles`, `POST /api/v1/roles`, `GET /api/v1/roles/:roleId`, `PATCH /api/v1/roles/:roleId`, `DELETE /api/v1/roles/:roleId`
  - `GET /api/v1/roles/:roleId/permissions`, `PUT /api/v1/roles/:roleId/permissions`
  - `GET /api/v1/permissions`
- **Mở rộng cộng điểm (+4 endpoints):**
  - `PATCH /api/v1/me` (cập nhật họ tên, số điện thoại cá nhân)
  - `PUT /api/v1/me/password` (đổi mật khẩu cá nhân sau khi xác thực mật khẩu cũ)
  - `GET /api/v1/users/:userId/permissions` (xem quyền hiệu lực và nguồn gốc từ từng vai trò)
  - `GET /api/v1/roles/:roleId/users` (danh sách người dùng chưa xóa đang mang vai trò)

---

## 3. Hướng dẫn chạy Local & Kiểm thử

```bash
# 1. Cài dependencies và cấu hình .env
cd assignment-08/backend
npm install
cp .env.example .env   # điền MONGODB_URI và JWT_SECRET

# 2. Seed dữ liệu mẫu (10 permissions, 5 roles, 10 users)
npm run seed

# 3. Chạy Backend (cổng 3001)
npm start

# 4. Chạy bộ kiểm thử Postman T01-T24 bằng Newman
newman run ../postman/IT4409_RBAC_T01_T24.postman_collection.json
```

Mở Frontend qua HTTP server ở cổng `5500` (VD: Live Server `http://127.0.0.1:5500/assignment-08/frontend/index.html`) — không mở trực tiếp bằng `file://`.

---

## 4. Hướng dẫn Deploy Online (Render + GitHub Pages)

1. **Backend trên Render:**
   - Tạo **Web Service** mới trỏ tới repo `Dngk1105/WEB-Asignment`.
   - **Root Directory:** `assignment-08/backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment Variables:** `MONGODB_URI`, `JWT_SECRET`, `ACCESS_TOKEN_TTL=3600`, `CORS_ORIGINS=https://dngk2408.id.vn,http://127.0.0.1:5500,http://localhost:5500`
2. **MongoDB Atlas Network Access:**
   - Thêm `0.0.0.0/0` vào IP Access List (vì Render free tier dùng IP động).
3. **Frontend trên GitHub Pages:**
   - Đổi dòng `const API_BASE = ...` trong `assignment-08/frontend/index.html` thành `https://<ten-service>.onrender.com/api/v1` rồi push lên `main`.
