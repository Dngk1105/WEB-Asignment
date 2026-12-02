# Nhiệm vụ 2 — Đặc tả Thiết kế Web API Hệ thống Quản lý Người dùng & Phân quyền (RBAC) — IAM Portal

> **Học phần:** IT4409 — Công nghệ Web và Dịch vụ trực tuyến (HUST)  
> **Sinh viên thực hiện:** Hà Tuấn Dũng — MSSV: `20235299`  
> **Backend Origin:** `https://api.iam.example.edu.vn` | **Frontend Origin:** `https://admin.example.edu.vn`

---

## 1. Danh sách Tài nguyên & Sơ đồ Quan hệ

### 1.1. Danh sách Tài nguyên (Resources)

| Tài nguyên | Đường dẫn đại diện | Mô tả nghiệp vụ |
| :--- | :--- | :--- |
| **User** | `/users`, `/me` | Tài khoản người dùng trong hệ thống IAM (`id`, `email`, `fullName`, `phone`, `status`, `failedLoginAttempts`, `lockedUntil`, `lastLoginAt`, `createdAt`, `updatedAt`). |
| **Role** | `/roles` | Vai trò phân quyền (`id`, `code`, `name`, `description`, `isSystem`, `createdAt`, `updatedAt`). |
| **Permission** | `/permissions` | Danh mục quyền cố định của hệ thống (`code`, `resource`, `action`, `description`). Không tạo/sửa/xóa qua API (FR-08). |
| **UserRole** | `/users/{userId}/roles` | Quan hệ nhiều-nhiều giữa `User` và `Role` (lưu `assignedBy`, `assignedAt`). |
| **RolePermission** | `/roles/{roleId}/permissions` | Quan hệ nhiều-nhiều giữa `Role` và `Permission`. |
| **RefreshToken** | `/auth/refresh`, `/auth/logout` | Phiên làm mới token (`id`, `userId`, `tokenHash`, `expiresAt`, `revokedAt`) phục vụ xoay vòng và thu hồi token. |
| **AuditLog** | `/audit-logs` | Nhật ký kiểm toán bất biến ghi lại mọi thao tác thay đổi dữ liệu và đăng nhập thất bại (FR-09, BR-08). |

### 1.2. Sơ đồ Quan hệ (ERD)

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : "được gán"
    ROLES ||--o{ USER_ROLES : "thuộc về"
    ROLES ||--o{ ROLE_PERMISSIONS : "chứa"
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : "nằm trong"
    USERS ||--o{ REFRESH_TOKENS : "sở hữu"
    USERS ||--o{ AUDIT_LOGS : "thực hiện"

    USERS {
        uuid id PK
        string email UK
        string password_hash
        string full_name
        string phone
        enum status "active|locked|deleted"
        int failed_login_attempts
        timestamp locked_until
        timestamp last_login_at
        timestamp created_at
        timestamp updated_at
    }

    ROLES {
        uuid id PK
        string code UK
        string name
        string description
        boolean is_system
        timestamp created_at
        timestamp updated_at
    }

    PERMISSIONS {
        string code PK
        string resource
        string action
        string description
    }

    USER_ROLES {
        uuid user_id PK, FK
        uuid role_id PK, FK
        uuid assigned_by FK
        timestamp assigned_at
    }

    ROLE_PERMISSIONS {
        uuid role_id PK, FK
        string permission_code PK, FK
    }

    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        string token_hash UK
        timestamp expires_at
        timestamp revoked_at
        timestamp created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid actor_id FK
        string action
        string target_type
        string target_id
        jsonb metadata
        string ip_address
        timestamp created_at
    }
```

---

## 2. Quy ước chung

### 2.1. Giao thức, Base URL & URI
- **Giao thức bắt buộc:** Chỉ sử dụng **HTTPS** (`https://api.iam.example.edu.vn/api/v1`). Mọi request HTTP bị từ chối hoặc chuyển hướng 308.
- **Quy tắc URI:**
  - Dùng **danh từ số nhiều** và chữ thường `kebab-case` (`/users`, `/roles`, `/permissions`, `/audit-logs`, `/effective-permissions`).
  - Định danh tài nguyên đặt trong **path** (`/users/{userId}`), không đưa động từ vào URI.
  - Lọc, tìm kiếm, sắp xếp và phân trang đặt trong **query string**.

### 2.2. HTTP Methods & Tính Idempotent

| Method | Mục đích sử dụng | Safe | Idempotent |
| :--- | :--- | :---: | :---: |
| `GET` | Đọc thông tin tài nguyên hoặc danh sách. | Có | Có |
| `POST` | Tạo mới tài nguyên, đăng nhập, làm mới token, gán vai trò. | Không | Không |
| `PUT` | Thay thế toàn bộ tập hợp con (ví dụ: ghi đè toàn bộ tập quyền của vai trò). | Không | Có |
| `PATCH` | Cập nhật một phần thuộc tính (hồ sơ cá nhân, trạng thái khóa/mở khóa). | Không | Có |
| `DELETE` | Xóa tài nguyên (xóa mềm user, gỡ vai trò, xóa vai trò). | Không | Có |

### 2.3. Định dạng JSON & Kiểu dữ liệu
- **Content-Type:** `application/json; charset=utf-8`.
- **Tên trường:** `camelCase` thống nhất (`fullName`, `createdAt`, `isSystem`).
- **Thời gian:** Chuẩn `ISO 8601 UTC` (`YYYY-MM-DDTHH:mm:ssZ`).
- **Bảo mật dữ liệu:** Tuyệt đối không trả về `passwordHash`, `salt` hay `tokenHash` trong bất kỳ response nào.

### 2.4. Cấu trúc Response Thành công & Lỗi

**Response thành công (một đối tượng hoặc danh sách):**
```json
{
  "data": { ... },
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalItems": 154,
      "totalPages": 8,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```
*(Với thao tác không trả nội dung như `DELETE` hoặc `POST /auth/logout` có thể trả `204 No Content`.)*

**Response lỗi thống nhất:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu đầu vào không hợp lệ.",
    "details": [
      { "field": "email", "issue": "Định dạng email không hợp lệ." }
    ],
    "traceId": "req_01JDF8K2M9P3Q",
    "timestamp": "2026-11-26T07:15:00Z"
  }
}
```

### 2.5. Phân trang & Header chuẩn
- **Phân trang Offset (`/users`, `/roles`):** `?page=1&limit=20` (`limit` mặc định `20`, tối đa `100`).
- **Phân trang Cursor (`/audit-logs`):** Hỗ trợ `?cursor=<opaque_token>&limit=50` để tối ưu hiệu năng khi dữ liệu đạt hàng triệu dòng, bên cạnh `page`/`limit` cho trang đầu.
- **Header Request chuẩn:**
  - `Authorization: Bearer <accessToken>` (bắt buộc với mọi API trừ `/auth/login` và `/auth/refresh`).
  - `Content-Type: application/json` (cho `POST`, `PUT`, `PATCH`).
  - `X-Request-Id: <uuid>` (tùy chọn, giúp truy vết log).
- **Bảo đảm BR-07 (Hiệu lực tức thì):** Access Token (JWT ngắn hạn, 15 phút) chỉ chứa `sub` (`userId`) và `jti`. Tại mỗi request, backend kiểm tra trạng thái tài khoản và tải quyền hiệu lực mới nhất từ CSDL/Redis theo `userId`, bảo đảm việc thu hồi vai trò/quyền có hiệu lực ngay lập tức.

---

## 3. Danh mục Quyền & Ma trận Vai trò - Quyền Mặc định

### 3.1. Danh mục Quyền Hệ thống (Cố định — FR-08)

| Mã quyền (`code`) | Tài nguyên | Hành động | Mô tả |
| :--- | :--- | :--- | :--- |
| `users:read` | `users` | `read` | Xem danh sách và chi tiết người dùng |
| `users:create` | `users` | `create` | Tạo tài khoản người dùng mới |
| `users:update` | `users` | `update` | Cập nhật thông tin hồ sơ người dùng |
| `users:lock` | `users` | `lock` | Khóa và mở khóa tài khoản người dùng |
| `users:delete` | `users` | `delete` | Xóa (vô hiệu hóa) tài khoản người dùng |
| `users:roles:read` | `users` | `roles:read` | Xem vai trò và quyền hiệu lực của người dùng |
| `users:roles:assign` | `users` | `roles:assign` | Gán và gỡ vai trò cho người dùng (theo BR-02) |
| `roles:read` | `roles` | `read` | Xem danh sách, chi tiết và user thuộc vai trò |
| `roles:create` | `roles` | `create` | Tạo vai trò mới |
| `roles:update` | `roles` | `update` | Sửa thông tin vai trò |
| `roles:delete` | `roles` | `delete` | Xóa vai trò tùy chỉnh (theo BR-05, BR-06) |
| `roles:permissions:update` | `roles` | `permissions:update` | Cập nhật tập quyền của vai trò (theo BR-02, BR-05) |
| `permissions:read` | `permissions` | `read` | Xem danh mục quyền cố định của hệ thống |
| `audit-logs:read` | `audit-logs` | `read` | Xem và lọc nhật ký kiểm toán |

### 3.2. Ma trận Vai trò - Quyền Mặc định (`isSystem: true`, bảo vệ bởi BR-05)

| Mã quyền | `SUPER_ADMIN` (Quản trị viên) | `USER_MANAGER` (Quản lý người dùng) | `AUDITOR` (Kiểm toán viên) | `MEMBER` (Thành viên) |
| :--- | :---: | :---: | :---: | :---: |
| `users:read` | x | x | x | - |
| `users:create` | x | x | - | - |
| `users:update` | x | x | - | - |
| `users:lock` | x | x | - | - |
| `users:delete` | x | - | - | - |
| `users:roles:read` | x | x | x | - |
| `users:roles:assign` | x | x | - | - |
| `roles:read` | x | x | x | - |
| `roles:create` | x | - | - | - |
| `roles:update` | x | - | - | - |
| `roles:delete` | x | - | - | - |
| `roles:permissions:update` | x | - | - | - |
| `permissions:read` | x | x | x | - |
| `audit-logs:read` | x | - | x | - |

> **Lưu ý:** Mọi người dùng đã đăng nhập (kể cả `MEMBER`) mặc định được phép gọi các endpoint `/api/v1/me*` để xem và sửa hồ sơ cá nhân, đổi mật khẩu (FR-02).

---

## 4. Bảng tổng hợp Endpoint

| STT | Nhóm | Method | URI | Mô tả | Quyền yêu cầu | Mã thành công |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: |
| 1 | Auth | `POST` | `/api/v1/auth/login` | Đăng nhập bằng email & mật khẩu (FR-01) | Công khai | `200` |
| 2 | Auth | `POST` | `/api/v1/auth/refresh` | Làm mới Access Token bằng Refresh Token (FR-01) | Refresh Token hợp lệ | `200` |
| 3 | Auth | `POST` | `/api/v1/auth/logout` | Đăng xuất & thu hồi Refresh Token (FR-01) | Đã đăng nhập | `204` |
| 4 | Me | `GET` | `/api/v1/me` | Xem hồ sơ, vai trò & quyền hiệu lực của bản thân (FR-02) | Đã đăng nhập | `200` |
| 5 | Me | `PATCH` | `/api/v1/me` | Cập nhật họ tên, số điện thoại của bản thân (FR-02) | Đã đăng nhập | `200` |
| 6 | Me | `PUT` | `/api/v1/me/password` | Đổi mật khẩu của bản thân (FR-02) | Đã đăng nhập | `204` |
| 7 | Users | `GET` | `/api/v1/users` | Danh sách người dùng có lọc, tìm kiếm, sắp xếp, phân trang (FR-03) | `users:read` | `200` |
| 8 | Users | `GET` | `/api/v1/users/{userId}` | Xem chi tiết một người dùng (FR-04) | `users:read` | `200` |
| 9 | Users | `POST` | `/api/v1/users` | Tạo mới người dùng (FR-04) | `users:create` | `201` |
| 10 | Users | `PATCH` | `/api/v1/users/{userId}` | Cập nhật thông tin người dùng (FR-04) | `users:update` | `200` |
| 11 | Users | `PATCH` | `/api/v1/users/{userId}/status` | Khóa hoặc mở khóa tài khoản người dùng (FR-04) | `users:lock` | `200` |
| 12 | Users | `DELETE` | `/api/v1/users/{userId}` | Xóa mềm tài khoản người dùng (FR-04) | `users:delete` | `204` |
| 13 | Users | `GET` | `/api/v1/users/{userId}/roles` | Xem danh sách vai trò của người dùng (FR-05) | `users:roles:read` | `200` |
| 14 | Users | `POST` | `/api/v1/users/{userId}/roles` | Gán vai trò cho người dùng (FR-05) | `users:roles:assign` | `201` |
| 15 | Users | `DELETE` | `/api/v1/users/{userId}/roles/{roleId}` | Gỡ vai trò khỏi người dùng (FR-05) | `users:roles:assign` | `204` |
| 16 | Users | `GET` | `/api/v1/users/{userId}/effective-permissions` | Xem tập quyền hiệu lực của người dùng (FR-05) | `users:roles:read` | `200` |
| 17 | Roles | `GET` | `/api/v1/roles` | Xem danh sách vai trò có phân trang (FR-06) | `roles:read` | `200` |
| 18 | Roles | `GET` | `/api/v1/roles/{roleId}` | Xem chi tiết vai trò (FR-06) | `roles:read` | `200` |
| 19 | Roles | `POST` | `/api/v1/roles` | Tạo vai trò mới (FR-06) | `roles:create` | `201` |
| 20 | Roles | `PATCH` | `/api/v1/roles/{roleId}` | Cập nhật tên/mô tả vai trò (FR-06) | `roles:update` | `200` |
| 21 | Roles | `DELETE` | `/api/v1/roles/{roleId}` | Xóa vai trò (FR-06) | `roles:delete` | `204` |
| 22 | Roles | `GET` | `/api/v1/roles/{roleId}/permissions` | Xem tập quyền của vai trò (FR-07) | `roles:read` | `200` |
| 23 | Roles | `PUT` | `/api/v1/roles/{roleId}/permissions` | Cập nhật toàn bộ tập quyền của vai trò (FR-07) | `roles:permissions:update` | `200` |
| 24 | Roles | `GET` | `/api/v1/roles/{roleId}/users` | Xem danh sách người dùng đang mang vai trò (FR-07) | `roles:read` | `200` |
| 25 | Permissions | `GET` | `/api/v1/permissions` | Xem danh mục quyền cố định của hệ thống (FR-08) | `permissions:read` | `200` |
| 26 | Audit Logs | `GET` | `/api/v1/audit-logs` | Xem & lọc nhật ký kiểm toán (FR-09) | `audit-logs:read` | `200` |

---

## 5. Đặc tả Chi tiết 10 Endpoint Trọng tâm

### Endpoint 1: Đăng nhập *(Bắt buộc)*
- **Method & URI:** `POST /api/v1/auth/login`
- **Quyền yêu cầu:** Công khai (không cần Bearer token).
- **Request Body:**
```json
{
  "email": "an.nguyen@example.edu.vn",
  "password": "S3cure!Passw0rd"
}
```
- **Response Thành công (`200 OK`):**
```json
{
  "data": {
    "accessToken": "eyJhbGciOiJSUzI1NiIs...",
    "refreshToken": "rt_8f92a1c4b7e0...",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {
      "id": "usr_01J9X8K2M0",
      "email": "an.nguyen@example.edu.vn",
      "fullName": "Nguyễn Văn An",
      "status": "active",
      "roles": ["USER_MANAGER"]
    }
  }
}
```
- **Tất cả lỗi có thể xảy ra:**
  - `400 Bad Request` (`INVALID_JSON` / `VALIDATION_ERROR`): Thiếu `email` hoặc `password`, sai định dạng JSON/email.
    ```json
    { "error": { "code": "VALIDATION_ERROR", "message": "Dữ liệu đăng nhập không hợp lệ.", "details": [{ "field": "email", "issue": "Email không đúng định dạng." }], "traceId": "req_01", "timestamp": "2026-11-26T07:20:00Z" } }
    ```
  - `401 Unauthorized` (`INVALID_CREDENTIALS`): Sai email hoặc sai mật khẩu (không phân biệt để chống User Enumeration, ghi audit log theo BR-08).
    ```json
    { "error": { "code": "INVALID_CREDENTIALS", "message": "Email hoặc mật khẩu không chính xác.", "traceId": "req_02", "timestamp": "2026-11-26T07:20:01Z" } }
    ```
  - `403 Forbidden` (`ACCOUNT_LOCKED`): Tài khoản đang bị quản trị viên khóa (BR-09).
    ```json
    { "error": { "code": "ACCOUNT_LOCKED", "message": "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.", "traceId": "req_03", "timestamp": "2026-11-26T07:20:02Z" } }
    ```
  - `429 Too Many Requests` (`LOGIN_TEMPORARILY_BLOCKED`): Đăng nhập sai quá 5 lần trong 15 phút (BR-09), kèm header `Retry-After: 900`.
    ```json
    { "error": { "code": "LOGIN_TEMPORARILY_BLOCKED", "message": "Đăng nhập sai quá 5 lần. Vui lòng thử lại sau 15 phút.", "traceId": "req_04", "timestamp": "2026-11-26T07:20:03Z" } }
    ```
  - `500 Internal Server Error` (`INTERNAL_ERROR`): Lỗi hệ thống nội bộ ngoài ý muốn.

---

### Endpoint 2: Làm mới Token
- **Method & URI:** `POST /api/v1/auth/refresh`
- **Quyền yêu cầu:** Refresh Token hợp lệ (chưa hết hạn, chưa bị thu hồi, tài khoản còn `active`).
- **Request Body:**
```json
{
  "refreshToken": "rt_8f92a1c4b7e0..."
}
```
- **Response Thành công (`200 OK` — Refresh Token Rotation):**
```json
{
  "data": {
    "accessToken": "eyJhbGciOiJSUzI1NiIs...",
    "refreshToken": "rt_9a10b2d5e8f1...",
    "tokenType": "Bearer",
    "expiresIn": 900
  }
}
```
- **Tất cả lỗi có thể xảy ra:**
  - `400 Bad Request` (`VALIDATION_ERROR`): Thiếu `refreshToken`.
  - `401 Unauthorized` (`INVALID_REFRESH_TOKEN` / `REFRESH_TOKEN_EXPIRED`): Token không tồn tại, đã hết hạn hoặc đã bị thu hồi.
  - `403 Forbidden` (`ACCOUNT_LOCKED`): Tài khoản đã bị khóa sau lần đăng nhập trước.
  - `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`): Vượt quá giới hạn làm mới token.
  - `500 Internal Server Error` (`INTERNAL_ERROR`): Lỗi máy chủ.

---

### Endpoint 3: Danh sách Người dùng có Lọc + Phân trang *(Bắt buộc)*
- **Method & URI:** `GET /api/v1/users`
- **Quyền yêu cầu:** `users:read`.
- **Query Parameters:**
  - `q`: Tìm kiếm theo `fullName` hoặc `email`.
  - `status`: `active` | `locked` | `deleted`.
  - `role`: Mã vai trò (ví dụ `USER_MANAGER`).
  - `createdFrom`, `createdTo`: Khoảng ngày tạo (`ISO 8601 UTC`).
  - `sort`: `createdAt:desc` (mặc định), `createdAt:asc`, `fullName:asc`, `email:asc`.
  - `page` (mặc định `1`), `limit` (mặc định `20`, tối đa `100`).
- **Ví dụ Request:**
  `GET /api/v1/users?q=nguyen&status=active&role=USER_MANAGER&createdFrom=2026-01-01T00:00:00Z&sort=createdAt:desc&page=1&limit=20`
- **Response Thành công (`200 OK`):**
```json
{
  "data": [
    {
      "id": "usr_01J9X8K2M0",
      "email": "an.nguyen@example.edu.vn",
      "fullName": "Nguyễn Văn An",
      "phone": "0912345678",
      "status": "active",
      "roles": ["USER_MANAGER"],
      "lastLoginAt": "2026-11-26T06:00:00Z",
      "createdAt": "2026-10-21T08:07:00Z"
    }
  ],
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "totalItems": 42,
      "totalPages": 3,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```
- **Tất cả lỗi có thể xảy ra:**
  - `400 Bad Request` (`INVALID_QUERY_PARAM`): `limit > 100`, `page < 1`, `status` không hợp lệ, `createdFrom > createdTo`, hoặc `sort` không nằm trong danh sách cho phép.
  - `401 Unauthorized` (`UNAUTHORIZED`): Thiếu hoặc sai Access Token.
  - `403 Forbidden` (`FORBIDDEN`): Thiếu quyền `users:read`.
  - `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`): Vượt quá giới hạn gọi API.
  - `500 Internal Server Error` (`INTERNAL_ERROR`): Lỗi truy vấn hệ thống.

---

### Endpoint 4: Tạo Người dùng mới *(Bắt buộc)*
- **Method & URI:** `POST /api/v1/users`
- **Quyền yêu cầu:** `users:create` (nếu gửi kèm `roleIds` thì cần thêm `users:roles:assign` và phải thỏa BR-02).
- **Request Body:**
```json
{
  "email": "cuong.le@example.edu.vn",
  "password": "Str0ng!Password#2026",
  "fullName": "Lê Văn Cường",
  "phone": "0987654321",
  "roleIds": ["rol_member_01"]
}
```
- **Response Thành công (`201 Created`, kèm header `Location: /api/v1/users/usr_01JDF9...`):**
```json
{
  "data": {
    "id": "usr_01JDF9A1B2",
    "email": "cuong.le@example.edu.vn",
    "fullName": "Lê Văn Cường",
    "phone": "0987654321",
    "status": "active",
    "roles": ["MEMBER"],
    "createdAt": "2026-11-26T07:25:00Z"
  }
}
```
- **Tất cả lỗi có thể xảy ra:**
  - `400 Bad Request` (`VALIDATION_ERROR`): Thiếu `email`/`password`/`fullName`, email sai định dạng, mật khẩu yếu (< 8 ký tự, thiếu chữ hoa/số/ký tự đặc biệt).
  - `401 Unauthorized` (`UNAUTHORIZED`): Token không hợp lệ.
  - `403 Forbidden` (`PERMISSION_ESCALATION_DENIED` / `FORBIDDEN`): Thiếu quyền `users:create`, hoặc cố gán vai trò chứa quyền mà người tạo không sở hữu (vi phạm BR-02).
    ```json
    { "error": { "code": "PERMISSION_ESCALATION_DENIED", "message": "Bạn không thể gán vai trò chứa quyền vượt quá phạm vi quyền của mình.", "traceId": "req_05", "timestamp": "2026-11-26T07:25:01Z" } }
    ```
  - `404 Not Found` (`ROLE_NOT_FOUND`): Một trong các `roleIds` không tồn tại.
  - `409 Conflict` (`EMAIL_ALREADY_EXISTS`): Email đã tồn tại trong hệ thống (BR-01).
    ```json
    { "error": { "code": "EMAIL_ALREADY_EXISTS", "message": "Email đã được sử dụng bởi tài khoản khác.", "details": [{ "field": "email", "issue": "Giá trị phải là duy nhất." }], "traceId": "req_06", "timestamp": "2026-11-26T07:25:02Z" } }
    ```
  - `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`): Quá giới hạn tần suất.
  - `500 Internal Server Error` (`INTERNAL_ERROR`): Lỗi máy chủ.

---

### Endpoint 5: Khóa / Mở khóa Tài khoản Người dùng
- **Method & URI:** `PATCH /api/v1/users/{userId}/status`
- **Quyền yêu cầu:** `users:lock`.
- **Request Body:**
```json
{
  "status": "locked",
  "reason": "Vi phạm quy định truy cập hệ thống"
}
```
*(Giá trị `status` hợp lệ: `"locked"` hoặc `"active"`.)*
- **Response Thành công (`200 OK`):**
```json
{
  "data": {
    "id": "usr_01J9X8K2M0",
    "status": "locked",
    "updatedAt": "2026-11-26T07:30:00Z"
  }
}
```
- **Tất cả lỗi có thể xảy ra:**
  - `400 Bad Request` (`VALIDATION_ERROR`): `status` không thuộc `["active", "locked"]`.
  - `401 Unauthorized` (`UNAUTHORIZED`): Token không hợp lệ.
  - `403 Forbidden` (`FORBIDDEN` / `SELF_LOCK_FORBIDDEN`): Thiếu quyền `users:lock` hoặc tự khóa tài khoản của chính mình (BR-03).
  - `404 Not Found` (`USER_NOT_FOUND`): Không tìm thấy `userId`.
  - `409 Conflict` (`LAST_SUPER_ADMIN`): Không thể khóa vì đây là quản trị viên tối cao đang hoạt động cuối cùng (BR-04).
  - `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`): Quá giới hạn tần suất.
  - `500 Internal Server Error` (`INTERNAL_ERROR`): Lỗi máy chủ.

---

### Endpoint 6: Xóa Người dùng (Xóa mềm)
- **Method & URI:** `DELETE /api/v1/users/{userId}`
- **Quyền yêu cầu:** `users:delete`.
- **Response Thành công:** `204 No Content` (đánh dấu `status = "deleted"`, thu hồi toàn bộ Refresh Token và ghi nhật ký kiểm toán BR-08).
- **Tất cả lỗi có thể xảy ra:**
  - `401 Unauthorized` (`UNAUTHORIZED`): Token không hợp lệ.
  - `403 Forbidden` (`FORBIDDEN` / `SELF_DELETE_FORBIDDEN`): Thiếu quyền `users:delete` hoặc tự xóa tài khoản của chính mình (BR-03).
  - `404 Not Found` (`USER_NOT_FOUND`): Không tìm thấy người dùng.
  - `409 Conflict` (`LAST_SUPER_ADMIN`): Không thể xóa quản trị viên tối cao đang hoạt động cuối cùng (BR-04).
  - `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`): Quá giới hạn tần suất.
  - `500 Internal Server Error` (`INTERNAL_ERROR`): Lỗi máy chủ.

---

### Endpoint 7: Gán Vai trò cho Người dùng *(Bắt buộc)*
- **Method & URI:** `POST /api/v1/users/{userId}/roles`
- **Quyền yêu cầu:** `users:roles:assign`.
- **Request Body:**
```json
{
  "roleId": "rol_auditor_01"
}
```
- **Response Thành công (`201 Created`):**
```json
{
  "data": {
    "userId": "usr_01J9X8K2M0",
    "roleId": "rol_auditor_01",
    "roleCode": "AUDITOR",
    "assignedBy": "usr_01ADMIN001",
    "assignedAt": "2026-11-26T07:35:00Z"
  }
}
```
- **Tất cả lỗi có thể xảy ra:**
  - `400 Bad Request` (`VALIDATION_ERROR`): Thiếu `roleId` hoặc sai định dạng UUID/ID.
  - `401 Unauthorized` (`UNAUTHORIZED`): Token không hợp lệ.
  - `403 Forbidden` (`FORBIDDEN` / `PERMISSION_ESCALATION_DENIED`): Thiếu quyền `users:roles:assign`, hoặc vai trò cần gán có chứa quyền mà người thực hiện không có (BR-02).
  - `404 Not Found` (`USER_NOT_FOUND` / `ROLE_NOT_FOUND`): `userId` hoặc `roleId` không tồn tại.
  - `409 Conflict` (`ROLE_ALREADY_ASSIGNED` / `USER_DELETED`): Người dùng đã có vai trò này rồi, hoặc tài khoản đã bị xóa.
    ```json
    { "error": { "code": "ROLE_ALREADY_ASSIGNED", "message": "Người dùng đã được gán vai trò này trước đó.", "traceId": "req_07", "timestamp": "2026-11-26T07:35:01Z" } }
    ```
  - `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`): Quá giới hạn tần suất.
  - `500 Internal Server Error` (`INTERNAL_ERROR`): Lỗi máy chủ.

---

### Endpoint 8: Cập nhật Tập quyền của Vai trò *(Bắt buộc)*
- **Method & URI:** `PUT /api/v1/roles/{roleId}/permissions`
- **Quyền yêu cầu:** `roles:permissions:update`.
- **Request Body (Idempotent — thay thế toàn bộ tập quyền của vai trò):**
```json
{
  "permissionCodes": [
    "users:read",
    "users:roles:read",
    "roles:read",
    "audit-logs:read"
  ]
}
```
- **Response Thành công (`200 OK`):**
```json
{
  "data": {
    "roleId": "rol_custom_09",
    "roleCode": "SUPPORT_LEAD",
    "permissions": [
      "users:read",
      "users:roles:read",
      "roles:read",
      "audit-logs:read"
    ],
    "updatedAt": "2026-11-26T07:40:00Z"
  }
}
```
- **Tất cả lỗi có thể xảy ra:**
  - `400 Bad Request` (`VALIDATION_ERROR`): `permissionCodes` không phải mảng hoặc chứa phần tử rỗng.
  - `401 Unauthorized` (`UNAUTHORIZED`): Token không hợp lệ.
  - `403 Forbidden` (`FORBIDDEN` / `PERMISSION_ESCALATION_DENIED` / `SYSTEM_ROLE_IMMUTABLE`):
    - Thiếu quyền `roles:permissions:update`.
    - Cố cấp quyền mà bản thân không có (BR-02).
    - Cố thay đổi tập quyền của vai trò mặc định hệ thống (`isSystem: true`, BR-05).
    ```json
    { "error": { "code": "SYSTEM_ROLE_IMMUTABLE", "message": "Không được phép thay đổi tập quyền của vai trò mặc định hệ thống.", "traceId": "req_08", "timestamp": "2026-11-26T07:40:01Z" } }
    ```
  - `404 Not Found` (`ROLE_NOT_FOUND`): `roleId` không tồn tại.
  - `422 Unprocessable Entity` (`INVALID_PERMISSION_CODE`): Có mã quyền không nằm trong danh mục quyền cố định của hệ thống (FR-08).
    ```json
    { "error": { "code": "INVALID_PERMISSION_CODE", "message": "Tồn tại mã quyền không hợp lệ.", "details": [{ "field": "permissionCodes[2]", "issue": "Quyền 'users:hack' không tồn tại trong hệ thống." }], "traceId": "req_09", "timestamp": "2026-11-26T07:40:02Z" } }
    ```
  - `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`): Quá giới hạn tần suất.
  - `500 Internal Server Error` (`INTERNAL_ERROR`): Lỗi máy chủ.

---

### Endpoint 9: Xóa Vai trò *(Bắt buộc)*
- **Method & URI:** `DELETE /api/v1/roles/{roleId}`
- **Quyền yêu cầu:** `roles:delete`.
- **Response Thành công:** `204 No Content` (ghi nhật ký kiểm toán theo BR-08).
- **Tất cả lỗi có thể xảy ra:**
  - `401 Unauthorized` (`UNAUTHORIZED`): Token không hợp lệ.
  - `403 Forbidden` (`FORBIDDEN` / `SYSTEM_ROLE_IMMUTABLE`): Thiếu quyền `roles:delete`, hoặc vai trò là vai trò mặc định của hệ thống (`isSystem: true`, vi phạm BR-05).
  - `404 Not Found` (`ROLE_NOT_FOUND`): Không tìm thấy vai trò `roleId`.
  - `409 Conflict` (`ROLE_IN_USE`): Vai trò đang được gán cho ít nhất một người dùng (vi phạm BR-06).
    ```json
    {
      "error": {
        "code": "ROLE_IN_USE",
        "message": "Không thể xóa vai trò đang được gán cho người dùng.",
        "details": [{ "field": "roleId", "issue": "Hiện có 12 người dùng đang giữ vai trò này." }],
        "traceId": "req_10",
        "timestamp": "2026-11-26T07:45:00Z"
      }
    }
    ```
  - `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`): Quá giới hạn tần suất.
  - `500 Internal Server Error` (`INTERNAL_ERROR`): Lỗi máy chủ.

---

### Endpoint 10: Xem Nhật ký Kiểm toán
- **Method & URI:** `GET /api/v1/audit-logs`
- **Quyền yêu cầu:** `audit-logs:read`.
- **Query Parameters:** `actorId`, `action` (ví dụ `USER_CREATED`, `ROLE_ASSIGNED`, `LOGIN_FAILED`), `from`, `to` (`ISO 8601 UTC`), `cursor` (tùy chọn), `page`, `limit` (mặc định `50`, tối đa `100`).
- **Ví dụ Request:**
  `GET /api/v1/audit-logs?actorId=usr_01ADMIN001&action=ROLE_ASSIGNED&from=2026-11-01T00:00:00Z&to=2026-11-26T23:59:59Z&limit=50`
- **Response Thành công (`200 OK`):**
```json
{
  "data": [
    {
      "id": "log_01JDF9Z001",
      "actor": {
        "id": "usr_01ADMIN001",
        "email": "root@example.edu.vn"
      },
      "action": "ROLE_ASSIGNED",
      "targetType": "user",
      "targetId": "usr_01J9X8K2M0",
      "metadata": { "roleCode": "AUDITOR" },
      "ipAddress": "203.113.130.12",
      "createdAt": "2026-11-26T07:35:00Z"
    }
  ],
  "meta": {
    "pagination": {
      "limit": 50,
      "nextCursor": "cur_01JDF9Z001",
      "hasNext": true
    }
  }
}
```
- **Tất cả lỗi có thể xảy ra:**
  - `400 Bad Request` (`INVALID_QUERY_PARAM`): `from > to`, định dạng ngày sai chuẩn ISO 8601, `limit > 100`, hoặc `cursor` không hợp lệ.
  - `401 Unauthorized` (`UNAUTHORIZED`): Token không hợp lệ.
  - `403 Forbidden` (`FORBIDDEN`): Thiếu quyền `audit-logs:read`.
  - `429 Too Many Requests` (`RATE_LIMIT_EXCEEDED`): Quá giới hạn tần suất.
  - `500 Internal Server Error` (`INTERNAL_ERROR`): Lỗi máy chủ.

---

## 6. Chính sách CORS, Giới hạn Tần suất (Rate Limiting) & Cache

### 6.1. Chính sách CORS (Cross-Origin Resource Sharing)
Do frontend chạy ở `https://admin.example.edu.vn` gọi sang backend ở `https://api.iam.example.edu.vn`, server cấu hình whitelist chính xác:
- `Access-Control-Allow-Origin: https://admin.example.edu.vn` *(tuyệt đối không dùng `*`)*
- `Vary: Origin`
- `Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS`
- `Access-Control-Allow-Headers: Authorization, Content-Type, X-Request-Id`
- `Access-Control-Expose-Headers: X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset, Retry-After, Location`
- `Access-Control-Max-Age: 86400` *(cache kết quả preflight 24 giờ để giảm request `OPTIONS`)*

**Ví dụ Request & Response Preflight (`OPTIONS`):**
```http
OPTIONS /api/v1/users/usr_01J9X8K2M0/status HTTP/1.1
Host: api.iam.example.edu.vn
Origin: https://admin.example.edu.vn
Access-Control-Request-Method: PATCH
Access-Control-Request-Headers: authorization, content-type
```
```http
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://admin.example.edu.vn
Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
Access-Control-Allow-Headers: Authorization, Content-Type, X-Request-Id
Access-Control-Max-Age: 86400
Vary: Origin
```

### 6.2. Giới hạn Tần suất (Rate Limiting)
- **Endpoint nhạy cảm (`POST /api/v1/auth/login`):**
  - Theo quy tắc BR-09: khóa tạm thời **15 phút** nếu đăng nhập sai quá **5 lần liên tiếp trong 15 phút** (tính theo cặp `email` + IP).
  - Giới hạn tổng quát theo IP: tối đa `20 requests / phút`.
- **Các API đã xác thực khác:** Tối đa `120 requests / phút / userId` (Sliding Window).
- **Header trả về trên mọi response:**
  - `X-RateLimit-Limit: 120`
  - `X-RateLimit-Remaining: 118`
  - `X-RateLimit-Reset: 1795677660`
- **Khi vượt ngưỡng (`429 Too Many Requests`):** Bắt buộc trả kèm `Retry-After: <seconds>` để client tự động đợi trước khi gửi lại request.

### 6.3. Chính sách Cache (HTTP Caching)

| Nhóm Endpoint | Header Cache | Lý do |
| :--- | :--- | :--- |
| `/api/v1/auth/*`, `/api/v1/me*`, `/api/v1/users*`, `/api/v1/audit-logs` | `Cache-Control: no-store` | Chứa dữ liệu nhạy cảm, token và yêu cầu hiệu lực phân quyền tức thì (BR-07); cấm lưu cache ở trình duyệt lẫn proxy. |
| `GET /api/v1/permissions` | `Cache-Control: private, max-age=3600` + `ETag: "perm-v1"` | Danh mục quyền cố định ít thay đổi (FR-08); hỗ trợ conditional request `If-None-Match` -> `304 Not Modified` giúp giảm tải server. |
| `GET /api/v1/roles*` | `Cache-Control: no-cache` + `Vary: Authorization, Origin` | Cho phép kiểm tra lại `ETag` với server trước khi dùng bản sao, tránh dữ liệu cũ khi vừa cập nhật quyền. |
