require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Permission = require("./models/Permission");
const Role = require("./models/Role");
const User = require("./models/User");

const PERMISSIONS = [
  ["users:read", "Xem danh sách và chi tiết người dùng"],
  ["users:create", "Tạo người dùng"],
  ["users:update", "Sửa thông tin, khóa/mở khóa người dùng"],
  ["users:delete", "Xóa người dùng"],
  ["roles:read", "Xem role và quyền của role"],
  ["roles:create", "Tạo role"],
  ["roles:update", "Sửa role, thay bộ quyền của role"],
  ["roles:delete", "Xóa role"],
  ["roles:assign", "Gán / gỡ role cho người dùng"],
  ["permissions:read", "Xem danh mục quyền"],
].map(([code, description]) => ({
  code,
  resource: code.split(":")[0],
  action: code.split(":")[1],
  description,
}));

const ROLES = [
  {
    code: "super-admin",
    name: "Quản trị viên tối cao",
    description: "Toàn quyền quản trị hệ thống",
    isSystem: true,
    permissions: PERMISSIONS.map((p) => p.code),
  },
  {
    code: "user-manager",
    name: "Quản lý người dùng",
    description: "Quản lý danh sách, thông tin và gán vai trò cho người dùng",
    isSystem: true,
    permissions: ["users:read", "users:create", "users:update", "roles:read", "roles:assign", "permissions:read"],
  },
  {
    code: "auditor",
    name: "Kiểm toán viên",
    description: "Chỉ xem danh sách người dùng, vai trò và danh mục quyền",
    isSystem: true,
    permissions: ["users:read", "roles:read", "permissions:read"],
  },
  {
    code: "member",
    name: "Thành viên",
    description: "Người dùng thông thường, chỉ xem hồ sơ cá nhân",
    isSystem: true,
    permissions: [],
  },
  // Vai trò tự tạo (không phải hệ thống) theo yêu cầu Mục 1.11
  {
    code: "tro-giang",
    name: "Trợ giảng",
    description: "Hỗ trợ xem danh sách người dùng và vai trò",
    isSystem: false,
    permissions: ["users:read", "roles:read"],
  },
];

const USERS = [
  // 1. Bản thân ở vị trí đầu tiên (super-admin)
  { email: "20235299@sis.hust.edu.vn", fullName: "Hà Tuấn Dũng", phone: "+84912345678", password: "Admin@2026", roles: ["super-admin"] },

  // 2. Thành viên nhóm BTL (ít nhất 1 user-manager, 1 auditor) -> BẠN SỬA TÊN/EMAIL THẬT
  { email: "Bao@sis.hust.edu.vn", fullName: "Nguyễn Tuan Bao", phone: "+84912345601", password: "User@2026", roles: ["user-manager"] },
  { email: "Quan@sis.hust.edu.vn", fullName: "Nguyen Thi Quan", phone: "+84912345602", password: "User@2026", roles: ["auditor"] },

  // 3. Các bạn xung quanh (member + 1 người mang vai trò tự tạo tro-giang) -> BẠN SỬA TÊN/EMAIL THẬT
  { email: "Phu@sis.hust.edu.vn", fullName: "Phụ Béo Bỏng", phone: "+84912345603", password: "User@2026", roles: ["member", "tro-giang"] },
  { email: "My@sis.hust.edu.vn", fullName: "Hoàng Hà My", phone: "+84912345604", password: "User@2026", roles: ["member"] },
  { email: "Quang@sis.hust.edu.vn", fullName: "Phạm Thế Quang", phone: null, password: "User@2026", roles: ["member"] },

  // 4. Bốn tài khoản riêng để giảng viên kiểm tra (Mục 1.2 Báo cáo)
  { email: "Tuan.admin@hust.edu.vn", fullName: "Nguyễn Mạnh Tuấn (Super Admin)", phone: null, password: "GvTest@2026", roles: ["super-admin"] },
  { email: "Tuan.manager@hust.edu.vn", fullName: "Nguyễn Mạnh Tuấn (User Manager)", phone: null, password: "GvTest@2026", roles: ["user-manager"] },
  { email: "Tuan.auditor@hust.edu.vn", fullName: "Nguyễn Mạnh Tuấn (Auditor)", phone: null, password: "GvTest@2026", roles: ["auditor"] },
  { email: "Tuan.member@hust.edu.vn", fullName: "Nguyễn Mạnh Tuấn (Member)", phone: null, password: "GvTest@2026", roles: ["member"] },
];

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  await Promise.all([Permission.deleteMany({}), Role.deleteMany({}), User.deleteMany({})]);
  await Promise.all([Permission.init(), Role.init(), User.init()]); // tạo unique index

  await Permission.insertMany(PERMISSIONS);
  const roles = await Role.insertMany(ROLES);
  const roleId = Object.fromEntries(roles.map((r) => [r.code, r._id]));

  for (const u of USERS) {
    await User.create({
      email: u.email,
      fullName: u.fullName,
      phone: u.phone ?? null,
      passwordHash: await bcrypt.hash(u.password, 10),
      roles: u.roles.map((code) => roleId[code]),
    });
  }

  console.log(`Đã tạo ${PERMISSIONS.length} quyền, ${roles.length} role, ${USERS.length} người dùng.`);
  await mongoose.disconnect();
})();
