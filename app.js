/*
╔══════════════════════════════════════════════════════════════════╗
║  HỆ THỐNG QUẢN LÝ TRUNG TÂM DẠY HỌC - OFFLINE                    ║
║  File: app.js                                                     ║
║  Phiên bản: 1.0.0                                                ║
║  Ngày tạo: 12/01/2026                                            ║
║                                                                   ║
║  MÔ TẢ:                                                           ║
║  - Chứa toàn bộ logic JavaScript của hệ thống                    ║
║  - Được liên kết từ index.html                                   ║
║                                                                   ║
║  CẤU TRÚC FILE:                                                   ║
║  ┌─ PHẦN 1: CẤU HÌNH HỆ THỐNG                                    ║
║  ├─ PHẦN 2: HELPER FUNCTIONS                                     ║
║  ├─ PHẦN 3: DATA MANAGEMENT (LocalStorage)                       ║
║  ├─ PHẦN 4: DỮ LIỆU MẪU                                          ║
║  ├─ PHẦN 5: AUTHENTICATION (Đăng nhập/Phân quyền)                ║
║  ├─ PHẦN 6: UI MANAGEMENT (Giao diện)                            ║
║  ├─ PHẦN 7: PAGE MODULES (Các trang)                             ║
║  └─ PHẦN 8: KHỞI ĐỘNG HỆ THỐNG                                   ║
╚══════════════════════════════════════════════════════════════════╝
*/

'use strict';

// ════════════════════════════════════════════════════════════════
// PHẦN 1: CẤU HÌNH HỆ THỐNG
// ════════════════════════════════════════════════════════════════

/**
 * Cấu hình chung của hệ thống
 * Thay đổi các giá trị ở đây sẽ ảnh hưởng toàn bộ ứng dụng
 */
const APP_CONFIG = {
    // Thông tin ứng dụng
    appName: 'Hệ thống Quản lý Trung tâm Dạy học',
    appVersion: '1.0.0',
    appMode: 'offline',

    // Thông tin trung tâm mặc định
    centerName: 'Trung tâm Dạy học ABC',
    centerPhone: '0901234567',
    centerEmail: 'contact@trungtamabc.edu.vn',
    centerAddress: '123 Đường XYZ, Quận 1, TP.HCM',

    // Cấu hình localStorage
    storagePrefix: 'ttdh_',  // Tiền tố cho tất cả key trong localStorage

    // Cấu hình bảo mật
    sessionTimeout: 8 * 60 * 60 * 1000,  // 8 giờ (milliseconds)
    passwordMinLength: 6,

    // Cấu hình backup
    autoBackupEnabled: true,
    autoBackupInterval: 'daily',  // hourly, daily, weekly
    maxBackupFiles: 7,

    // Cấu hình phân trang
    defaultPageSize: 10,
    pageSizeOptions: [10, 25, 50, 100],
};

/**
 * Danh sách các key trong localStorage
 * Mỗi bảng dữ liệu có 1 key riêng
 */
const STORAGE_KEYS = {
    // Dữ liệu chính
    users: 'users',               // Tài khoản người dùng
    students: 'students',         // Học viên
    parents: 'parents',           // Phụ huynh
    teachers: 'teachers',         // Giáo viên
    subjects: 'subjects',         // Môn học
    rooms: 'rooms',               // Phòng học
    classes: 'classes',           // Lớp học

    // 🆕 THÊM DÒNG NÀY
    classSchedules: 'classSchedules',   // Lịch học định kỳ TASK 1.2: CLASS_SCHEDULE + PageClasses

    // Nghiệp vụ
    enrollments: 'enrollments',   // Đăng ký học
    sessions: 'sessions',         // Buổi học
    attendance: 'attendance',     // Điểm danh
    makeupRequests: 'makeupRequests', // Yêu cầu học bù
    tuitions: 'tuitions',         // Hóa đơn học phí
    payments: 'payments',         // Thanh toán
    evaluations: 'evaluations',   // Đánh giá
    promotions: 'promotions',     // Khuyến mãi

    // Hệ thống
    messages: 'messages',         // Tin nhắn/Sổ liên lạc
    activityLogs: 'activityLogs', // Lịch sử hoạt động
    settings: 'settings',         // Cài đặt
    permissions: 'permissions',   // Phân quyền
    backupHistory: 'backupHistory', // Lịch sử backup
};

/**
 * Định nghĩa các trạng thái (Status)
 * Sử dụng thống nhất trong toàn hệ thống
 */
const STATUS = {
    // Trạng thái học viên
    STUDENT: {
        TRIAL: 'trial',           // Học thử
        ACTIVE: 'active',         // Đang học
        SUSPENDED: 'suspended',   // Tạm nghỉ/Bảo lưu
        COMPLETED: 'completed',   // Đã hoàn thành
        DROPPED: 'dropped',       // Đã nghỉ học
    },

    // Trạng thái lớp học
    CLASS: {
        UPCOMING: 'upcoming',     // Sắp mở
        ACTIVE: 'active',         // Đang dạy
        COMPLETED: 'completed',   // Đã kết thúc
        CANCELLED: 'cancelled',   // Đã hủy
    },

    // Trạng thái buổi học
    SESSION: {
        SCHEDULED: 'scheduled',   // Đã lên lịch
        COMPLETED: 'completed',   // Đã hoàn thành
        CANCELLED: 'cancelled',   // Đã hủy
        MAKEUP: 'makeup',         // Buổi học bù
    },

    // Trạng thái điểm danh (10 trạng thái)
    ATTENDANCE: {
        PRESENT: 'present',               // ✅ Có mặt
        ABSENT_EXCUSED: 'absent_excused', // 📝 Vắng có phép
        ABSENT_UNEXCUSED: 'absent_unexcused', // ❌ Vắng không phép
        LATE: 'late',                     // ⏰ Đi muộn
        EARLY_LEAVE: 'early_leave',       // 🚪 Về sớm
        MAKEUP: 'makeup',                 // 🔄 Học bù
        MAKEUP_TEACH: 'makeup_teach',     // 👨‍🏫 Dạy bù
        TRIAL: 'trial',                   // 🎧 Dự thính
        SUSPENDED: 'suspended',           // ⏸️ Bảo lưu
        COMPENSATED: 'compensated',       // ✔️ Đã bù
    },

    // Trạng thái học bù
    MAKEUP: {
        PENDING: 'pending',       // Chờ xử lý
        APPROVED: 'approved',     // Đã duyệt
        SCHEDULED: 'scheduled',   // Đã xếp lịch
        COMPLETED: 'completed',   // Đã học bù
        REJECTED: 'rejected',     // Từ chối
        EXPIRED: 'expired',       // Hết hạn
    },

    // Trạng thái thanh toán
    PAYMENT: {
        UNPAID: 'unpaid',         // Chưa thanh toán
        PARTIAL: 'partial',       // Thanh toán một phần
        PAID: 'paid',             // Đã thanh toán đủ
        OVERDUE: 'overdue',       // Quá hạn
    },

    // Trạng thái chung
    GENERAL: {
        ACTIVE: 'active',         // Hoạt động
        INACTIVE: 'inactive',     // Không hoạt động
    },
};

/**
 * Định nghĩa vai trò người dùng và quyền hạn
 */
const USER_ROLES = {
    ADMIN: {
        code: 'admin',
        name: 'Quản trị viên',
        description: 'Toàn quyền quản lý hệ thống',
    },
    MANAGER: {
        code: 'manager',
        name: 'Quản lý',
        description: 'Xem báo cáo, quản lý học viên/lớp/học phí',
    },
    STAFF: {
        code: 'staff',
        name: 'Nhân viên',
        description: 'Nhập liệu: Học viên, điểm danh, thu học phí',
    },
    TEACHER: {
        code: 'teacher',
        name: 'Giáo viên',
        description: 'Xem lớp mình dạy, điểm danh, đánh giá học viên',
    },
};

/**
 * Định nghĩa quyền cho từng module
 */
const PERMISSIONS = {
    // Quản lý cơ bản
    students: { view: true, create: true, update: true, delete: true, export: true },
    parents: { view: true, create: true, update: true, delete: true, export: true },
    teachers: { view: true, create: true, update: true, delete: true, export: true },
    classes: { view: true, create: true, update: true, delete: true, export: true },
    subjects: { view: true, create: true, update: true, delete: true, export: true },
    rooms: { view: true, create: true, update: true, delete: true, export: true },

    // Nghiệp vụ
    enrollments: { view: true, create: true, update: true, delete: true, export: true },
    attendance: { view: true, create: true, update: true, delete: true, export: true },
    makeup: { view: true, create: true, update: true, delete: true, export: true },
    tuition: { view: true, create: true, update: true, delete: true, export: true },
    payments: { view: true, create: true, update: true, delete: true, export: true },
    evaluations: { view: true, create: true, update: true, delete: true, export: true },
    promotions: { view: true, create: true, update: true, delete: true, export: true },

    // Báo cáo
    reports: { view: true, export: true },
    contactBook: { view: true, create: true, export: true },
    statistics: { view: true, export: true },

    // Hệ thống
    users: { view: true, create: true, update: true, delete: true },
    backup: { view: true, create: true, restore: true },
    settings: { view: true, update: true },
    centerInfo: { view: true, update: true },
};

/**
 * Ma trận phân quyền mặc định theo vai trò
 */
const DEFAULT_ROLE_PERMISSIONS = {
    admin: {
        // Admin có toàn quyền
        ...Object.keys(PERMISSIONS).reduce((acc, key) => {
            acc[key] = { ...PERMISSIONS[key] };
            return acc;
        }, {}),
    },
    manager: {
        students: { view: true, create: true, update: true, delete: false, export: true },
        parents: { view: true, create: true, update: true, delete: false, export: true },
        teachers: { view: true, create: false, update: false, delete: false, export: true },
        classes: { view: true, create: true, update: true, delete: false, export: true },
        subjects: { view: true, create: false, update: false, delete: false, export: true },
        rooms: { view: true, create: false, update: false, delete: false, export: true },
        enrollments: { view: true, create: true, update: true, delete: false, export: true },
        attendance: { view: true, create: true, update: true, delete: false, export: true },
        makeup: { view: true, create: true, update: true, delete: false, export: true },
        tuition: { view: true, create: true, update: true, delete: false, export: true },
        payments: { view: true, create: true, update: true, delete: false, export: true },
        evaluations: { view: true, create: true, update: true, delete: false, export: true },
        promotions: { view: true, create: true, update: true, delete: false, export: true },
        reports: { view: true, export: true },
        contactBook: { view: true, create: true, export: true },
        statistics: { view: true, export: true },
        users: { view: false, create: false, update: false, delete: false },
        backup: { view: true, create: true, restore: false },
        settings: { view: true, update: false },
        centerInfo: { view: true, update: false },
    },
    staff: {
        students: { view: true, create: true, update: true, delete: false, export: true },
        parents: { view: true, create: true, update: true, delete: false, export: true },
        teachers: { view: true, create: false, update: false, delete: false, export: false },
        classes: { view: true, create: false, update: false, delete: false, export: true },
        subjects: { view: true, create: false, update: false, delete: false, export: false },
        rooms: { view: true, create: false, update: false, delete: false, export: false },
        enrollments: { view: true, create: true, update: true, delete: false, export: true },
        attendance: { view: true, create: true, update: true, delete: false, export: true },
        makeup: { view: true, create: true, update: false, delete: false, export: false },
        tuition: { view: true, create: true, update: true, delete: false, export: true },
        payments: { view: true, create: true, update: true, delete: false, export: true },
        evaluations: { view: true, create: false, update: false, delete: false, export: false },
        promotions: { view: true, create: false, update: false, delete: false, export: false },
        reports: { view: false, export: false },
        contactBook: { view: true, create: true, export: false },
        statistics: { view: false, export: false },
        users: { view: false, create: false, update: false, delete: false },
        backup: { view: false, create: false, restore: false },
        settings: { view: false, update: false },
        centerInfo: { view: true, update: false },
    },
    teacher: {
        students: { view: true, create: false, update: false, delete: false, export: false },
        parents: { view: true, create: false, update: false, delete: false, export: false },
        teachers: { view: false, create: false, update: false, delete: false, export: false },
        classes: { view: true, create: false, update: false, delete: false, export: false },
        subjects: { view: true, create: false, update: false, delete: false, export: false },
        rooms: { view: true, create: false, update: false, delete: false, export: false },
        enrollments: { view: true, create: false, update: false, delete: false, export: false },
        attendance: { view: true, create: true, update: true, delete: false, export: true },
        makeup: { view: true, create: false, update: true, delete: false, export: false },
        tuition: { view: false, create: false, update: false, delete: false, export: false },
        payments: { view: false, create: false, update: false, delete: false, export: false },
        evaluations: { view: true, create: true, update: true, delete: false, export: true },
        promotions: { view: false, create: false, update: false, delete: false, export: false },
        reports: { view: true, export: true },
        contactBook: { view: true, create: true, export: false },
        statistics: { view: false, export: false },
        users: { view: false, create: false, update: false, delete: false },
        backup: { view: false, create: false, restore: false },
        settings: { view: false, update: false },
        centerInfo: { view: true, update: false },
    },
};


// ════════════════════════════════════════════════════════════════
// PHẦN 2: HELPER FUNCTIONS - HÀM HỖ TRỢ
// ════════════════════════════════════════════════════════════════

/**
 * Tạo ID duy nhất
 * @param {string} prefix - Tiền tố cho ID (vd: 'ST', 'GV', 'LH')
 * @returns {string} ID duy nhất
 * @example generateId('ST') => 'ST1705123456789'
 */
function generateId(prefix = 'ID') {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}${timestamp}${random}`;
}

/**
 * Tạo mã ngắn gọn
 * @param {string} prefix - Tiền tố
 * @param {number} number - Số thứ tự
 * @returns {string} Mã ngắn gọn
 * @example generateCode('HV', 1) => 'HV001'
 */
function generateCode(prefix, number) {
    return `${prefix}${number.toString().padStart(3, '0')}`;
}

/**
 * Lấy ngày hiện tại (format: YYYY-MM-DD)
 * @returns {string} Ngày hiện tại
 */
function getCurrentDate() {
    return new Date().toISOString().split('T')[0];
}

/**
 * Lấy thời gian hiện tại (format: YYYY-MM-DD HH:mm:ss)
 * @returns {string} Thời gian hiện tại
 */
function getCurrentDateTime() {
    const now = new Date();
    return now.toISOString().slice(0, 19).replace('T', ' ');
}

/**
 * Format ngày tháng theo định dạng Việt Nam
 * @param {string|Date} date - Ngày cần format
 * @param {string} format - Định dạng ('date', 'datetime', 'time')
 * @returns {string} Ngày đã format
 * @example formatDate('2026-01-12', 'date') => '12/01/2026'
 */
function formatDate(date, format = 'date') {
    if (!date) return '';

    const d = new Date(date);
    if (isNaN(d.getTime())) return '';

    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const year = d.getFullYear();
    const hours = d.getHours().toString().padStart(2, '0');
    const minutes = d.getMinutes().toString().padStart(2, '0');

    switch (format) {
        case 'date':
            return `${day}/${month}/${year}`;
        case 'datetime':
            return `${day}/${month}/${year} ${hours}:${minutes}`;
        case 'time':
            return `${hours}:${minutes}`;
        case 'iso':
            return d.toISOString().split('T')[0];
        default:
            return `${day}/${month}/${year}`;
    }
}

/**
 * Format số tiền theo định dạng VND
 * @param {number} amount - Số tiền
 * @returns {string} Số tiền đã format
 * @example formatCurrency(1500000) => '1.500.000 ₫'
 */
function formatCurrency(amount) {
    if (amount === null || amount === undefined) return '0 ₫';
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}

/**
 * Format số với dấu phân cách hàng nghìn
 * @param {number} number - Số cần format
 * @returns {string} Số đã format
 * @example formatNumber(1500000) => '1.500.000'
 */
function formatNumber(number) {
    if (number === null || number === undefined) return '0';
    return new Intl.NumberFormat('vi-VN').format(number);
}

/**
 * Tính tuổi từ ngày sinh
 * @param {string} birthDate - Ngày sinh (YYYY-MM-DD)
 * @returns {number} Tuổi
 */
function calculateAge(birthDate) {
    if (!birthDate) return 0;

    const birth = new Date(birthDate);
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--;
    }

    return age;
}

/**
 * Tính số ngày giữa 2 ngày
 * @param {string} startDate - Ngày bắt đầu
 * @param {string} endDate - Ngày kết thúc
 * @returns {number} Số ngày
 */
function daysBetween(startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Thêm ngày vào một ngày
 * @param {string} date - Ngày gốc (YYYY-MM-DD)
 * @param {number} days - Số ngày cần thêm
 * @returns {string} Ngày mới (YYYY-MM-DD)
 */
function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result.toISOString().split('T')[0];
}

/**
 * Lấy tên thứ trong tuần
 * @param {number} dayNumber - Số thứ (0-6, 0 = Chủ nhật)
 * @returns {string} Tên thứ
 */
function getDayName(dayNumber) {
    const days = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    return days[dayNumber] || '';
}

/**
 * Lấy tên tháng
 * @param {number} monthNumber - Số tháng (1-12)
 * @returns {string} Tên tháng
 */
function getMonthName(monthNumber) {
    const months = [
        'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4',
        'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8',
        'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];
    return months[monthNumber - 1] || '';
}

/**
 * Hash mật khẩu bằng SHA-256
 * @param {string} password - Mật khẩu cần hash
 * @returns {Promise<string>} Mật khẩu đã hash
 */
async function hashPassword(password) {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * So sánh mật khẩu với hash
 * @param {string} password - Mật khẩu cần kiểm tra
 * @param {string} hash - Hash để so sánh
 * @returns {Promise<boolean>} Kết quả so sánh
 */
async function verifyPassword(password, hash) {
    const passwordHash = await hashPassword(password);
    return passwordHash === hash;
}

/**
 * Escape HTML để tránh XSS
 * @param {string} text - Text cần escape
 * @returns {string} Text đã escape
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Validate email
 * @param {string} email - Email cần kiểm tra
 * @returns {boolean} Kết quả
 */
function isValidEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

/**
 * Validate số điện thoại Việt Nam
 * @param {string} phone - Số điện thoại cần kiểm tra
 * @returns {boolean} Kết quả
 */
function isValidPhone(phone) {
    const regex = /^(0|\+84)[0-9]{9,10}$/;
    return regex.test(phone.replace(/\s|-/g, ''));
}

/**
 * Chuyển đổi string thành slug (URL friendly)
 * @param {string} text - Text cần chuyển
 * @returns {string} Slug
 */
function toSlug(text) {
    if (!text) return '';

    // Chuyển tiếng Việt có dấu thành không dấu
    const from = 'àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ';
    const to = 'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd';

    let slug = text.toLowerCase();

    for (let i = 0; i < from.length; i++) {
        slug = slug.replace(new RegExp(from[i], 'g'), to[i]);
    }

    return slug
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .trim();
}

/**
 * Debounce function
 * @param {Function} func - Function cần debounce
 * @param {number} wait - Thời gian chờ (ms)
 * @returns {Function} Debounced function
 */
function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Deep clone object
 * @param {Object} obj - Object cần clone
 * @returns {Object} Object đã clone
 */
function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
}

/**
 * Kiểm tra object rỗng
 * @param {Object} obj - Object cần kiểm tra
 * @returns {boolean} Kết quả
 */
function isEmpty(obj) {
    if (!obj) return true;
    if (Array.isArray(obj)) return obj.length === 0;
    if (typeof obj === 'object') return Object.keys(obj).length === 0;
    return false;
}

/**
 * Lấy icon theo trạng thái điểm danh
 * @param {string} status - Trạng thái
 * @returns {string} Icon
 */
function getAttendanceIcon(status) {
    const icons = {
        [STATUS.ATTENDANCE.PRESENT]: '✅',
        [STATUS.ATTENDANCE.ABSENT_EXCUSED]: '📝',
        [STATUS.ATTENDANCE.ABSENT_UNEXCUSED]: '❌',
        [STATUS.ATTENDANCE.LATE]: '⏰',
        [STATUS.ATTENDANCE.EARLY_LEAVE]: '🚪',
        [STATUS.ATTENDANCE.MAKEUP]: '🔄',
        [STATUS.ATTENDANCE.MAKEUP_TEACH]: '👨‍🏫',
        [STATUS.ATTENDANCE.TRIAL]: '🎧',
        [STATUS.ATTENDANCE.SUSPENDED]: '⏸️',
        [STATUS.ATTENDANCE.COMPENSATED]: '✔️',
    };
    return icons[status] || '❓';
}

/**
 * Lấy tên trạng thái điểm danh
 * @param {string} status - Trạng thái
 * @returns {string} Tên
 */
function getAttendanceName(status) {
    const names = {
        [STATUS.ATTENDANCE.PRESENT]: 'Có mặt',
        [STATUS.ATTENDANCE.ABSENT_EXCUSED]: 'Vắng có phép',
        [STATUS.ATTENDANCE.ABSENT_UNEXCUSED]: 'Vắng không phép',
        [STATUS.ATTENDANCE.LATE]: 'Đi muộn',
        [STATUS.ATTENDANCE.EARLY_LEAVE]: 'Về sớm',
        [STATUS.ATTENDANCE.MAKEUP]: 'Học bù',
        [STATUS.ATTENDANCE.MAKEUP_TEACH]: 'Dạy bù',
        [STATUS.ATTENDANCE.TRIAL]: 'Dự thính',
        [STATUS.ATTENDANCE.SUSPENDED]: 'Bảo lưu',
        [STATUS.ATTENDANCE.COMPENSATED]: 'Đã bù',
    };
    return names[status] || status;
}

console.log('✅ PHẦN 1 & 2: Cấu hình và Helper Functions đã load');


// ════════════════════════════════════════════════════════════════
// PHẦN 3: DATA MANAGEMENT - QUẢN LÝ DỮ LIỆU
// ════════════════════════════════════════════════════════════════

/**
 * StorageManager - Quản lý lưu trữ localStorage
 * Tất cả thao tác với localStorage đều qua đây
 */
const StorageManager = {
    /**
     * Lưu dữ liệu vào localStorage
     * @param {string} key - Tên key
     * @param {*} data - Dữ liệu cần lưu
     * @returns {boolean} Kết quả
     */
    save(key, data) {
        try {
            const fullKey = APP_CONFIG.storagePrefix + key;
            localStorage.setItem(fullKey, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error(`❌ Lỗi lưu dữ liệu [${key}]:`, error);
            return false;
        }
    },

    /**
     * Lấy dữ liệu từ localStorage
     * @param {string} key - Tên key
     * @returns {*} Dữ liệu hoặc null
     */
    get(key) {
        try {
            const fullKey = APP_CONFIG.storagePrefix + key;
            const data = localStorage.getItem(fullKey);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error(`❌ Lỗi đọc dữ liệu [${key}]:`, error);
            return null;
        }
    },

    /**
     * Xóa dữ liệu trong localStorage
     * @param {string} key - Tên key
     */
    remove(key) {
        const fullKey = APP_CONFIG.storagePrefix + key;
        localStorage.removeItem(fullKey);
    },

    /**
     * Xóa tất cả dữ liệu của ứng dụng
     */
    clear() {
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
            if (key.startsWith(APP_CONFIG.storagePrefix)) {
                localStorage.removeItem(key);
            }
        });
        console.log('🗑️ Đã xóa tất cả dữ liệu');
    },

    /**
     * Lấy tất cả key của ứng dụng
     * @returns {string[]} Danh sách key
     */
    getAllKeys() {
        return Object.keys(localStorage)
            .filter(key => key.startsWith(APP_CONFIG.storagePrefix))
            .map(key => key.replace(APP_CONFIG.storagePrefix, ''));
    },

    /**
     * Backup toàn bộ dữ liệu
     * @returns {Object} Dữ liệu backup
     */
    backup() {
        const backup = {
            version: APP_CONFIG.appVersion,
            timestamp: getCurrentDateTime(),
            data: {},
        };

        Object.values(STORAGE_KEYS).forEach(key => {
            backup.data[key] = this.get(key);
        });

        return backup;
    },

    /**
     * Restore dữ liệu từ backup
     * @param {Object} backupData - Dữ liệu backup
     * @returns {boolean} Kết quả
     */
    restore(backupData) {
        try {
            if (!backupData || !backupData.data) {
                throw new Error('Dữ liệu backup không hợp lệ');
            }

            // Xóa dữ liệu hiện tại
            this.clear();

            // Restore từng bảng
            Object.keys(backupData.data).forEach(key => {
                if (backupData.data[key]) {
                    this.save(key, backupData.data[key]);
                }
            });

            console.log('✅ Restore dữ liệu thành công');
            return true;
        } catch (error) {
            console.error('❌ Lỗi restore:', error);
            return false;
        }
    },

    /**
     * Export dữ liệu ra file JSON
     */
    exportToFile() {
        const backup = this.backup();
        const dataStr = JSON.stringify(backup, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `backup_${getCurrentDate().replace(/-/g, '')}_${Date.now()}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        console.log('📦 Đã export backup');
    },

    /**
     * Import dữ liệu từ file JSON
     * @param {File} file - File cần import
     * @returns {Promise<boolean>} Kết quả
     */
    importFromFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const data = JSON.parse(e.target.result);
                    const success = this.restore(data);
                    resolve(success);
                } catch (error) {
                    reject(error);
                }
            };

            reader.onerror = () => reject(reader.error);
            reader.readAsText(file);
        });
    },

    /**
     * Tính dung lượng sử dụng
     * @returns {Object} Thông tin dung lượng
     */
    getStorageInfo() {
        let totalSize = 0;
        let appSize = 0;

        Object.keys(localStorage).forEach(key => {
            const itemSize = localStorage.getItem(key).length * 2; // UTF-16
            totalSize += itemSize;

            if (key.startsWith(APP_CONFIG.storagePrefix)) {
                appSize += itemSize;
            }
        });

        return {
            totalSize: totalSize,
            appSize: appSize,
            totalSizeFormatted: (totalSize / 1024).toFixed(2) + ' KB',
            appSizeFormatted: (appSize / 1024).toFixed(2) + ' KB',
            maxSize: 5 * 1024 * 1024, // 5MB
            usagePercent: ((totalSize / (5 * 1024 * 1024)) * 100).toFixed(2) + '%',
        };
    },
};

/**
 * DataManager - Quản lý CRUD dữ liệu
 * Interface chung cho tất cả các bảng
 */
const DataManager = {
    /**
     * Lấy tất cả records
     * @param {string} tableName - Tên bảng
     * @returns {Array} Danh sách records
     */
    getAll(tableName) {
        return StorageManager.get(tableName) || [];
    },

    /**
     * Lấy 1 record theo ID
     * @param {string} tableName - Tên bảng
     * @param {string} id - ID cần tìm
     * @returns {Object|null} Record hoặc null
     */
    getById(tableName, id) {
        const items = this.getAll(tableName);
        return items.find(item => item.id === id) || null;
    },

    /**
     * Tìm kiếm theo điều kiện
     * @param {string} tableName - Tên bảng
     * @param {Function} predicate - Hàm điều kiện
     * @returns {Array} Danh sách kết quả
     */
    find(tableName, predicate) {
        const items = this.getAll(tableName);
        return items.filter(predicate);
    },

    /**
     * Tìm 1 record theo điều kiện
     * @param {string} tableName - Tên bảng
     * @param {Function} predicate - Hàm điều kiện
     * @returns {Object|null} Record hoặc null
     */
    findOne(tableName, predicate) {
        const items = this.getAll(tableName);
        return items.find(predicate) || null;
    },

    /**
     * Thêm record mới
     * @param {string} tableName - Tên bảng
     * @param {Object} data - Dữ liệu cần thêm
     * @returns {Object} Record đã thêm
     */
    create(tableName, data) {
        const items = this.getAll(tableName);

        // Thêm metadata
        const newItem = {
            ...data,
            id: data.id || generateId(tableName.toUpperCase().substring(0, 2)),
            createdAt: getCurrentDateTime(),
            updatedAt: getCurrentDateTime(),
        };

        items.push(newItem);
        StorageManager.save(tableName, items);

        console.log(`➕ Đã thêm [${tableName}]:`, newItem.id);
        return newItem;
    },

    /**
     * Cập nhật record
     * @param {string} tableName - Tên bảng
     * @param {string} id - ID cần cập nhật
     * @param {Object} data - Dữ liệu mới
     * @returns {Object|null} Record đã cập nhật hoặc null
     */
    update(tableName, id, data) {
        const items = this.getAll(tableName);
        const index = items.findIndex(item => item.id === id);

        if (index === -1) {
            console.error(`❌ Không tìm thấy [${tableName}]:`, id);
            return null;
        }

        // Cập nhật giữ nguyên id và createdAt
        items[index] = {
            ...items[index],
            ...data,
            id: items[index].id,
            createdAt: items[index].createdAt,
            updatedAt: getCurrentDateTime(),
        };

        StorageManager.save(tableName, items);

        console.log(`✏️ Đã cập nhật [${tableName}]:`, id);
        return items[index];
    },

    /**
     * Xóa record
     * @param {string} tableName - Tên bảng
     * @param {string} id - ID cần xóa
     * @returns {boolean} Kết quả
     */
    delete(tableName, id) {
        const items = this.getAll(tableName);
        const index = items.findIndex(item => item.id === id);

        if (index === -1) {
            console.error(`❌ Không tìm thấy [${tableName}]:`, id);
            return false;
        }

        items.splice(index, 1);
        StorageManager.save(tableName, items);

        console.log(`🗑️ Đã xóa [${tableName}]:`, id);
        return true;
    },

    /**
     * Xóa nhiều records
     * @param {string} tableName - Tên bảng
     * @param {string[]} ids - Danh sách ID cần xóa
     * @returns {number} Số records đã xóa
     */
    deleteMany(tableName, ids) {
        const items = this.getAll(tableName);
        const filtered = items.filter(item => !ids.includes(item.id));
        const deletedCount = items.length - filtered.length;

        StorageManager.save(tableName, filtered);

        console.log(`🗑️ Đã xóa ${deletedCount} [${tableName}]`);
        return deletedCount;
    },

    /**
     * Đếm số records
     * @param {string} tableName - Tên bảng
     * @param {Function} predicate - Hàm điều kiện (optional)
     * @returns {number} Số lượng
     */
    count(tableName, predicate = null) {
        const items = this.getAll(tableName);
        if (predicate) {
            return items.filter(predicate).length;
        }
        return items.length;
    },

    /**
     * Tìm kiếm text
     * @param {string} tableName - Tên bảng
     * @param {string} searchText - Text tìm kiếm
     * @param {string[]} fields - Các trường cần tìm
     * @returns {Array} Kết quả
     */
    search(tableName, searchText, fields) {
        if (!searchText) return this.getAll(tableName);

        const items = this.getAll(tableName);
        const lowerSearch = searchText.toLowerCase();

        return items.filter(item => {
            return fields.some(field => {
                const value = item[field];
                if (!value) return false;
                return value.toString().toLowerCase().includes(lowerSearch);
            });
        });
    },

    /**
     * Sắp xếp
     * @param {string} tableName - Tên bảng
     * @param {string} field - Trường cần sắp xếp
     * @param {string} order - Thứ tự ('asc' hoặc 'desc')
     * @returns {Array} Danh sách đã sắp xếp
     */
    sort(tableName, field, order = 'asc') {
        const items = this.getAll(tableName);

        return items.sort((a, b) => {
            let valueA = a[field];
            let valueB = b[field];

            // Xử lý null/undefined
            if (valueA === null || valueA === undefined) return 1;
            if (valueB === null || valueB === undefined) return -1;

            // So sánh
            if (typeof valueA === 'string') {
                valueA = valueA.toLowerCase();
                valueB = valueB.toLowerCase();
            }

            if (order === 'asc') {
                return valueA > valueB ? 1 : valueA < valueB ? -1 : 0;
            } else {
                return valueA < valueB ? 1 : valueA > valueB ? -1 : 0;
            }
        });
    },

    /**
     * Phân trang
     * @param {string} tableName - Tên bảng
     * @param {number} page - Trang hiện tại (bắt đầu từ 1)
     * @param {number} pageSize - Số records mỗi trang
     * @returns {Object} Kết quả phân trang
     */
    paginate(tableName, page = 1, pageSize = APP_CONFIG.defaultPageSize) {
        const items = this.getAll(tableName);
        const totalItems = items.length;
        const totalPages = Math.ceil(totalItems / pageSize);
        const startIndex = (page - 1) * pageSize;
        const endIndex = startIndex + pageSize;

        return {
            data: items.slice(startIndex, endIndex),
            pagination: {
                currentPage: page,
                pageSize: pageSize,
                totalItems: totalItems,
                totalPages: totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1,
            },
        };
    },

    /**
     * Lấy ID tiếp theo
     * @param {string} tableName - Tên bảng
     * @param {string} prefix - Tiền tố
     * @returns {string} ID mới
     */
    getNextId(tableName, prefix) {
        const items = this.getAll(tableName);
        let maxNum = 0;

        items.forEach(item => {
            if (item.code && item.code.startsWith(prefix)) {
                const num = parseInt(item.code.replace(prefix, ''), 10);
                if (num > maxNum) maxNum = num;
            }
        });

        return generateCode(prefix, maxNum + 1);
    },
};

console.log('✅ PHẦN 3: Data Management đã load');
// ════════════════════════════════════════════════════════════════
// PHẦN 4: DỮ LIỆU MẪU (30% - TỐI GIẢN) - TIẾP TỤC
// ════════════════════════════════════════════════════════════════

/**
 * Khởi tạo dữ liệu mẫu
 * Chỉ chạy khi hệ thống chưa có dữ liệu
 */
async function initializeSampleData() {
    // Kiểm tra đã có dữ liệu chưa
    const existingUsers = DataManager.getAll(STORAGE_KEYS.users);
    if (existingUsers && existingUsers.length > 0) {
        console.log('⚠️ Dữ liệu đã tồn tại, bỏ qua khởi tạo');
        return false;
    }

    console.log('🔄 Đang khởi tạo dữ liệu mẫu...');

    // ─────────────────────────────────────────────────────────────
    // 1. TÀI KHOẢN NGƯỜI DÙNG (4 tài khoản)
    // ─────────────────────────────────────────────────────────────
    const adminPassword = await hashPassword('admin123');
    const managerPassword = await hashPassword('qltt123');
    const staffPassword = await hashPassword('nvtt123');
    const teacherPassword = await hashPassword('gv123');

    const users = [
        {
            id: 'USER001',
            username: 'admin',
            password: adminPassword,
            fullName: 'Quản trị viên',
            email: 'admin@trungtam.edu.vn',
            phone: '0901234567',
            role: 'admin',
            status: STATUS.GENERAL.ACTIVE,
            avatar: null,
            lastLogin: null,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'USER002',
            username: 'qltt',
            password: managerPassword,
            fullName: 'Nguyễn Văn Quản',
            email: 'quanly@trungtam.edu.vn',
            phone: '0901234568',
            role: 'manager',
            status: STATUS.GENERAL.ACTIVE,
            avatar: null,
            lastLogin: null,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'USER003',
            username: 'nvtt',
            password: staffPassword,
            fullName: 'Trần Thị Nhân',
            email: 'nhanvien@trungtam.edu.vn',
            phone: '0901234569',
            role: 'staff',
            status: STATUS.GENERAL.ACTIVE,
            avatar: null,
            lastLogin: null,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'USER004',
            username: 'gv001',
            password: teacherPassword,
            fullName: 'Lê Văn Dạy',
            email: 'giaovien@trungtam.edu.vn',
            phone: '0901234570',
            role: 'teacher',
            teacherId: 'GV001', // Liên kết với bảng teachers
            status: STATUS.GENERAL.ACTIVE,
            avatar: null,
            lastLogin: null,
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.users, users);

    // ─────────────────────────────────────────────────────────────
    // 2. MÔN HỌC (5 môn)
    // ─────────────────────────────────────────────────────────────
    const subjects = [
        {
            id: 'MH001',
            code: 'MH001',
            name: 'Cờ vua',
            description: 'Môn cờ vua phát triển tư duy logic cho trẻ em',
            color: '#3b82f6', // Xanh dương
            pricePerSession: 80000,
            sessionDuration: 90, // phút
            status: STATUS.GENERAL.ACTIVE,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'MH002',
            code: 'MH002',
            name: 'Mỹ thuật',
            description: 'Vẽ và tô màu sáng tạo cho trẻ em',
            color: '#f59e0b', // Cam
            pricePerSession: 100000,
            sessionDuration: 90,
            status: STATUS.GENERAL.ACTIVE,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'MH003',
            code: 'MH003',
            name: 'Toán tư duy',
            description: 'Phát triển tư duy toán học và logic',
            color: '#10b981', // Xanh lá
            pricePerSession: 120000,
            sessionDuration: 90,
            status: STATUS.GENERAL.ACTIVE,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'MH004',
            code: 'MH004',
            name: 'Tiếng Anh',
            description: 'Tiếng Anh giao tiếp cơ bản cho trẻ em',
            color: '#ef4444', // Đỏ
            pricePerSession: 150000,
            sessionDuration: 90,
            status: STATUS.GENERAL.ACTIVE,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'MH005',
            code: 'MH005',
            name: 'Nhảy Dance Kids',
            description: 'Nhảy hiện đại cho trẻ em',
            color: '#8b5cf6', // Tím
            pricePerSession: 100000,
            sessionDuration: 60,
            status: STATUS.GENERAL.ACTIVE,
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.subjects, subjects);

    // ─────────────────────────────────────────────────────────────
    // 3. PHÒNG HỌC (2 phòng)
    // ─────────────────────────────────────────────────────────────
    const rooms = [
        {
            id: 'PH001',
            code: 'PH001',
            name: 'Phòng 101',
            capacity: 15,
            equipment: ['Bảng trắng', 'Máy chiếu', 'Điều hòa'],
            status: STATUS.GENERAL.ACTIVE,
            notes: 'Phòng học lớn, thoáng mát',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'PH002',
            code: 'PH002',
            name: 'Phòng 102',
            capacity: 10,
            equipment: ['Bảng trắng', 'Điều hòa'],
            status: STATUS.GENERAL.ACTIVE,
            notes: 'Phòng học nhỏ',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.rooms, rooms);

    // ─────────────────────────────────────────────────────────────
    // 4. GIÁO VIÊN (2 giáo viên) - CẬP NHẬT ĐẦY ĐỦ
    // ─────────────────────────────────────────────────────────────
    const teachers = [
        {
            id: 'GV001',
            code: 'GV001',
            fullName: 'Lê Văn Dạy',
            gender: 'male',
            dateOfBirth: '1990-05-15',
            phone: '0901234570',
            email: 'day.le@trungtam.edu.vn',
            address: '123 Đường A, Quận 1, TP.HCM',
            idNumber: '079090001234',

            // Thông tin công việc
            position: 'teacher',
            subjectIds: ['MH001', 'MH003'], // Cờ vua, Toán tư duy
            qualification: 'Cử nhân Sư phạm',
            experience: '5 năm',

            // Hợp đồng
            contractType: 'full-time',
            salary: 10000000,
            startDate: '2023-01-01',
            endDate: null,

            // Ngân hàng
            bankName: 'Vietcombank',
            bankAccount: '1234567890',
            bankBranch: 'Chi nhánh HCM',

            // Nghỉ phép
            annualLeave: 12,
            usedLeave: 2,
            remainingLeave: 10,

            // Thống kê
            attendanceRate: 97,

            // Trạng thái
            status: 'active',
            notes: 'Giáo viên giỏi, nhiệt tình',
            avatar: null,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'GV002',
            code: 'GV002',
            fullName: 'Nguyễn Thị Hoa',
            gender: 'female',
            dateOfBirth: '1992-08-20',
            phone: '0901234571',
            email: 'hoa.nguyen@trungtam.edu.vn',
            address: '456 Đường B, Quận 2, TP.HCM',
            idNumber: '079092005678',

            // Thông tin công việc
            position: 'teacher',
            subjectIds: ['MH002', 'MH005'], // Mỹ thuật, Dance
            qualification: 'Cử nhân Mỹ thuật',
            experience: '4 năm',

            // Hợp đồng
            contractType: 'part-time',
            salary: 8000000,
            startDate: '2023-03-01',
            endDate: null,

            // Ngân hàng
            bankName: 'Techcombank',
            bankAccount: '0987654321',
            bankBranch: '',

            // Nghỉ phép
            annualLeave: 12,
            usedLeave: 0,
            remainingLeave: 12,

            // Thống kê
            attendanceRate: 100,

            // Trạng thái
            status: 'active',
            notes: '',
            avatar: null,
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.teachers, teachers);


    // ─────────────────────────────────────────────────────────────
    // 5. PHỤ HUYNH (3 phụ huynh)
    // ─────────────────────────────────────────────────────────────
    const parents = [
        {
            id: 'PH001',
            code: 'PH001',
            fullName: 'Trần Văn Hùng',
            relationship: 'Bố',
            phone: '0912345001',
            phoneBackup: '0923456001',
            email: 'hung.tran@gmail.com',
            address: '100 Đường Lê Lợi, Quận 1, TP.HCM',
            occupation: 'Kỹ sư',
            studentIds: ['HV001'], // Con: Trần Minh An
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'PH002',
            code: 'PH002',
            fullName: 'Nguyễn Thị Mai',
            relationship: 'Mẹ',
            phone: '0912345002',
            phoneBackup: '',
            email: 'mai.nguyen@gmail.com',
            address: '200 Đường Nguyễn Huệ, Quận 1, TP.HCM',
            occupation: 'Giáo viên',
            studentIds: ['HV002'], // Con: Nguyễn Bảo Châu
            notes: 'Gọi sau 18h',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'PH003',
            code: 'PH003',
            fullName: 'Lê Minh Tuấn',
            relationship: 'Bố',
            phone: '0912345003',
            phoneBackup: '0923456003',
            email: 'tuan.le@gmail.com',
            address: '300 Đường Trần Hưng Đạo, Quận 5, TP.HCM',
            occupation: 'Bác sĩ',
            studentIds: ['HV003'], // Con: Lê Hoàng Nam
            notes: '',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.parents, parents);

    // ─────────────────────────────────────────────────────────────
    // 6. HỌC VIÊN (3 học viên)
    // ─────────────────────────────────────────────────────────────
    const students = [
        {
            id: 'HV001',
            code: 'HV001',
            fullName: 'Trần Minh An',
            gender: 'male',
            dateOfBirth: '2017-03-15',
            parentId: 'PH001',
            parentName: 'Trần Văn Hùng',
            parentPhone: '0912345001',
            address: '100 Đường Lê Lợi, Quận 1, TP.HCM',
            school: 'Trường Tiểu học A',
            grade: 'Lớp 2',
            enrollmentDate: '2025-01-01',
            referralSource: 'Facebook',
            status: STATUS.STUDENT.ACTIVE,
            healthNotes: '',
            notes: 'Học sinh năng động',
            avatar: null,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'HV002',
            code: 'HV002',
            fullName: 'Nguyễn Bảo Châu',
            gender: 'female',
            dateOfBirth: '2018-07-20',
            parentId: 'PH002',
            parentName: 'Nguyễn Thị Mai',
            parentPhone: '0912345002',
            address: '200 Đường Nguyễn Huệ, Quận 1, TP.HCM',
            school: 'Trường Mầm non B',
            grade: 'Lớp Lá',
            enrollmentDate: '2025-01-05',
            referralSource: 'Bạn bè giới thiệu',
            status: STATUS.STUDENT.ACTIVE,
            healthNotes: '',
            notes: '',
            avatar: null,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'HV003',
            code: 'HV003',
            fullName: 'Lê Hoàng Nam',
            gender: 'male',
            dateOfBirth: '2016-11-10',
            parentId: 'PH003',
            parentName: 'Lê Minh Tuấn',
            parentPhone: '0912345003',
            address: '300 Đường Trần Hưng Đạo, Quận 5, TP.HCM',
            school: 'Trường Tiểu học C',
            grade: 'Lớp 3',
            enrollmentDate: '2024-12-15',
            referralSource: 'Website',
            status: STATUS.STUDENT.ACTIVE,
            healthNotes: 'Dị ứng đậu phộng',
            notes: 'Học sinh chăm chỉ',
            avatar: null,
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.students, students);

    // ─────────────────────────────────────────────────────────────
    // 7. LỚP HỌC (6 lớp) - CẬP NHẬT ĐẦY ĐỦ
    // ─────────────────────────────────────────────────────────────
    const classes = [
        {
            id: 'LH001',
            code: 'CVS-T2T4-17h',
            name: 'Cờ vua 8 buổi - T2,T4 - 17h00',
            subjectId: 'MH001',
            subjectName: 'Cờ vua',
            teacherId: 'GV001',
            teacherName: 'Lê Văn Dạy',
            roomId: 'PH001',
            roomName: 'Phòng 101',
            level: 'beginner',
            schedule: [
                { dayOfWeek: 2, startTime: '17:00', endTime: '18:30' },
                { dayOfWeek: 4, startTime: '17:00', endTime: '18:30' },
            ],
            startDate: '2025-01-06',
            endDate: '2025-02-03',
            totalSessions: 8,
            completedSessions: 4,
            maxStudents: 12,
            currentStudents: 4,
            pricePerSession: 80000,
            totalPrice: 640000,
            status: 'active',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'LH002',
            code: 'MTS-T3T5-16h',
            name: 'Mỹ thuật 8 buổi - T3,T5 - 16h00',
            subjectId: 'MH002',
            subjectName: 'Mỹ thuật',
            teacherId: 'GV002',
            teacherName: 'Nguyễn Thị Hoa',
            roomId: 'PH002',
            roomName: 'Phòng 102',
            level: 'beginner',
            schedule: [
                { dayOfWeek: 3, startTime: '16:00', endTime: '17:30' },
                { dayOfWeek: 5, startTime: '16:00', endTime: '17:30' },
            ],
            startDate: '2025-01-07',
            endDate: '2025-02-04',
            totalSessions: 8,
            completedSessions: 4,
            maxStudents: 12,
            currentStudents: 3,
            pricePerSession: 100000,
            totalPrice: 800000,
            status: 'active',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'LH003',
            code: 'TTD12-T2T4T6-18h',
            name: 'Toán tư duy 12 buổi - T2,T4,T6 - 18h00',
            subjectId: 'MH003',
            subjectName: 'Toán tư duy',
            teacherId: 'GV001',
            teacherName: 'Lê Văn Dạy',
            roomId: 'PH001',
            roomName: 'Phòng 101',
            level: 'advanced',
            schedule: [
                { dayOfWeek: 2, startTime: '18:00', endTime: '19:30' },
                { dayOfWeek: 4, startTime: '18:00', endTime: '19:30' },
                { dayOfWeek: 6, startTime: '18:00', endTime: '19:30' },
            ],
            startDate: '2025-01-06',
            endDate: '2025-01-31',
            totalSessions: 12,
            completedSessions: 0,
            maxStudents: 8,
            currentStudents: 2,
            pricePerSession: 120000,
            totalPrice: 1440000,
            status: 'active',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'LH004',
            code: 'TA16-T3T5-17h',
            name: 'Tiếng Anh 16 buổi - T3,T5 - 17h00',
            subjectId: 'MH004',
            subjectName: 'Tiếng Anh',
            teacherId: 'GV001',
            teacherName: 'Lê Văn Dạy',
            roomId: 'PH001',
            roomName: 'Phòng 101',
            level: 'intermediate',
            schedule: [
                { dayOfWeek: 3, startTime: '17:00', endTime: '18:30' },
                { dayOfWeek: 5, startTime: '17:00', endTime: '18:30' },
            ],
            startDate: '2025-01-07',
            endDate: '2025-03-04',
            totalSessions: 16,
            completedSessions: 4,
            maxStudents: 10,
            currentStudents: 3,
            pricePerSession: 150000,
            totalPrice: 2400000,
            status: 'active',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'LH005',
            code: 'DK8-T7-9h',
            name: 'Dance Kids 8 buổi - T7 - 9h00',
            subjectId: 'MH005',
            subjectName: 'Nhảy Dance Kids',
            teacherId: 'GV002',
            teacherName: 'Nguyễn Thị Hoa',
            roomId: 'PH002',
            roomName: 'Phòng 102',
            level: 'beginner',
            schedule: [
                { dayOfWeek: 7, startTime: '09:00', endTime: '10:00' },
            ],
            startDate: '2025-01-11',
            endDate: '2025-03-01',
            totalSessions: 8,
            completedSessions: 0,
            maxStudents: 15,
            currentStudents: 2,
            pricePerSession: 100000,
            totalPrice: 800000,
            status: 'active',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'LH006',
            code: 'CVS-T2T4-19h',
            name: 'Cờ vua 8 buổi - T2,T4 - 19h00',
            subjectId: 'MH001',
            subjectName: 'Cờ vua',
            teacherId: 'GV001',
            teacherName: 'Lê Văn Dạy',
            roomId: 'PH001',
            roomName: 'Phòng 101',
            level: 'beginner',
            schedule: [
                { dayOfWeek: 2, startTime: '19:00', endTime: '20:30' },
                { dayOfWeek: 4, startTime: '19:00', endTime: '20:30' },
            ],
            startDate: '2025-01-13',
            endDate: '2025-02-10',
            totalSessions: 8,
            completedSessions: 0,
            maxStudents: 12,
            currentStudents: 0,
            pricePerSession: 80000,
            totalPrice: 640000,
            status: 'upcoming',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.classes, classes);

    // ─────────────────────────────────────────────────────────────
    // 7.1. LỊCH HỌC ĐỊNH KỲ (CLASS_SCHEDULE) - 🆕 MỚI
    // ─────────────────────────────────────────────────────────────
    const classSchedules = [
        // Lớp Cờ vua (LH001) - Thứ 2 và Thứ 4, 17h
        {
            id: 'SCH001',
            classId: 'LH001',
            dayOfWeek: 2,  // Thứ 2
            startTime: '17:00',
            endTime: '18:30',
            isActive: true,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'SCH002',
            classId: 'LH001',
            dayOfWeek: 4,  // Thứ 4
            startTime: '17:00',
            endTime: '18:30',
            isActive: true,
            createdAt: getCurrentDateTime(),
        },
        
        // Lớp Mỹ thuật (LH002) - Thứ 3 và Thứ 5, 16h
        {
            id: 'SCH003',
            classId: 'LH002',
            dayOfWeek: 3,  // Thứ 3
            startTime: '16:00',
            endTime: '17:30',
            isActive: true,
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'SCH004',
            classId: 'LH002',
            dayOfWeek: 5,  // Thứ 5
            startTime: '16:00',
            endTime: '17:30',
            isActive: true,
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.classSchedules, classSchedules);


    // ─────────────────────────────────────────────────────────────
    // 8. ĐĂNG KÝ HỌC (4 đăng ký)
    // ─────────────────────────────────────────────────────────────
    const enrollments = [
        // HV001 - Trần Minh An học Cờ vua
        {
            id: 'DK001',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            classId: 'LH001',
            className: 'Cờ vua cơ bản - T2,T4 17h',
            packageType: '8-sessions',
            totalSessions: 8,
            usedSessions: 2,
            remainingSessions: 6,
            enrollmentDate: '2025-01-01',
            startDate: '2025-01-06',
            expiryDate: '2025-03-06',
            status: STATUS.STUDENT.ACTIVE,
            tuitionId: 'HP001',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        // HV003 - Lê Hoàng Nam học Cờ vua
        {
            id: 'DK002',
            studentId: 'HV003',
            studentName: 'Lê Hoàng Nam',
            classId: 'LH001',
            className: 'Cờ vua cơ bản - T2,T4 17h',
            packageType: '8-sessions',
            totalSessions: 8,
            usedSessions: 2,
            remainingSessions: 6,
            enrollmentDate: '2024-12-20',
            startDate: '2025-01-06',
            expiryDate: '2025-03-06',
            status: STATUS.STUDENT.ACTIVE,
            tuitionId: 'HP002',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        // HV002 - Nguyễn Bảo Châu học Mỹ thuật
        {
            id: 'DK003',
            studentId: 'HV002',
            studentName: 'Nguyễn Bảo Châu',
            classId: 'LH002',
            className: 'Mỹ thuật sáng tạo - T3,T5 16h',
            packageType: '8-sessions',
            totalSessions: 8,
            usedSessions: 2,
            remainingSessions: 6,
            enrollmentDate: '2025-01-05',
            startDate: '2025-01-07',
            expiryDate: '2025-03-07',
            status: STATUS.STUDENT.ACTIVE,
            tuitionId: 'HP003',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        // HV001 - Trần Minh An cũng học Mỹ thuật
        {
            id: 'DK004',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            classId: 'LH002',
            className: 'Mỹ thuật sáng tạo - T3,T5 16h',
            packageType: '8-sessions',
            totalSessions: 8,
            usedSessions: 2,
            remainingSessions: 6,
            enrollmentDate: '2025-01-05',
            startDate: '2025-01-07',
            expiryDate: '2025-03-07',
            status: STATUS.STUDENT.ACTIVE,
            tuitionId: 'HP004',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.enrollments, enrollments);

    // ─────────────────────────────────────────────────────────────
    // 9. BUỔI HỌC (5 buổi)
    // ─────────────────────────────────────────────────────────────
    const sessions = [
        // Lớp Cờ vua - Buổi 1
        {
            id: 'BH001',
            classId: 'LH001',
            sessionNumber: 1,
            date: '2025-01-06',
            dayOfWeek: 2,
            startTime: '17:00',
            endTime: '18:30',
            teacherId: 'GV001',
            teacherName: 'Lê Văn Dạy',
            roomId: 'PH001',
            roomName: 'Phòng 101',
            topic: 'Giới thiệu cờ vua',
            content: 'Làm quen với bàn cờ và các quân cờ',
            homework: '',
            status: STATUS.SESSION.COMPLETED,
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        // Lớp Cờ vua - Buổi 2
        {
            id: 'BH002',
            classId: 'LH001',
            sessionNumber: 2,
            date: '2025-01-08',
            dayOfWeek: 4,
            startTime: '17:00',
            endTime: '18:30',
            teacherId: 'GV001',
            teacherName: 'Lê Văn Dạy',
            roomId: 'PH001',
            roomName: 'Phòng 101',
            topic: 'Cách đi quân Tốt và Xe',
            content: 'Học cách di chuyển quân Tốt và Xe',
            homework: 'Luyện tập ở nhà',
            status: STATUS.SESSION.COMPLETED,
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        // Lớp Mỹ thuật - Buổi 1
        {
            id: 'BH003',
            classId: 'LH002',
            sessionNumber: 1,
            date: '2025-01-07',
            dayOfWeek: 3,
            startTime: '16:00',
            endTime: '17:30',
            teacherId: 'GV002',
            teacherName: 'Nguyễn Thị Hoa',
            roomId: 'PH002',
            roomName: 'Phòng 102',
            topic: 'Vẽ hình cơ bản',
            content: 'Học vẽ hình tròn, vuông, tam giác',
            homework: 'Tập vẽ các hình cơ bản',
            status: STATUS.SESSION.COMPLETED,
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        // Lớp Mỹ thuật - Buổi 2
        {
            id: 'BH004',
            classId: 'LH002',
            sessionNumber: 2,
            date: '2025-01-09',
            dayOfWeek: 5,
            startTime: '16:00',
            endTime: '17:30',
            teacherId: 'GV002',
            teacherName: 'Nguyễn Thị Hoa',
            roomId: 'PH002',
            roomName: 'Phòng 102',
            topic: 'Tô màu cơ bản',
            content: 'Học cách phối màu và tô màu',
            homework: '',
            status: STATUS.SESSION.COMPLETED,
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        // Lớp Cờ vua - Buổi 3 (sắp tới)
        {
            id: 'BH005',
            classId: 'LH001',
            sessionNumber: 3,
            date: '2025-01-13',
            dayOfWeek: 2,
            startTime: '17:00',
            endTime: '18:30',
            teacherId: 'GV001',
            teacherName: 'Lê Văn Dạy',
            roomId: 'PH001',
            roomName: 'Phòng 101',
            topic: 'Cách đi quân Mã và Tượng',
            content: '',
            homework: '',
            status: STATUS.SESSION.SCHEDULED,
            notes: '',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.sessions, sessions);

    // ─────────────────────────────────────────────────────────────
    // 10. ĐIỂM DANH (10 records)
    // ─────────────────────────────────────────────────────────────
    const attendance = [
        // Buổi 1 Cờ vua - 2 học viên
        {
            id: 'DD001',
            sessionId: 'BH001',
            enrollmentId: 'DK001',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            classId: 'LH001',
            date: '2025-01-06',
            status: STATUS.ATTENDANCE.PRESENT,
            checkInTime: '16:55',
            checkOutTime: '18:30',
            lateMinutes: 0,
            notes: '',
            checkedBy: 'admin',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'DD002',
            sessionId: 'BH001',
            enrollmentId: 'DK002',
            studentId: 'HV003',
            studentName: 'Lê Hoàng Nam',
            classId: 'LH001',
            date: '2025-01-06',
            status: STATUS.ATTENDANCE.PRESENT,
            checkInTime: '17:00',
            checkOutTime: '18:30',
            lateMinutes: 0,
            notes: '',
            checkedBy: 'admin',
            createdAt: getCurrentDateTime(),
        },
        // Buổi 2 Cờ vua - 2 học viên
        {
            id: 'DD003',
            sessionId: 'BH002',
            enrollmentId: 'DK001',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            classId: 'LH001',
            date: '2025-01-08',
            status: STATUS.ATTENDANCE.PRESENT,
            checkInTime: '17:00',
            checkOutTime: '18:30',
            lateMinutes: 0,
            notes: '',
            checkedBy: 'admin',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'DD004',
            sessionId: 'BH002',
            enrollmentId: 'DK002',
            studentId: 'HV003',
            studentName: 'Lê Hoàng Nam',
            classId: 'LH001',
            date: '2025-01-08',
            status: STATUS.ATTENDANCE.LATE,
            checkInTime: '17:15',
            checkOutTime: '18:30',
            lateMinutes: 15,
            notes: 'Đến muộn do kẹt xe',
            checkedBy: 'admin',
            createdAt: getCurrentDateTime(),
        },
        // Buổi 1 Mỹ thuật - 2 học viên
        {
            id: 'DD005',
            sessionId: 'BH003',
            enrollmentId: 'DK003',
            studentId: 'HV002',
            studentName: 'Nguyễn Bảo Châu',
            classId: 'LH002',
            date: '2025-01-07',
            status: STATUS.ATTENDANCE.PRESENT,
            checkInTime: '15:55',
            checkOutTime: '17:30',
            lateMinutes: 0,
            notes: '',
            checkedBy: 'admin',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'DD006',
            sessionId: 'BH003',
            enrollmentId: 'DK004',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            classId: 'LH002',
            date: '2025-01-07',
            status: STATUS.ATTENDANCE.PRESENT,
            checkInTime: '16:00',
            checkOutTime: '17:30',
            lateMinutes: 0,
            notes: '',
            checkedBy: 'admin',
            createdAt: getCurrentDateTime(),
        },
        // Buổi 2 Mỹ thuật - 2 học viên
        {
            id: 'DD007',
            sessionId: 'BH004',
            enrollmentId: 'DK003',
            studentId: 'HV002',
            studentName: 'Nguyễn Bảo Châu',
            classId: 'LH002',
            date: '2025-01-09',
            status: STATUS.ATTENDANCE.PRESENT,
            checkInTime: '16:00',
            checkOutTime: '17:30',
            lateMinutes: 0,
            notes: '',
            checkedBy: 'admin',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'DD008',
            sessionId: 'BH004',
            enrollmentId: 'DK004',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            classId: 'LH002',
            date: '2025-01-09',
            status: STATUS.ATTENDANCE.ABSENT_EXCUSED,
            checkInTime: null,
            checkOutTime: null,
            lateMinutes: 0,
            notes: 'Xin nghỉ do ốm',
            checkedBy: 'admin',
            createdAt: getCurrentDateTime(),
        },
        // 2 records bổ sung để đủ 10
        {
            id: 'DD009',
            sessionId: 'BH001',
            enrollmentId: null,
            studentId: 'HV002',
            studentName: 'Nguyễn Bảo Châu',
            classId: 'LH001',
            date: '2025-01-06',
            status: STATUS.ATTENDANCE.TRIAL,
            checkInTime: '17:00',
            checkOutTime: '18:30',
            lateMinutes: 0,
            notes: 'Dự thính buổi Cờ vua',
            checkedBy: 'admin',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'DD010',
            sessionId: 'BH002',
            enrollmentId: null,
            studentId: 'HV002',
            studentName: 'Nguyễn Bảo Châu',
            classId: 'LH001',
            date: '2025-01-08',
            status: STATUS.ATTENDANCE.TRIAL,
            checkInTime: '17:00',
            checkOutTime: '18:00',
            lateMinutes: 0,
            notes: 'Dự thính buổi 2, về sớm',
            checkedBy: 'admin',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.attendance, attendance);

    // ─────────────────────────────────────────────────────────────
    // 11. YÊU CẦU HỌC BÙ (1 yêu cầu)
    // ─────────────────────────────────────────────────────────────
    const makeupRequests = [
        {
            id: 'HB001',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            enrollmentId: 'DK004',
            originalSessionId: 'BH004',
            originalDate: '2025-01-09',
            originalClassId: 'LH002',
            originalClassName: 'Mỹ thuật sáng tạo - T3,T5 16h',
            reason: 'Nghỉ do ốm',
            requestDate: '2025-01-09',
            status: STATUS.MAKEUP.PENDING,
            makeupSessionId: null,
            makeupDate: null,
            approvedBy: null,
            approvedAt: null,
            expiryDate: '2025-02-09', // 30 ngày để học bù
            notes: '',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.makeupRequests, makeupRequests);

    // ─────────────────────────────────────────────────────────────
    // 12. HÓA ĐƠN HỌC PHÍ (3 hóa đơn)
    // ─────────────────────────────────────────────────────────────
    const tuitions = [
        {
            id: 'HP001',
            invoiceNumber: 'HD202501001',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            parentId: 'PH001',
            parentName: 'Trần Văn Hùng',
            enrollmentId: 'DK001',
            classId: 'LH001',
            className: 'Cờ vua cơ bản - T2,T4 17h',
            subjectName: 'Cờ vua',
            packageName: 'Gói 8 buổi',
            totalSessions: 8,
            pricePerSession: 80000,
            subtotal: 640000,
            discountType: 'none',
            discountValue: 0,
            discountAmount: 0,
            totalAmount: 640000,
            paidAmount: 640000,
            debtAmount: 0,
            paymentStatus: STATUS.PAYMENT.PAID,
            promotionId: null,
            invoiceDate: '2025-01-01',
            dueDate: '2025-01-10',
            notes: '',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'HP002',
            invoiceNumber: 'HD202501002',
            studentId: 'HV003',
            studentName: 'Lê Hoàng Nam',
            parentId: 'PH003',
            parentName: 'Lê Minh Tuấn',
            enrollmentId: 'DK002',
            classId: 'LH001',
            className: 'Cờ vua cơ bản - T2,T4 17h',
            subjectName: 'Cờ vua',
            packageName: 'Gói 8 buổi',
            totalSessions: 8,
            pricePerSession: 80000,
            subtotal: 640000,
            discountType: 'percent',
            discountValue: 10,
            discountAmount: 64000,
            totalAmount: 576000,
            paidAmount: 576000,
            debtAmount: 0,
            paymentStatus: STATUS.PAYMENT.PAID,
            promotionId: 'KM001',
            invoiceDate: '2024-12-20',
            dueDate: '2024-12-30',
            notes: 'Áp dụng khuyến mãi học viên mới',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'HP003',
            invoiceNumber: 'HD202501003',
            studentId: 'HV002',
            studentName: 'Nguyễn Bảo Châu',
            parentId: 'PH002',
            parentName: 'Nguyễn Thị Mai',
            enrollmentId: 'DK003',
            classId: 'LH002',
            className: 'Mỹ thuật sáng tạo - T3,T5 16h',
            subjectName: 'Mỹ thuật',
            packageName: 'Gói 8 buổi',
            totalSessions: 8,
            pricePerSession: 100000,
            subtotal: 800000,
            discountType: 'none',
            discountValue: 0,
            discountAmount: 0,
            totalAmount: 800000,
            paidAmount: 500000,
            debtAmount: 300000,
            paymentStatus: STATUS.PAYMENT.PARTIAL,
            promotionId: null,
            invoiceDate: '2025-01-05',
            dueDate: '2025-01-15',
            notes: 'Đóng trước 500k, còn nợ 300k',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.tuitions, tuitions);

    // ─────────────────────────────────────────────────────────────
    // 13. THANH TOÁN (2 giao dịch)
    // ─────────────────────────────────────────────────────────────
    const payments = [
        {
            id: 'TT001',
            tuitionId: 'HP001',
            invoiceNumber: 'HD202501001',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            amount: 640000,
            paymentMethod: 'cash',
            bankName: null,
            transactionCode: null,
            paymentDate: '2025-01-01',
            receivedBy: 'admin',
            notes: 'Thu tiền mặt đầy đủ',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'TT002',
            tuitionId: 'HP003',
            invoiceNumber: 'HD202501003',
            studentId: 'HV002',
            studentName: 'Nguyễn Bảo Châu',
            amount: 500000,
            paymentMethod: 'transfer',
            bankName: 'Vietcombank',
            transactionCode: 'VCB20250105001',
            paymentDate: '2025-01-05',
            receivedBy: 'admin',
            notes: 'Chuyển khoản trước 500k',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.payments, payments);

    // ─────────────────────────────────────────────────────────────
    // 14. KHUYẾN MÃI (1 mã)
    // ─────────────────────────────────────────────────────────────
    const promotions = [
        {
            id: 'KM001',
            code: 'NEW10',
            name: 'Giảm 10% cho học viên mới',
            description: 'Áp dụng cho học viên đăng ký lần đầu',
            discountType: 'percent',
            discountValue: 10,
            maxDiscount: 200000,
            minPurchase: 500000,
            applyTo: 'new-student',
            subjectIds: [], // Áp dụng cho tất cả môn
            startDate: '2025-01-01',
            endDate: '2025-03-31',
            maxUsage: 100,
            usedCount: 1,
            status: STATUS.GENERAL.ACTIVE,
            notes: '',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.promotions, promotions);

    // ─────────────────────────────────────────────────────────────
    // 15. ĐÁNH GIÁ (2 đánh giá)
    // ─────────────────────────────────────────────────────────────
    const evaluations = [
        {
            id: 'DG001',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            classId: 'LH001',
            className: 'Cờ vua cơ bản',
            sessionId: 'BH001',
            teacherId: 'GV001',
            teacherName: 'Lê Văn Dạy',
            evaluationType: 'session', // session, weekly, monthly
            date: '2025-01-06',
            attitude: 5, // 1-5
            progress: 4,
            participation: 5,
            strengths: 'Tập trung tốt, hăng hái phát biểu',
            improvements: 'Cần luyện tập thêm ở nhà',
            generalComment: 'Bé học tốt, tiếp thu nhanh',
            sentToParent: true,
            sentAt: '2025-01-06 19:00:00',
            createdAt: getCurrentDateTime(),
        },
        {
            id: 'DG002',
            studentId: 'HV002',
            studentName: 'Nguyễn Bảo Châu',
            classId: 'LH002',
            className: 'Mỹ thuật sáng tạo',
            sessionId: 'BH003',
            teacherId: 'GV002',
            teacherName: 'Nguyễn Thị Hoa',
            evaluationType: 'session',
            date: '2025-01-07',
            attitude: 5,
            progress: 5,
            participation: 4,
            strengths: 'Sáng tạo, có khiếu vẽ',
            improvements: '',
            generalComment: 'Bé rất có năng khiếu mỹ thuật',
            sentToParent: true,
            sentAt: '2025-01-07 18:00:00',
            createdAt: getCurrentDateTime(),
        },
    ];
    StorageManager.save(STORAGE_KEYS.evaluations, evaluations);

    // ─────────────────────────────────────────────────────────────
    // 16. TIN NHẮN / SỔ LIÊN LẠC (2 tin)
    // ─────────────────────────────────────────────────────────────
    const messages = [
        {
            id: 'TN001',
            type: 'evaluation', // evaluation, notification, request, reply
            senderId: 'GV001',
            senderName: 'Lê Văn Dạy',
            senderType: 'teacher',
            recipientId: 'PH001',
            recipientName: 'Trần Văn Hùng',
            recipientType: 'parent',
            studentId: 'HV001',
            studentName: 'Trần Minh An',
            subject: 'Nhận xét buổi học Cờ vua ngày 06/01',
            content: 'Kính gửi phụ huynh,\n\nBé An học rất tốt buổi hôm nay. Bé tập trung và hăng hái phát biểu. Cô khuyến khích bé luyện tập thêm ở nhà.\n\nTrân trọng!',
            isRead: true,
            readAt: '2025-01-06 20:00:00',
            replyToId: null,
            createdAt: '2025-01-06 19:00:00',
        },
        {
            id: 'TN002',
            type: 'notification',
            senderId: 'admin',
            senderName: 'Trung tâm',
            senderType: 'admin',
            recipientId: 'all-parents',
            recipientName: 'Tất cả phụ huynh',
            recipientType: 'group',
            studentId: null,
            studentName: null,
            subject: 'Thông báo lịch nghỉ Tết Nguyên Đán 2025',
            content: 'Kính gửi Quý phụ huynh,\n\nTrung tâm xin thông báo lịch nghỉ Tết Nguyên Đán từ ngày 25/01 đến 02/02/2025.\n\nChúc Quý phụ huynh và các bé năm mới an khang thịnh vượng!\n\nTrân trọng!',
            isRead: false,
            readAt: null,
            replyToId: null,
            createdAt: '2025-01-10 10:00:00',
        },
    ];
    StorageManager.save(STORAGE_KEYS.messages, messages);

    // ─────────────────────────────────────────────────────────────
    // 17. LỊCH SỬ HOẠT ĐỘNG (rỗng - sẽ tự động ghi log)
    // ─────────────────────────────────────────────────────────────
    StorageManager.save(STORAGE_KEYS.activityLogs, []);

    // ─────────────────────────────────────────────────────────────
    // 18. CÀI ĐẶT HỆ THỐNG
    // ─────────────────────────────────────────────────────────────
    const settings = {
        centerName: APP_CONFIG.centerName,
        centerPhone: APP_CONFIG.centerPhone,
        centerEmail: APP_CONFIG.centerEmail,
        centerAddress: APP_CONFIG.centerAddress,
        centerLogo: null,
        workingHours: 'Thứ 2 - Thứ 7: 8:00 - 21:00, Chủ nhật: 8:00 - 17:00',
        bankAccount: '1234567890',
        bankName: 'Vietcombank',
        bankHolder: 'TRUNG TAM DAY HOC ABC',

        // Cài đặt backup
        autoBackupEnabled: true,
        autoBackupInterval: 'daily',
        backupPath: '',
        maxBackupFiles: 7,

        // Cài đặt thông báo
        notifyBeforeDue: 3, // Nhắc học phí trước N ngày
        notifyMakeupExpiry: 7, // Nhắc học bù hết hạn trước N ngày

        createdAt: getCurrentDateTime(),
        updatedAt: getCurrentDateTime(),
    };
    StorageManager.save(STORAGE_KEYS.settings, settings);

    // ─────────────────────────────────────────────────────────────
    // 19. PHÂN QUYỀN (lưu ma trận quyền)
    // ─────────────────────────────────────────────────────────────
    StorageManager.save(STORAGE_KEYS.permissions, DEFAULT_ROLE_PERMISSIONS);

    // ─────────────────────────────────────────────────────────────
    // HOÀN TẤT
    // ─────────────────────────────────────────────────────────────
    console.log('✅ Khởi tạo dữ liệu mẫu thành công!');
    console.log('📊 Tổng kết dữ liệu mẫu (30%):');
    console.log('   ├─ 4 Tài khoản người dùng');
    console.log('   ├─ 5 Môn học');
    console.log('   ├─ 2 Phòng học');
    console.log('   ├─ 2 Giáo viên');
    console.log('   ├─ 3 Phụ huynh');
    console.log('   ├─ 3 Học viên');
    console.log('   ├─ 2 Lớp học');
    console.log('   ├─ 4 Đăng ký học');
    console.log('   ├─ 5 Buổi học');
    console.log('   ├─ 10 Điểm danh');
    console.log('   ├─ 1 Yêu cầu học bù');
    console.log('   ├─ 3 Hóa đơn học phí');
    console.log('   ├─ 2 Thanh toán');
    console.log('   ├─ 1 Khuyến mãi');
    console.log('   ├─ 2 Đánh giá');
    console.log('   └─ 2 Tin nhắn');

    return true;
}

/**
 * Xóa toàn bộ dữ liệu mẫu
 * Sử dụng khi triển khai thực tế
 */
function clearAllSampleData() {
    if (confirm('⚠️ BẠN CHẮC CHẮN MUỐN XÓA TẤT CẢ DỮ LIỆU?\n\nHành động này KHÔNG THỂ hoàn tác!\n\nNhấn OK để xóa, Cancel để hủy.')) {
        StorageManager.clear();
        console.log('🗑️ Đã xóa tất cả dữ liệu');
        Toast.success('Đã xóa tất cả dữ liệu. Trang sẽ được tải lại...');
        setTimeout(() => {
            location.reload();
        }, 1500);
        return true;
    }
    return false;
}

/**
 * Reset về dữ liệu mẫu ban đầu
 */
async function resetToSampleData() {
    if (confirm('⚠️ BẠN MUỐN RESET VỀ DỮ LIỆU MẪU BAN ĐẦU?\n\nTất cả dữ liệu hiện tại sẽ bị xóa!\n\nNhấn OK để reset, Cancel để hủy.')) {
        StorageManager.clear();
        await initializeSampleData();
        console.log('🔄 Đã reset về dữ liệu mẫu');
        Toast.success('Đã reset về dữ liệu mẫu. Trang sẽ được tải lại...');
        setTimeout(() => {
            location.reload();
        }, 1500);
        return true;
    }
    return false;
}

console.log('✅ PHẦN 4: Dữ liệu mẫu đã load');


// ════════════════════════════════════════════════════════════════
// PHẦN 5: AUTHENTICATION - XÁC THỰC & PHÂN QUYỀN
// ════════════════════════════════════════════════════════════════

/**
 * AuthManager - Quản lý xác thực người dùng
 */
const AuthManager = {
    // User đang đăng nhập (lưu trong sessionStorage)
    currentUser: null,

    /**
     * Khởi tạo - kiểm tra session đăng nhập
     */
    init() {
        const savedUser = sessionStorage.getItem('currentUser');
        if (savedUser) {
            try {
                this.currentUser = JSON.parse(savedUser);
                console.log('🔐 Đã khôi phục session:', this.currentUser.username);
                return true;
            } catch (e) {
                sessionStorage.removeItem('currentUser');
            }
        }

        // Kiểm tra Remember Me
        const rememberedUser = localStorage.getItem(APP_CONFIG.storagePrefix + 'rememberedUser');
        if (rememberedUser) {
            try {
                const user = JSON.parse(rememberedUser);
                this.currentUser = user;
                sessionStorage.setItem('currentUser', JSON.stringify(user));
                console.log('🔐 Đăng nhập từ Remember Me:', user.username);
                return true;
            } catch (e) {
                localStorage.removeItem(APP_CONFIG.storagePrefix + 'rememberedUser');
            }
        }

        return false;
    },

    /**
     * Đăng nhập
     * @param {string} username - Tên đăng nhập
     * @param {string} password - Mật khẩu
     * @param {boolean} rememberMe - Ghi nhớ đăng nhập
     * @returns {Promise<Object>} Kết quả {success, message, user}
     */
    async login(username, password, rememberMe = false) {
        try {
            // Lấy danh sách users
            const users = DataManager.getAll(STORAGE_KEYS.users);

            // Tìm user theo username
            const user = users.find(u => u.username === username);

            if (!user) {
                return { success: false, message: 'Tên đăng nhập không tồn tại' };
            }

            // Kiểm tra trạng thái
            if (user.status !== STATUS.GENERAL.ACTIVE) {
                return { success: false, message: 'Tài khoản đã bị khóa' };
            }

            // Kiểm tra mật khẩu
            const isValid = await verifyPassword(password, user.password);
            if (!isValid) {
                return { success: false, message: 'Mật khẩu không đúng' };
            }

            // Đăng nhập thành công
            const userData = {
                id: user.id,
                username: user.username,
                fullName: user.fullName,
                email: user.email,
                phone: user.phone,
                role: user.role,
                teacherId: user.teacherId || null,
                avatar: user.avatar,
                loginTime: getCurrentDateTime(),
            };

            this.currentUser = userData;
            sessionStorage.setItem('currentUser', JSON.stringify(userData));

            // Remember Me
            if (rememberMe) {
                localStorage.setItem(APP_CONFIG.storagePrefix + 'rememberedUser', JSON.stringify(userData));
            }

            // Cập nhật lastLogin
            DataManager.update(STORAGE_KEYS.users, user.id, {
                lastLogin: getCurrentDateTime(),
            });

            // Ghi log
            this.logActivity('LOGIN', 'Đăng nhập hệ thống');

            console.log('✅ Đăng nhập thành công:', username);
            return { success: true, message: 'Đăng nhập thành công', user: userData };

        } catch (error) {
            console.error('❌ Lỗi đăng nhập:', error);
            return { success: false, message: 'Lỗi hệ thống, vui lòng thử lại' };
        }
    },

    /**
     * Đăng xuất
     */
    logout() {
        if (this.currentUser) {
            this.logActivity('LOGOUT', 'Đăng xuất hệ thống');
        }

        this.currentUser = null;
        sessionStorage.removeItem('currentUser');
        localStorage.removeItem(APP_CONFIG.storagePrefix + 'rememberedUser');

        console.log('🚪 Đã đăng xuất');

        // Reload trang để hiển thị màn hình đăng nhập
        location.reload();
    },

    /**
     * Kiểm tra đã đăng nhập chưa
     * @returns {boolean}
     */
    isLoggedIn() {
        return this.currentUser !== null;
    },

    /**
     * Lấy thông tin user hiện tại
     * @returns {Object|null}
     */
    getCurrentUser() {
        return this.currentUser;
    },

    /**
     * Lấy vai trò hiện tại
     * @returns {string|null}
     */
    getCurrentRole() {
        return this.currentUser ? this.currentUser.role : null;
    },

    /**
     * Kiểm tra quyền
     * @param {string} module - Tên module (vd: 'students')
     * @param {string} action - Hành động (vd: 'view', 'create', 'update', 'delete')
     * @returns {boolean}
     */
    hasPermission(module, action) {
        if (!this.currentUser) return false;

        // Admin có toàn quyền
        if (this.currentUser.role === 'admin') return true;

        // Lấy ma trận phân quyền
        const permissions = StorageManager.get(STORAGE_KEYS.permissions) || DEFAULT_ROLE_PERMISSIONS;
        const rolePermissions = permissions[this.currentUser.role];

        if (!rolePermissions || !rolePermissions[module]) return false;

        return rolePermissions[module][action] === true;
    },

    /**
     * Kiểm tra có phải Admin không
     * @returns {boolean}
     */
    isAdmin() {
        return this.currentUser && this.currentUser.role === 'admin';
    },

    /**
     * Kiểm tra có phải Giáo viên không
     * @returns {boolean}
     */
    isTeacher() {
        return this.currentUser && this.currentUser.role === 'teacher';
    },

    /**
     * Đổi mật khẩu
     * @param {string} oldPassword - Mật khẩu cũ
     * @param {string} newPassword - Mật khẩu mới
     * @returns {Promise<Object>} Kết quả
     */
    async changePassword(oldPassword, newPassword) {
        try {
            if (!this.currentUser) {
                return { success: false, message: 'Chưa đăng nhập' };
            }

            // Lấy user từ DB
            const user = DataManager.getById(STORAGE_KEYS.users, this.currentUser.id);
            if (!user) {
                return { success: false, message: 'Không tìm thấy tài khoản' };
            }

            // Kiểm tra mật khẩu cũ
            const isValid = await verifyPassword(oldPassword, user.password);
            if (!isValid) {
                return { success: false, message: 'Mật khẩu cũ không đúng' };
            }

            // Validate mật khẩu mới
            if (newPassword.length < APP_CONFIG.passwordMinLength) {
                return { success: false, message: `Mật khẩu mới phải có ít nhất ${APP_CONFIG.passwordMinLength} ký tự` };
            }

            // Hash và lưu mật khẩu mới
            const newPasswordHash = await hashPassword(newPassword);
            DataManager.update(STORAGE_KEYS.users, user.id, {
                password: newPasswordHash,
            });

            this.logActivity('CHANGE_PASSWORD', 'Đổi mật khẩu');

            return { success: true, message: 'Đổi mật khẩu thành công' };

        } catch (error) {
            console.error('❌ Lỗi đổi mật khẩu:', error);
            return { success: false, message: 'Lỗi hệ thống' };
        }
    },

    /**
     * Ghi log hoạt động
     * @param {string} action - Hành động
     * @param {string} description - Mô tả
     * @param {Object} details - Chi tiết bổ sung
     */
    logActivity(action, description, details = {}) {
        try {
            const logs = DataManager.getAll(STORAGE_KEYS.activityLogs);

            const log = {
                id: generateId('LOG'),
                userId: this.currentUser ? this.currentUser.id : 'system',
                username: this.currentUser ? this.currentUser.username : 'system',
                fullName: this.currentUser ? this.currentUser.fullName : 'Hệ thống',
                action: action,
                description: description,
                details: details,
                timestamp: getCurrentDateTime(),
                ipAddress: null, // Không lấy được trong browser
                userAgent: navigator.userAgent,
            };

            logs.unshift(log); // Thêm vào đầu mảng

            // Giữ tối đa 1000 logs gần nhất
            if (logs.length > 1000) {
                logs.splice(1000);
            }

            StorageManager.save(STORAGE_KEYS.activityLogs, logs);

        } catch (error) {
            console.error('❌ Lỗi ghi log:', error);
        }
    },
};

console.log('✅ PHẦN 5: Authentication đã load');


// ════════════════════════════════════════════════════════════════
// PHẦN 6: UI MANAGEMENT - QUẢN LÝ GIAO DIỆN
// ════════════════════════════════════════════════════════════════

/**
 * Toast - Hiển thị thông báo
 */
const Toast = {
    container: null,

    /**
     * Khởi tạo container
     */
    init() {
        this.container = document.getElementById('toastContainer');
    },

    /**
     * Hiển thị thông báo
     * @param {string} message - Nội dung
     * @param {string} type - Loại (success, error, warning, info)
     * @param {number} duration - Thời gian hiển thị (ms)
     */
    show(message, type = 'info', duration = 4000) {
        if (!this.container) this.init();

        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️',
        };

        const titles = {
            success: 'Thành công',
            error: 'Lỗi',
            warning: 'Cảnh báo',
            info: 'Thông tin',
        };

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <div class="toast-content">
                <div class="toast-title">${titles[type]}</div>
                <div class="toast-message">${escapeHtml(message)}</div>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">×</button>
        `;

        this.container.appendChild(toast);

        // Tự động ẩn sau duration
        setTimeout(() => {
            if (toast.parentElement) {
                toast.style.animation = 'slideOutRight 0.3s ease forwards';
                setTimeout(() => toast.remove(), 300);
            }
        }, duration);
    },

    success(message, duration) {
        this.show(message, 'success', duration);
    },

    error(message, duration) {
        this.show(message, 'error', duration);
    },

    warning(message, duration) {
        this.show(message, 'warning', duration);
    },

    info(message, duration) {
        this.show(message, 'info', duration);
    },
};

/**
 * Modal - Quản lý popup
 */
const Modal = {
    container: null,

    /**
     * Khởi tạo container
     */
    init() {
        this.container = document.getElementById('modalContainer');
    },

    /**
     * Hiển thị modal
     * @param {Object} options - Cấu hình modal
     */
    show(options) {
        if (!this.container) this.init();

        const {
            title = 'Thông báo',
            content = '',
            size = '', // '', 'lg', 'xl'
            showClose = true,
            buttons = [],
            onClose = null,
        } = options;

        const sizeClass = size ? `modal-${size}` : '';

        let buttonsHtml = '';
        if (buttons.length > 0) {
            buttonsHtml = `
                <div class="modal-footer">
                    ${buttons.map(btn => `
                        <button class="btn ${btn.class || 'btn-secondary'}" onclick="${btn.onclick || ''}">
                            ${btn.text}
                        </button>
                    `).join('')}
                </div>
            `;
        }

        this.container.innerHTML = `
            <div class="modal ${sizeClass}">
                <div class="modal-header">
                    <h3 class="modal-title">${escapeHtml(title)}</h3>
                    ${showClose ? '<button class="modal-close" onclick="Modal.hide()">×</button>' : ''}
                </div>
                <div class="modal-body">
                    ${content}
                </div>
                ${buttonsHtml}
            </div>
        `;

        this.container.classList.add('show');
        this.container.onclick = (e) => {
            if (e.target === this.container) {
                this.hide();
                if (onClose) onClose();
            }
        };

        // Focus vào input đầu tiên nếu có
        const firstInput = this.container.querySelector('input, select, textarea');
        if (firstInput) {
            setTimeout(() => firstInput.focus(), 100);
        }
    },

    /**
     * Ẩn modal
     */
    hide() {
        if (this.container) {
            this.container.classList.remove('show');
            this.container.innerHTML = '';
        }
    },

    /**
     * Hiển thị confirm dialog
     * @param {string} message - Câu hỏi
     * @param {Function} onConfirm - Callback khi xác nhận
     * @param {Function} onCancel - Callback khi hủy
     */
    confirm(message, onConfirm, onCancel = null) {
        this.show({
            title: 'Xác nhận',
            content: `<p style="text-align: center; font-size: 16px; margin: 20px 0;">${escapeHtml(message)}</p>`,
            buttons: [
                {
                    text: '❌ Hủy',
                    class: 'btn-secondary',
                    onclick: `Modal.hide(); ${onCancel ? 'Modal._onCancel()' : ''}`,
                },
                {
                    text: '✅ Xác nhận',
                    class: 'btn-primary',
                    onclick: 'Modal.hide(); Modal._onConfirm()',
                },
            ],
        });

        this._onConfirm = onConfirm;
        this._onCancel = onCancel;
    },

    /**
     * Hiển thị alert
     * @param {string} message - Nội dung
     * @param {string} type - Loại (success, error, warning, info)
     */
    alert(message, type = 'info') {
        const icons = {
            success: '✅',
            error: '❌',
            warning: '⚠️',
            info: 'ℹ️',
        };

        const titles = {
            success: 'Thành công',
            error: 'Lỗi',
            warning: 'Cảnh báo',
            info: 'Thông tin',
        };

        this.show({
            title: titles[type],
            content: `
                <div style="text-align: center; padding: 20px;">
                    <div style="font-size: 48px; margin-bottom: 16px;">${icons[type]}</div>
                    <p style="font-size: 16px;">${escapeHtml(message)}</p>
                </div>
            `,
            buttons: [
                {
                    text: 'Đóng',
                    class: 'btn-primary',
                    onclick: 'Modal.hide()',
                },
            ],
        });
    },
};

/**
 * UIManager - Quản lý giao diện chính
 */
const UIManager = {
    currentPage: 'dashboard',
    sidebarCollapsed: false,

    /**
     * Khởi tạo giao diện
     */
    init() {
        this.initEventListeners();
        this.updateDateTime();
        this.updateUserInfo();

        // Load trang mặc định
        this.loadPage('dashboard');

        console.log('🎨 Giao diện đã khởi tạo');
    },

    /**
     * Khởi tạo event listeners
     */
    initEventListeners() {
        // Toggle sidebar
        const sidebarToggle = document.getElementById('sidebarToggle');
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', () => this.toggleSidebar());
        }

        // Toggle menu mobile
        const menuToggle = document.getElementById('menuToggle');
        if (menuToggle) {
            menuToggle.addEventListener('click', () => this.toggleMobileSidebar());
        }

        // Menu items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const page = item.getAttribute('data-page');
                if (page) {
                    this.loadPage(page);

                    // Đóng sidebar trên mobile
                    if (window.innerWidth < 768) {
                        this.closeMobileSidebar();
                    }
                }
            });
        });

        // Logout button
        const btnLogout = document.getElementById('btnLogout');
        if (btnLogout) {
            btnLogout.addEventListener('click', () => {
                Modal.confirm('Bạn có chắc muốn đăng xuất?', () => {
                    AuthManager.logout();
                });
            });
        }

        // Đóng sidebar khi click bên ngoài (mobile)
        document.addEventListener('click', (e) => {
            if (window.innerWidth < 768) {
                const sidebar = document.getElementById('sidebar');
                const menuToggle = document.getElementById('menuToggle');

                if (sidebar && sidebar.classList.contains('mobile-open') &&
                    !sidebar.contains(e.target) &&
                    !menuToggle.contains(e.target)) {
                    this.closeMobileSidebar();
                }
            }
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // ESC để đóng modal
            if (e.key === 'Escape') {
                Modal.hide();
            }
        });
    },

    /**
     * Toggle sidebar (desktop)
     */
    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            sidebar.classList.toggle('collapsed');
            this.sidebarCollapsed = sidebar.classList.contains('collapsed');
        }
    },

    /**
     * Toggle sidebar (mobile)
     */
    toggleMobileSidebar() {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            sidebar.classList.toggle('mobile-open');
        }
    },

    /**
     * Đóng sidebar (mobile)
     */
    closeMobileSidebar() {
        const sidebar = document.getElementById('sidebar');
        if (sidebar) {
            sidebar.classList.remove('mobile-open');
        }
    },

    /**
     * Cập nhật thông tin user
     */
    updateUserInfo() {
        const user = AuthManager.getCurrentUser();
        if (!user) return;

        const userNameEl = document.getElementById('currentUserName');
        const userRoleEl = document.getElementById('currentUserRole');

        if (userNameEl) {
            userNameEl.textContent = user.fullName;
        }

        if (userRoleEl) {
            const roleNames = {
                admin: 'Quản trị viên',
                manager: 'Quản lý',
                staff: 'Nhân viên',
                teacher: 'Giáo viên',
            };
            userRoleEl.textContent = roleNames[user.role] || user.role;
        }
    },

    /**
     * Cập nhật ngày giờ
     */
    updateDateTime() {
        const update = () => {
            const el = document.getElementById('currentDateTime');
            if (el) {
                const now = new Date();
                const options = {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                };
                el.textContent = now.toLocaleDateString('vi-VN', options);
            }
        };

        update();
        setInterval(update, 60000); // Cập nhật mỗi phút
    },

    /**
     * Load trang
     * @param {string} pageName - Tên trang
     */
    loadPage(pageName) {
        // Kiểm tra quyền truy cập
        if (!AuthManager.hasPermission(pageName, 'view') &&
            pageName !== 'dashboard' &&
            pageName !== 'settings') {
            Toast.error('Bạn không có quyền truy cập trang này');
            return;
        }

        this.currentPage = pageName;

        // Cập nhật active menu
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
            if (item.getAttribute('data-page') === pageName) {
                item.classList.add('active');
            }
        });

        // Cập nhật title
        const pageTitles = {
            'dashboard': 'Dashboard',
            'students': 'Quản lý Học viên',
            'parents': 'Quản lý Phụ huynh',
            'teachers': 'Quản lý Giáo viên',
            'classes': 'Quản lý Lớp học',
            'subjects': 'Quản lý Môn học',
            'rooms': 'Quản lý Phòng học',
            'enrollments': 'Đăng ký học',
            'attendance': 'Điểm danh',
            'makeup': 'Quản lý Học bù',
            'tuition': 'Quản lý Học phí',
            'payments': 'Thanh toán',
            'evaluations': 'Đánh giá Học viên',
            'promotions': 'Quản lý Khuyến mãi',
            'reports': 'Báo cáo Học tập',
            'contact-book': 'Sổ liên lạc',
            'statistics': 'Thống kê',
            'users': 'Người dùng & Phân quyền',
            'backup': 'Backup/Restore',
            'settings': 'Cài đặt',
            'center-info': 'Thông tin Trung tâm',
        };

        const pageTitle = document.getElementById('pageTitle');
        if (pageTitle) {
            pageTitle.textContent = pageTitles[pageName] || pageName;
        }

        // Render nội dung trang
        this.renderPage(pageName);

        // Ghi log
        AuthManager.logActivity('VIEW_PAGE', `Xem trang: ${pageTitles[pageName] || pageName}`);
    },

    /**
     * Render nội dung trang
     * @param {string} pageName - Tên trang
     */
    renderPage(pageName) {
        const contentArea = document.getElementById('contentArea');
        if (!contentArea) return;

        // Hiển thị loading
        contentArea.innerHTML = `
            <div class="loading-screen">
                <div class="loading-spinner"></div>
                <p>Đang tải...</p>
            </div>
        `;

        // Render theo từng trang
        setTimeout(() => {
            switch (pageName) {
                case 'dashboard':
                    PageDashboard.render(contentArea);
                    break;

                // Các trang khác sẽ được code ở các Task tiếp theo
                default:
                    contentArea.innerHTML = `
                        <div class="empty-state">
                            <div class="empty-state-icon">🚧</div>
                            <h3 class="empty-state-title">Đang phát triển</h3>
                            <p class="empty-state-text">
                                Trang "${pageName}" đang được phát triển.<br>
                                Vui lòng quay lại sau!
                            </p>
                            <button class="btn btn-primary" onclick="UIManager.loadPage('dashboard')">
                                ← Về Dashboard
                            </button>
                        </div>
                    `;
            }
        }, 100);
    },

    /**
     * Hiển thị giao diện chính (sau khi đăng nhập)
     */
    showMainApp() {
        document.getElementById('loginScreen').style.display = 'none';
        document.getElementById('mainApp').style.display = 'flex';
    },

    /**
     * Hiển thị màn hình đăng nhập
     */
    showLoginScreen() {
        document.getElementById('loginScreen').style.display = 'flex';
        document.getElementById('mainApp').style.display = 'none';
    },
};

console.log('✅ PHẦN 6: UI Management đã load');


// ════════════════════════════════════════════════════════════════
// PHẦN 7: PAGE MODULES - CÁC TRANG
// ════════════════════════════════════════════════════════════════

/**
 * PageDashboard - Trang tổng quan
 */
const PageDashboard = {
    /**
     * Render trang Dashboard
     * @param {HTMLElement} container - Container để render
     */
    render(container) {
        const stats = this.getStats();

        container.innerHTML = `
            <!-- Stats Cards -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon">👨‍🎓</div>
                    <div class="stat-info">
                        <div class="stat-value">${stats.totalStudents}</div>
                        <div class="stat-label">Tổng học viên</div>
                        <div class="stat-change positive">+${stats.newStudentsThisMonth} tháng này</div>
                    </div>
                </div>
                
                <div class="stat-card success">
                    <div class="stat-icon">👨‍🏫</div>
                    <div class="stat-info">
                        <div class="stat-value">${stats.totalTeachers}</div>
                        <div class="stat-label">Giáo viên</div>
                        <div class="stat-change">${stats.activeTeachers} đang hoạt động</div>
                    </div>
                </div>
                
                <div class="stat-card warning">
                    <div class="stat-icon">📚</div>
                    <div class="stat-info">
                        <div class="stat-value">${stats.totalClasses}</div>
                        <div class="stat-label">Lớp học</div>
                        <div class="stat-change">${stats.activeClasses} đang dạy</div>
                    </div>
                </div>
                
                <div class="stat-card danger">
                    <div class="stat-icon">💰</div>
                    <div class="stat-info">
                        <div class="stat-value">${formatCurrency(stats.revenueThisMonth)}</div>
                        <div class="stat-label">Doanh thu tháng</div>
                        <div class="stat-change ${stats.totalDebt > 0 ? 'negative' : ''}">
                            ${stats.totalDebt > 0 ? 'Công nợ: ' + formatCurrency(stats.totalDebt) : 'Không có nợ'}
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Quick Actions -->
            <div class="card mb-3">
                <div class="card-header">
                    <h3 class="card-title">⚡ Thao tác nhanh</h3>
                </div>
                <div class="card-body">
                    <div style="display: flex; flex-wrap: wrap; gap: 12px;">
                        <button class="btn btn-primary" onclick="UIManager.loadPage('students')">
                            ➕ Thêm học viên
                        </button>
                        <button class="btn btn-success" onclick="UIManager.loadPage('attendance')">
                            ✅ Điểm danh
                        </button>
                        <button class="btn btn-warning" onclick="UIManager.loadPage('tuition')">
                            💰 Thu học phí
                        </button>
                        <button class="btn btn-secondary" onclick="UIManager.loadPage('reports')">
                            📊 Xem báo cáo
                        </button>
                    </div>
                </div>
            </div>
            
            <!-- Recent Activities & Schedule -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 20px;">
                <!-- Công nợ cần thu -->
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">⚠️ Công nợ cần thu</h3>
                    </div>
                    <div class="card-body" style="padding: 0;">
                        ${this.renderDebtTable(stats.debtList)}
                    </div>
                </div>
                
                <!-- Lịch dạy hôm nay -->
                <div class="card">
                    <div class="card-header">
                        <h3 class="card-title">📅 Lịch dạy hôm nay</h3>
                    </div>
                    <div class="card-body" style="padding: 0;">
                        ${this.renderTodaySchedule(stats.todayClasses)}
                    </div>
                </div>
            </div>
            
            <!-- System Info -->
            <div class="card mt-3">
                <div class="card-header">
                    <h3 class="card-title">ℹ️ Thông tin hệ thống</h3>
                </div>
                <div class="card-body">
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
                        <div>
                            <strong>Phiên bản:</strong> ${APP_CONFIG.appVersion}
                        </div>
                        <div>
                            <strong>Chế độ:</strong> Offline
                        </div>
                        <div>
                            <strong>Dữ liệu:</strong> ${StorageManager.getStorageInfo().appSizeFormatted}
                        </div>
                        <div>
                            <strong>Đăng nhập:</strong> ${AuthManager.getCurrentUser()?.fullName}
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Lấy thống kê Dashboard
     */
    getStats() {
        const students = DataManager.getAll(STORAGE_KEYS.students);
        const teachers = DataManager.getAll(STORAGE_KEYS.teachers);
        const classes = DataManager.getAll(STORAGE_KEYS.classes);
        const tuitions = DataManager.getAll(STORAGE_KEYS.tuitions);
        const payments = DataManager.getAll(STORAGE_KEYS.payments);

        // Tháng hiện tại
        const thisMonth = getCurrentDate().substring(0, 7); // YYYY-MM

        // Học viên mới tháng này
        const newStudentsThisMonth = students.filter(s =>
            s.enrollmentDate && s.enrollmentDate.startsWith(thisMonth)
        ).length;

        // Doanh thu tháng này
        const revenueThisMonth = payments
            .filter(p => p.paymentDate && p.paymentDate.startsWith(thisMonth))
            .reduce((sum, p) => sum + p.amount, 0);

        // Tổng công nợ
        const totalDebt = tuitions
            .filter(t => t.debtAmount > 0)
            .reduce((sum, t) => sum + t.debtAmount, 0);

        // Danh sách công nợ
        const debtList = tuitions
            .filter(t => t.debtAmount > 0)
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .slice(0, 5);

        // Lớp học hôm nay
        const today = new Date().getDay(); // 0-6 (0 = CN)
        const todayClasses = classes
            .filter(c => c.status === STATUS.CLASS.ACTIVE)
            .filter(c => c.schedule && c.schedule.some(s => s.dayOfWeek === (today === 0 ? 7 : today)))
            .slice(0, 5);

        return {
            totalStudents: students.length,
            newStudentsThisMonth,
            totalTeachers: teachers.length,
            activeTeachers: teachers.filter(t => t.status === STATUS.GENERAL.ACTIVE).length,
            totalClasses: classes.length,
            activeClasses: classes.filter(c => c.status === STATUS.CLASS.ACTIVE).length,
            revenueThisMonth,
            totalDebt,
            debtList,
            todayClasses,
        };
    },

    /**
     * Render bảng công nợ
     */
    renderDebtTable(debtList) {
        if (debtList.length === 0) {
            return `
                <div style="padding: 40px; text-align: center; color: var(--success-color);">
                    ✅ Không có công nợ
                </div>
            `;
        }

        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Học viên</th>
                        <th>Số nợ</th>
                        <th>Hạn nộp</th>
                    </tr>
                </thead>
                <tbody>
                    ${debtList.map(debt => {
            const isOverdue = new Date(debt.dueDate) < new Date();
            return `
                            <tr>
                                <td>${escapeHtml(debt.studentName)}</td>
                                <td style="color: var(--danger-color); font-weight: 600;">
                                    ${formatCurrency(debt.debtAmount)}
                                </td>
                                <td style="${isOverdue ? 'color: var(--danger-color);' : ''}">
                                    ${formatDate(debt.dueDate)}
                                    ${isOverdue ? ' (Quá hạn)' : ''}
                                </td>
                            </tr>
                        `;
        }).join('')}
                </tbody>
            </table>
        `;
    },

    /**
     * Render lịch dạy hôm nay
     */
    renderTodaySchedule(todayClasses) {
        if (todayClasses.length === 0) {
            return `
                <div style="padding: 40px; text-align: center; color: var(--text-secondary);">
                    📭 Không có lịch dạy hôm nay
                </div>
            `;
        }

        const today = new Date().getDay();
        const dayOfWeek = today === 0 ? 7 : today;

        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Thời gian</th>
                        <th>Lớp</th>
                        <th>Giáo viên</th>
                    </tr>
                </thead>
                <tbody>
                    ${todayClasses.map(cls => {
            const schedule = cls.schedule.find(s => s.dayOfWeek === dayOfWeek);
            return `
                            <tr>
                                <td style="font-weight: 600;">
                                    ${schedule.startTime} - ${schedule.endTime}
                                </td>
                                <td>${escapeHtml(cls.name)}</td>
                                <td>${escapeHtml(cls.teacherName)}</td>
                            </tr>
                        `;
        }).join('')}
                </tbody>
            </table>
        `;
    },
};

console.log('✅ PHẦN 7: Page Modules đã load');


// ════════════════════════════════════════════════════════════════
// PHẦN 8: KHỞI ĐỘNG HỆ THỐNG
// ════════════════════════════════════════════════════════════════

/**
 * Khởi động ứng dụng
 */
async function initializeApp() {
    console.log('🚀 Đang khởi động hệ thống...');
    console.log('═'.repeat(50));

    try {
        // 1. Khởi tạo dữ liệu mẫu nếu chưa có
        await initializeSampleData();

        // 2. Khởi tạo Toast và Modal
        Toast.init();
        Modal.init();

        // 3. Kiểm tra đăng nhập
        const isLoggedIn = AuthManager.init();

        if (isLoggedIn) {
            // Đã đăng nhập - hiển thị giao diện chính
            UIManager.showMainApp();
            UIManager.init();
            Toast.success(`Xin chào, ${AuthManager.getCurrentUser().fullName}!`);
        } else {
            // Chưa đăng nhập - hiển thị form đăng nhập
            UIManager.showLoginScreen();
            initLoginForm();
        }

        console.log('═'.repeat(50));
        console.log('✅ Hệ thống đã sẵn sàng!');
        console.log('📌 Tài khoản mặc định: admin / admin123');

    } catch (error) {
        console.error('❌ Lỗi khởi động:', error);
        alert('Lỗi khởi động hệ thống. Vui lòng tải lại trang.');
    }
}

/**
 * Khởi tạo form đăng nhập
 */
function initLoginForm() {
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');

    if (!loginForm) return;

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;

        // Ẩn lỗi cũ
        loginError.style.display = 'none';

        // Hiển thị loading
        const btnLogin = loginForm.querySelector('.btn-login');
        const btnText = btnLogin.querySelector('.btn-text');
        const btnLoading = btnLogin.querySelector('.btn-loading');

        btnText.style.display = 'none';
        btnLoading.style.display = 'flex';
        btnLogin.disabled = true;

        // Gọi login
        const result = await AuthManager.login(username, password, rememberMe);

        // Xử lý kết quả
        if (result.success) {
            Toast.success('Đăng nhập thành công!');
            UIManager.showMainApp();
            UIManager.init();
        } else {
            // Hiển thị lỗi
            loginError.querySelector('.error-message').textContent = result.message;
            loginError.style.display = 'flex';

            // Reset button
            btnText.style.display = 'inline';
            btnLoading.style.display = 'none';
            btnLogin.disabled = false;
        }
    });
}

/**
 * Toggle hiển thị mật khẩu
 */
function togglePasswordVisibility() {
    const passwordInput = document.getElementById('password');
    const toggleBtn = document.querySelector('.toggle-password');

    if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        toggleBtn.textContent = '🙈';
    } else {
        passwordInput.type = 'password';
        toggleBtn.textContent = '👁️';
    }
}

/**
 * Hiển thị form đổi mật khẩu
 */
function showChangePassword() {
    Modal.show({
        title: '🔐 Đổi mật khẩu',
        content: `
            <form id="changePasswordForm">
                <div class="form-group">
                    <label class="form-label required">Mật khẩu hiện tại</label>
                    <input type="password" id="oldPassword" class="form-control" required>
                </div>
                <div class="form-group">
                    <label class="form-label required">Mật khẩu mới</label>
                    <input type="password" id="newPassword" class="form-control" required minlength="6">
                    <div class="form-hint">Tối thiểu ${APP_CONFIG.passwordMinLength} ký tự</div>
                </div>
                <div class="form-group">
                    <label class="form-label required">Xác nhận mật khẩu mới</label>
                    <input type="password" id="confirmPassword" class="form-control" required>
                </div>
            </form>
        `,
        buttons: [
            { text: 'Hủy', class: 'btn-secondary', onclick: 'Modal.hide()' },
            { text: 'Đổi mật khẩu', class: 'btn-primary', onclick: 'submitChangePassword()' },
        ],
    });
}

/**
 * Submit đổi mật khẩu
 */
async function submitChangePassword() {
    const oldPassword = document.getElementById('oldPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (newPassword !== confirmPassword) {
        Toast.error('Mật khẩu xác nhận không khớp');
        return;
    }

    const result = await AuthManager.changePassword(oldPassword, newPassword);

    if (result.success) {
        Modal.hide();
        Toast.success(result.message);
    } else {
        Toast.error(result.message);
    }
}

/**
 * Hiển thị thông tin cá nhân
 */
function showProfile() {
    const user = AuthManager.getCurrentUser();
    if (!user) return;

    Modal.show({
        title: '👤 Thông tin cá nhân',
        content: `
            <div style="padding: 10px 0;">
                <div class="form-group">
                    <label class="form-label">Tên đăng nhập</label>
                    <input type="text" class="form-control" value="${escapeHtml(user.username)}" disabled>
                </div>
                <div class="form-group">
                    <label class="form-label">Họ và tên</label>
                    <input type="text" class="form-control" value="${escapeHtml(user.fullName)}" disabled>
                </div>
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <input type="text" class="form-control" value="${escapeHtml(user.email || '')}" disabled>
                </div>
                <div class="form-group">
                    <label class="form-label">Vai trò</label>
                    <input type="text" class="form-control" value="${USER_ROLES[user.role.toUpperCase()]?.name || user.role}" disabled>
                </div>
                <div class="form-group">
                    <label class="form-label">Thời gian đăng nhập</label>
                    <input type="text" class="form-control" value="${user.loginTime}" disabled>
                </div>
            </div>
        `,
        buttons: [
            { text: 'Đóng', class: 'btn-primary', onclick: 'Modal.hide()' },
        ],
    });
}

/**
 * Đăng xuất (gọi từ dropdown)
 */
function logout() {
    Modal.confirm('Bạn có chắc muốn đăng xuất?', () => {
        AuthManager.logout();
    });
}

// ════════════════════════════════════════════════════════════════
// TASK 1.2: MODULE QUẢN LÝ HỌC VIÊN
// ════════════════════════════════════════════════════════════════

/**
 * PageStudents - Trang quản lý học viên
 */
const PageStudents = {
    // State
    currentPage: 1,
    pageSize: 10,
    searchText: '',
    filterStatus: '',
    filterLevel: '',

    /**
     * Render trang Học viên
     */
    render(container) {
        const stats = this.getStats();

        container.innerHTML = `
            <!-- Stats Cards -->
            <div class="page-stats">
                <div class="page-stat-card">
                    <div class="page-stat-icon blue">👨‍🎓</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value">${stats.total}</div>
                        <div class="page-stat-label">Tổng học viên</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon green">✅</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value green">${stats.active}</div>
                        <div class="page-stat-label">Đang học</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon orange">🆕</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value orange">${stats.trial}</div>
                        <div class="page-stat-label">Học thử</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon purple">🎓</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value">${stats.completed}</div>
                        <div class="page-stat-label">Hoàn thành</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon green">💰</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value green">${this.formatShortCurrency(stats.revenue)}</div>
                        <div class="page-stat-label">Doanh thu</div>
                    </div>
                </div>
            </div>
            
            <!-- Toolbar -->
            <div class="page-toolbar">
                <div class="toolbar-search">
                    <span class="search-icon">🔍</span>
                    <input type="text" 
                           id="studentSearch" 
                           placeholder="Tìm theo tên, ID học viên..."
                           value="${escapeHtml(this.searchText)}"
                           onkeyup="PageStudents.handleSearch(event)">
                </div>
                
                <div class="toolbar-filters">
                    <div class="toolbar-filter">
                        <select id="filterStatus" onchange="PageStudents.handleFilterStatus(this.value)">
                            <option value="">Tất cả trạng thái</option>
                            <option value="active" ${this.filterStatus === 'active' ? 'selected' : ''}>Đang học</option>
                            <option value="trial" ${this.filterStatus === 'trial' ? 'selected' : ''}>Học thử</option>
                            <option value="suspended" ${this.filterStatus === 'suspended' ? 'selected' : ''}>Tạm nghỉ</option>
                            <option value="completed" ${this.filterStatus === 'completed' ? 'selected' : ''}>Hoàn thành</option>
                            <option value="dropped" ${this.filterStatus === 'dropped' ? 'selected' : ''}>Đã nghỉ</option>
                        </select>
                    </div>
                    <div class="toolbar-filter">
                        <select id="filterLevel" onchange="PageStudents.handleFilterLevel(this.value)">
                            <option value="">Tất cả trình độ</option>
                            <option value="beginner" ${this.filterLevel === 'beginner' ? 'selected' : ''}>Cơ bản</option>
                            <option value="intermediate" ${this.filterLevel === 'intermediate' ? 'selected' : ''}>Trung cấp</option>
                            <option value="advanced" ${this.filterLevel === 'advanced' ? 'selected' : ''}>Nâng cao</option>
                        </select>
                    </div>
                </div>
                
                <div class="toolbar-actions">
                    <button class="btn-export" onclick="PageStudents.exportExcel()">
                        <span>📊</span> Export Excel
                    </button>
                    <button class="btn-add" onclick="PageStudents.showAddModal()">
                        <span>➕</span> Thêm học viên mới
                    </button>
                </div>
            </div>
            
            <!-- Table -->
            <div class="student-table">
                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>HỌC VIÊN</th>
                                <th>LIÊN HỆ</th>
                                <th>TRÌNH ĐỘ</th>
                                <th>TRẠNG THÁI</th>
                                <th>GIÁO VIÊN</th>
                                <th>TIẾN ĐỘ</th>
                                <th>THAO TÁC</th>
                            </tr>
                        </thead>
                        <tbody id="studentTableBody">
                            ${this.renderTableBody()}
                        </tbody>
                    </table>
                </div>
                
                <!-- Footer -->
                <div class="table-footer">
                    <div class="table-info" id="tableInfo">
                        ${this.renderTableInfo()}
                    </div>
                    <div class="table-pagination" id="tablePagination">
                        ${this.renderPagination()}
                    </div>
                    <div>
                        <select class="page-size-select" onchange="PageStudents.handlePageSize(this.value)">
                            <option value="10" ${this.pageSize === 10 ? 'selected' : ''}>10 / trang</option>
                            <option value="25" ${this.pageSize === 25 ? 'selected' : ''}>25 / trang</option>
                            <option value="50" ${this.pageSize === 50 ? 'selected' : ''}>50 / trang</option>
                        </select>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Lấy thống kê
     */
    getStats() {
        const students = DataManager.getAll(STORAGE_KEYS.students);
        const payments = DataManager.getAll(STORAGE_KEYS.payments);

        // Tính doanh thu từ học phí
        const revenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

        return {
            total: students.length,
            active: students.filter(s => s.status === STATUS.STUDENT.ACTIVE).length,
            trial: students.filter(s => s.status === STATUS.STUDENT.TRIAL).length,
            completed: students.filter(s => s.status === STATUS.STUDENT.COMPLETED).length,
            suspended: students.filter(s => s.status === STATUS.STUDENT.SUSPENDED).length,
            revenue: revenue,
        };
    },

    /**
     * Format tiền ngắn gọn (14.1M)
     */
    formatShortCurrency(amount) {
        if (amount >= 1000000000) {
            return (amount / 1000000000).toFixed(1) + 'B';
        } else if (amount >= 1000000) {
            return (amount / 1000000).toFixed(1) + 'M';
        } else if (amount >= 1000) {
            return (amount / 1000).toFixed(0) + 'K';
        }
        return amount.toString();
    },

    /**
     * Lấy danh sách học viên đã lọc và phân trang
     */
    getFilteredStudents() {
        let students = DataManager.getAll(STORAGE_KEYS.students);

        // Tìm kiếm
        if (this.searchText) {
            const search = this.searchText.toLowerCase();
            students = students.filter(s =>
                s.fullName.toLowerCase().includes(search) ||
                s.code.toLowerCase().includes(search) ||
                (s.parentPhone && s.parentPhone.includes(search))
            );
        }

        // Lọc theo trạng thái
        if (this.filterStatus) {
            students = students.filter(s => s.status === this.filterStatus);
        }

        // Lọc theo trình độ (dựa vào lớp đang học)
        if (this.filterLevel) {
            const enrollments = DataManager.getAll(STORAGE_KEYS.enrollments);
            const classes = DataManager.getAll(STORAGE_KEYS.classes);

            const studentIdsWithLevel = enrollments
                .filter(e => {
                    const cls = classes.find(c => c.id === e.classId);
                    return cls && cls.level === this.filterLevel;
                })
                .map(e => e.studentId);

            students = students.filter(s => studentIdsWithLevel.includes(s.id));
        }

        return students;
    },

    /**
     * Render body bảng
     */
    renderTableBody() {
        const students = this.getFilteredStudents();
        const start = (this.currentPage - 1) * this.pageSize;
        const end = start + this.pageSize;
        const pageStudents = students.slice(start, end);

        if (pageStudents.length === 0) {
            return `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px;">
                        <div class="empty-state">
                            <div class="empty-state-icon">📭</div>
                            <h3 class="empty-state-title">Không có dữ liệu</h3>
                            <p class="empty-state-text">Chưa có học viên nào hoặc không tìm thấy kết quả phù hợp</p>
                        </div>
                    </td>
                </tr>
            `;
        }

        return pageStudents.map(student => this.renderStudentRow(student)).join('');
    },

    /**
     * Render 1 dòng học viên
     */
    renderStudentRow(student) {
        const age = calculateAge(student.dateOfBirth);
        const avatarClass = student.gender === 'female' ? 'female' : 'male';
        const initial = student.fullName.charAt(0).toUpperCase();

        // Lấy thông tin lớp và giáo viên
        const enrollmentInfo = this.getStudentEnrollmentInfo(student.id);

        // Status badge
        const statusConfig = {
            [STATUS.STUDENT.ACTIVE]: { class: 'active', text: 'Đang học' },
            [STATUS.STUDENT.TRIAL]: { class: 'trial', text: 'Học thử' },
            [STATUS.STUDENT.SUSPENDED]: { class: 'suspended', text: 'Tạm nghỉ' },
            [STATUS.STUDENT.COMPLETED]: { class: 'completed', text: 'Hoàn thành' },
            [STATUS.STUDENT.DROPPED]: { class: 'suspended', text: 'Đã nghỉ' },
        };
        const status = statusConfig[student.status] || { class: '', text: student.status };

        // Progress
        const progressPercent = enrollmentInfo.totalSessions > 0
            ? Math.round((enrollmentInfo.usedSessions / enrollmentInfo.totalSessions) * 100)
            : 0;
        const progressColor = progressPercent < 30 ? 'green' : progressPercent < 70 ? 'orange' : 'red';

        return `
            <tr>
                <td>
                    <span style="color: var(--primary-color); font-weight: 600;">${escapeHtml(student.code)}</span>
                </td>
                <td>
                    <div class="student-info">
                        <div class="student-avatar ${avatarClass}">${initial}</div>
                        <div class="student-details">
                            <div class="student-name">${escapeHtml(student.fullName)}</div>
                            <div class="student-age">${age} tuổi</div>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="contact-info">
                        <div class="contact-phone">
                            <span class="icon">📞</span>
                            ${escapeHtml(student.parentPhone || '')}
                        </div>
                        <div class="contact-parent">
                            <span>👤</span>
                            ${escapeHtml(student.parentName || '')}
                        </div>
                    </div>
                </td>
                <td>
                    <span class="level-badge">${enrollmentInfo.level || 'Cơ bản'}</span>
                </td>
                <td>
                    <span class="status-badge ${status.class}">${status.text}</span>
                </td>
                <td>
                    ${enrollmentInfo.teacherName ? `
                        <div class="teacher-info">
                            <div class="teacher-avatar">${enrollmentInfo.teacherName.charAt(0)}</div>
                            <span class="teacher-name">${escapeHtml(enrollmentInfo.teacherName)}</span>
                        </div>
                    ` : '<span style="color: var(--text-muted);">-</span>'}
                </td>
                <td>
                    <div class="progress-info">
                        <div class="progress-text">${enrollmentInfo.usedSessions}/${enrollmentInfo.totalSessions} buổi</div>
                        <div class="progress-bar">
                            <div class="progress-bar-fill ${progressColor}" style="width: ${progressPercent}%"></div>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn view" title="Xem chi tiết" onclick="PageStudents.showDetail('${student.id}')">👁️</button>
                        <button class="action-btn schedule" title="Lịch học" onclick="PageStudents.showSchedule('${student.id}')">📅</button>
                        <button class="action-btn edit" title="Sửa" onclick="PageStudents.showEditModal('${student.id}')">✏️</button>
                        <button class="action-btn delete" title="Xóa" onclick="PageStudents.confirmDelete('${student.id}')">🗑️</button>
                    </div>
                </td>
            </tr>
        `;
    },

    /**
     * Lấy thông tin đăng ký học của học viên
     */
    getStudentEnrollmentInfo(studentId) {
        const enrollments = DataManager.getAll(STORAGE_KEYS.enrollments);
        const classes = DataManager.getAll(STORAGE_KEYS.classes);
        const teachers = DataManager.getAll(STORAGE_KEYS.teachers);

        const studentEnrollments = enrollments.filter(e => e.studentId === studentId);

        if (studentEnrollments.length === 0) {
            return {
                totalSessions: 0,
                usedSessions: 0,
                level: 'Cơ bản',
                teacherName: null,
            };
        }

        // Tổng hợp từ tất cả các đăng ký
        let totalSessions = 0;
        let usedSessions = 0;
        let teacherName = null;
        let level = 'Cơ bản';

        studentEnrollments.forEach(enrollment => {
            totalSessions += enrollment.totalSessions || 0;
            usedSessions += enrollment.usedSessions || 0;

            const cls = classes.find(c => c.id === enrollment.classId);
            if (cls) {
                if (!teacherName) {
                    const teacher = teachers.find(t => t.id === cls.teacherId);
                    if (teacher) teacherName = teacher.fullName;
                }

                if (cls.level === 'intermediate') level = 'Trung cấp';
                else if (cls.level === 'advanced') level = 'Nâng cao';
            }
        });

        return { totalSessions, usedSessions, level, teacherName };
    },

    /**
     * Render thông tin bảng
     */
    renderTableInfo() {
        const students = this.getFilteredStudents();
        const total = students.length;
        const start = Math.min((this.currentPage - 1) * this.pageSize + 1, total);
        const end = Math.min(this.currentPage * this.pageSize, total);

        return `Hiển thị ${start}-${end} / ${total} học viên`;
    },

    /**
     * Render phân trang
     */
    renderPagination() {
        const students = this.getFilteredStudents();
        const totalPages = Math.ceil(students.length / this.pageSize);

        if (totalPages <= 1) return '';

        let html = '';

        // Nút Previous
        html += `<button class="page-btn" onclick="PageStudents.goToPage(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''}>◀</button>`;

        // Các số trang
        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 1 && i <= this.currentPage + 1)) {
                html += `<button class="page-btn ${i === this.currentPage ? 'active' : ''}" onclick="PageStudents.goToPage(${i})">${i}</button>`;
            } else if (i === this.currentPage - 2 || i === this.currentPage + 2) {
                html += `<span style="padding: 0 8px;">...</span>`;
            }
        }

        // Nút Next
        html += `<button class="page-btn" onclick="PageStudents.goToPage(${this.currentPage + 1})" ${this.currentPage === totalPages ? 'disabled' : ''}>▶</button>`;

        return html;
    },

    /**
     * Refresh bảng
     */
    refreshTable() {
        const tbody = document.getElementById('studentTableBody');
        const info = document.getElementById('tableInfo');
        const pagination = document.getElementById('tablePagination');

        if (tbody) tbody.innerHTML = this.renderTableBody();
        if (info) info.innerHTML = this.renderTableInfo();
        if (pagination) pagination.innerHTML = this.renderPagination();
    },

    // ─── Event Handlers ───

    handleSearch: debounce(function (event) {
        PageStudents.searchText = event.target.value;
        PageStudents.currentPage = 1;
        PageStudents.refreshTable();
    }, 300),

    handleFilterStatus(value) {
        this.filterStatus = value;
        this.currentPage = 1;
        this.refreshTable();
    },

    handleFilterLevel(value) {
        this.filterLevel = value;
        this.currentPage = 1;
        this.refreshTable();
    },

    handlePageSize(value) {
        this.pageSize = parseInt(value);
        this.currentPage = 1;
        this.refreshTable();
    },

    goToPage(page) {
        const students = this.getFilteredStudents();
        const totalPages = Math.ceil(students.length / this.pageSize);

        if (page >= 1 && page <= totalPages) {
            this.currentPage = page;
            this.refreshTable();
        }
    },

    // ─── Modal Xem Chi tiết ───

    showDetail(studentId) {
        const student = DataManager.getById(STORAGE_KEYS.students, studentId);
        if (!student) {
            Toast.error('Không tìm thấy học viên');
            return;
        }

        const age = calculateAge(student.dateOfBirth);
        const avatarClass = student.gender === 'female' ? 'female' : 'male';
        const initial = student.fullName.charAt(0).toUpperCase();

        // Lấy thông tin lớp đang học
        const enrollments = DataManager.getAll(STORAGE_KEYS.enrollments).filter(e => e.studentId === studentId);
        const classes = DataManager.getAll(STORAGE_KEYS.classes);

        // Lấy thông tin tài chính
        const tuitions = DataManager.getAll(STORAGE_KEYS.tuitions).filter(t => t.studentId === studentId);
        const totalPaid = tuitions.reduce((sum, t) => sum + (t.paidAmount || 0), 0);
        const totalDebt = tuitions.reduce((sum, t) => sum + (t.debtAmount || 0), 0);

        // Status badge
        const statusConfig = {
            [STATUS.STUDENT.ACTIVE]: { class: 'active', text: 'Đang học' },
            [STATUS.STUDENT.TRIAL]: { class: 'trial', text: 'Học thử' },
            [STATUS.STUDENT.SUSPENDED]: { class: 'suspended', text: 'Tạm nghỉ' },
            [STATUS.STUDENT.COMPLETED]: { class: 'completed', text: 'Hoàn thành' },
            [STATUS.STUDENT.DROPPED]: { class: 'suspended', text: 'Đã nghỉ' },
        };
        const status = statusConfig[student.status] || { class: '', text: student.status };

        const classListHtml = enrollments.map(enrollment => {
            const cls = classes.find(c => c.id === enrollment.classId);
            if (!cls) return '';

            const remaining = enrollment.totalSessions - enrollment.usedSessions;
            const iconClass = cls.subjectName?.includes('Cờ') ? 'chess' :
                cls.subjectName?.includes('Mỹ') ? 'art' :
                    cls.subjectName?.includes('Toán') ? 'math' :
                        cls.subjectName?.includes('Anh') ? 'english' : 'dance';

            return `
                <div class="class-item">
                    <div class="class-icon ${iconClass}">📚</div>
                    <div class="class-details">
                        <div class="class-name">${escapeHtml(cls.name)}</div>
                        <div class="class-teacher">${escapeHtml(cls.teacherName || '')}</div>
                    </div>
                    <div class="class-progress">
                        <div class="class-progress-text">${enrollment.usedSessions}/${enrollment.totalSessions}</div>
                        <div class="class-progress-remaining">còn ${remaining} buổi</div>
                    </div>
                </div>
            `;
        }).join('');

        Modal.show({
            title: '',
            size: 'lg',
            content: `
                <div class="modal-detail-header">
                    <div class="modal-avatar ${avatarClass}">${initial}</div>
                    <div class="modal-info">
                        <h2>${escapeHtml(student.fullName)}</h2>
                        <div class="modal-meta">
                            <span>🆔 ${escapeHtml(student.code)}</span>
                            <span>🎂 ${age} tuổi</span>
                            <span>${student.gender === 'female' ? '👧 Nữ' : '👦 Nam'}</span>
                        </div>
                        <span class="status-badge ${status.class}">${status.text}</span>
                    </div>
                </div>
                
                <div class="modal-section">
                    <div class="modal-section-title">📞 Thông tin liên hệ</div>
                    <div class="modal-grid">
                        <div class="modal-field">
                            <div class="modal-field-label">Phụ huynh</div>
                            <div class="modal-field-value">${escapeHtml(student.parentName || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">Số điện thoại</div>
                            <div class="modal-field-value">${escapeHtml(student.parentPhone || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field" style="grid-column: span 2;">
                            <div class="modal-field-label">Địa chỉ</div>
                            <div class="modal-field-value">${escapeHtml(student.address || 'Chưa có')}</div>
                        </div>
                    </div>
                </div>
                
                <div class="modal-section">
                    <div class="modal-section-title">📚 Thông tin học tập</div>
                    <div class="modal-grid">
                        <div class="modal-field">
                            <div class="modal-field-label">Ngày nhập học</div>
                            <div class="modal-field-value">${formatDate(student.enrollmentDate)}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">Nguồn giới thiệu</div>
                            <div class="modal-field-value">${escapeHtml(student.referralSource || 'Không rõ')}</div>
                        </div>
                    </div>
                    
                    <div style="margin-top: 16px;">
                        <div class="modal-field-label" style="margin-bottom: 12px;">LỚP ĐANG HỌC (${enrollments.length})</div>
                        <div class="class-list">
                            ${classListHtml || '<p style="color: var(--text-muted);">Chưa đăng ký lớp nào</p>'}
                        </div>
                    </div>
                </div>
                
                <div class="modal-section">
                    <div class="modal-section-title">💰 Thông tin tài chính</div>
                    <div class="modal-grid">
                        <div class="modal-field">
                            <div class="modal-field-label">Đã thanh toán</div>
                            <div class="modal-field-value highlight">${formatCurrency(totalPaid)}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">Còn nợ</div>
                            <div class="modal-field-value ${totalDebt > 0 ? 'danger' : ''}">${formatCurrency(totalDebt)}</div>
                        </div>
                    </div>
                </div>
                
                ${student.healthNotes || student.notes ? `
                    <div class="modal-section">
                        <div class="modal-section-title">📝 Ghi chú</div>
                        ${student.healthNotes ? `<p><strong>Sức khỏe:</strong> ${escapeHtml(student.healthNotes)}</p>` : ''}
                        ${student.notes ? `<p><strong>Khác:</strong> ${escapeHtml(student.notes)}</p>` : ''}
                    </div>
                ` : ''}
            `,
            buttons: [
                { text: 'Đóng', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '✏️ Chỉnh sửa', class: 'btn-primary', onclick: `Modal.hide(); PageStudents.showEditModal('${studentId}')` },
            ],
        });

        AuthManager.logActivity('VIEW', `Xem chi tiết học viên: ${student.fullName}`);
    },

    // ─── Modal Lịch học ───

    showSchedule(studentId) {
        const student = DataManager.getById(STORAGE_KEYS.students, studentId);
        if (!student) {
            Toast.error('Không tìm thấy học viên');
            return;
        }

        const enrollments = DataManager.getAll(STORAGE_KEYS.enrollments).filter(e => e.studentId === studentId);
        const classes = DataManager.getAll(STORAGE_KEYS.classes);

        // Lấy tất cả lịch học
        const schedules = [];
        enrollments.forEach(enrollment => {
            const cls = classes.find(c => c.id === enrollment.classId);
            if (cls && cls.schedule) {
                cls.schedule.forEach(sch => {
                    schedules.push({
                        dayOfWeek: sch.dayOfWeek,
                        startTime: sch.startTime,
                        endTime: sch.endTime,
                        className: cls.name,
                    });
                });
            }
        });

        // Sắp xếp theo thứ
        schedules.sort((a, b) => a.dayOfWeek - b.dayOfWeek);

        const dayNames = ['', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];

        const scheduleHtml = schedules.length > 0 ? schedules.map(sch => `
            <div class="schedule-item">
                <div class="schedule-day">Th</div>
                <div class="schedule-info">
                    <div class="schedule-time">${dayNames[sch.dayOfWeek]} - ${sch.startTime} đến ${sch.endTime}</div>
                    <div class="schedule-class">${escapeHtml(sch.className)}</div>
                </div>
            </div>
        `).join('') : '<p style="text-align: center; color: var(--text-muted); padding: 20px;">Chưa có lịch học</p>';

        Modal.show({
            title: `📅 Lịch học của ${student.fullName}`,
            content: `
                <div class="schedule-list">
                    ${scheduleHtml}
                </div>
            `,
            buttons: [
                { text: 'Đóng', class: 'btn-secondary', onclick: 'Modal.hide()' },
            ],
        });
    },

    // ─── Modal Thêm/Sửa Học viên ───

    showAddModal() {
        this.showStudentForm(null);
    },

    showEditModal(studentId) {
        const student = DataManager.getById(STORAGE_KEYS.students, studentId);
        if (!student) {
            Toast.error('Không tìm thấy học viên');
            return;
        }
        this.showStudentForm(student);
    },

    showStudentForm(student = null) {
        const isEdit = student !== null;
        const title = isEdit ? '✏️ Chỉnh sửa học viên' : '➕ Thêm học viên mới';

        // Lấy mã học viên mới nếu thêm mới
        const newCode = isEdit ? student.code : DataManager.getNextId(STORAGE_KEYS.students, 'HV');

        // Lấy danh sách phụ huynh để tìm kiếm
        const parents = DataManager.getAll(STORAGE_KEYS.parents);

        Modal.show({
            title: title,
            size: 'lg',
            content: `
                <form id="studentForm" onsubmit="PageStudents.handleSubmit(event, ${isEdit ? `'${student.id}'` : 'null'})">
                    <!-- Thông tin phụ huynh -->
                    <div class="form-section">
                        <div class="form-section-title">👨‍👩‍👧 Thông tin phụ huynh</div>
                        
                        <div class="parent-search-box">
                            <input type="text" 
                                id="parentSearch" 
                                placeholder="Tìm kiếm theo tên phụ huynh trong ô này để chọn nhanh"
                                autocomplete="off"
                                oninput="PageStudents.searchParent(this.value)">
                            <button type="button" class="btn-reset" onclick="PageStudents.resetParent()">🔄 Reset</button>
                            <div class="parent-dropdown" id="parentDropdown"></div>
                        </div>

                        <div style="display: flex; gap: 10px; margin-bottom: 16px;">
                            <button type="button" class="btn btn-outline" style="flex: 1;" onclick="PageStudents.showAddParentModal()">
                                ➕ Thêm phụ huynh mới
                            </button>
                            <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="Modal.hide(); UIManager.loadPage('parents')">
                                📋 Quản lý phụ huynh
                            </button>
                        </div>

                        
                        <input type="hidden" id="parentId" value="${isEdit && student.parentId ? student.parentId : ''}">
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label required">Tên phụ huynh</label>
                                <input type="text" id="parentName" class="form-control" 
                                       placeholder="Nhập tên phụ huynh"
                                       value="${isEdit ? escapeHtml(student.parentName || '') : ''}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label required">SĐT phụ huynh</label>
                                <input type="tel" id="parentPhone" class="form-control" 
                                       placeholder="0912345678"
                                       value="${isEdit ? escapeHtml(student.parentPhone || '') : ''}" required>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Thông tin học viên -->
                    <div class="form-section">
                        <div class="form-section-title">👨‍🎓 Thông tin học viên</div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Mã học viên</label>
                                <input type="text" id="studentCode" class="form-control" 
                                       value="${newCode}" readonly 
                                       style="background: #f8fafc;">
                            </div>
                            <div class="form-group">
                                <label class="form-label required">Họ và tên học viên</label>
                                <input type="text" id="fullName" class="form-control" 
                                       placeholder="Nhập họ và tên"
                                       value="${isEdit ? escapeHtml(student.fullName) : ''}" required>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label required">Ngày sinh</label>
                                <input type="date" id="dateOfBirth" class="form-control" 
                                       value="${isEdit ? student.dateOfBirth : ''}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Giới tính</label>
                                <select id="gender" class="form-control form-select">
                                    <option value="male" ${!isEdit || student.gender === 'male' ? 'selected' : ''}>Nam</option>
                                    <option value="female" ${isEdit && student.gender === 'female' ? 'selected' : ''}>Nữ</option>
                                </select>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Thông tin bổ sung -->
                    <div class="form-section">
                        <div class="form-section-title">📝 Thông tin bổ sung</div>
                        
                        <div class="form-group">
                            <label class="form-label">Địa chỉ</label>
                            <input type="text" id="address" class="form-control" 
                                   placeholder="Nhập địa chỉ"
                                   value="${isEdit ? escapeHtml(student.address || '') : ''}">
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Trường học</label>
                                <input type="text" id="school" class="form-control" 
                                       placeholder="Tên trường"
                                       value="${isEdit ? escapeHtml(student.school || '') : ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Lớp</label>
                                <input type="text" id="grade" class="form-control" 
                                       placeholder="VD: Lớp 2"
                                       value="${isEdit ? escapeHtml(student.grade || '') : ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Nguồn giới thiệu</label>
                                <select id="referralSource" class="form-control form-select">
                                    <option value="">-- Chọn --</option>
                                    <option value="Facebook" ${isEdit && student.referralSource === 'Facebook' ? 'selected' : ''}>Facebook</option>
                                    <option value="Zalo" ${isEdit && student.referralSource === 'Zalo' ? 'selected' : ''}>Zalo</option>
                                    <option value="Website" ${isEdit && student.referralSource === 'Website' ? 'selected' : ''}>Website</option>
                                    <option value="Bạn bè giới thiệu" ${isEdit && student.referralSource === 'Bạn bè giới thiệu' ? 'selected' : ''}>Bạn bè giới thiệu</option>
                                    <option value="Khác" ${isEdit && student.referralSource === 'Khác' ? 'selected' : ''}>Khác</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Ghi chú sức khỏe</label>
                                <input type="text" id="healthNotes" class="form-control" 
                                       placeholder="VD: Dị ứng đậu phộng"
                                       value="${isEdit ? escapeHtml(student.healthNotes || '') : ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Ghi chú khác</label>
                                <input type="text" id="notes" class="form-control" 
                                       placeholder="Ghi chú thêm"
                                       value="${isEdit ? escapeHtml(student.notes || '') : ''}">
                            </div>
                        </div>
                    </div>
                </form>
            `,
            buttons: [
                { text: '❌ Hủy', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '💾 Lưu học viên', class: 'btn-primary', onclick: `document.getElementById('studentForm').dispatchEvent(new Event('submit', {cancelable: true}))` },
            ],
        });
    },

    // Tìm kiếm phụ huynh
    searchParent(searchText) {
        const dropdown = document.getElementById('parentDropdown');
        if (!searchText || searchText.length < 2) {
            dropdown.classList.remove('show');
            return;
        }

        const parents = DataManager.getAll(STORAGE_KEYS.parents);
        const search = searchText.toLowerCase();

        const filtered = parents.filter(p =>
            p.fullName.toLowerCase().includes(search) ||
            (p.phone && p.phone.includes(search))
        ).slice(0, 5);

        if (filtered.length === 0) {
            dropdown.classList.remove('show');
            return;
        }

        dropdown.innerHTML = filtered.map(p => `
            <div class="parent-option" onclick="PageStudents.selectParent('${p.id}', '${escapeHtml(p.fullName)}', '${p.phone || ''}')">
                <div class="parent-option-name">${escapeHtml(p.fullName)}</div>
                <div class="parent-option-phone">📞 ${p.phone || 'Chưa có SĐT'}</div>
            </div>
        `).join('');

        dropdown.classList.add('show');
    },

    // Chọn phụ huynh từ dropdown
    selectParent(id, name, phone) {
        document.getElementById('parentId').value = id;
        document.getElementById('parentName').value = name;
        document.getElementById('parentPhone').value = phone;
        document.getElementById('parentSearch').value = '';
        document.getElementById('parentDropdown').classList.remove('show');
    },

    // Reset phụ huynh
    resetParent() {
        document.getElementById('parentId').value = '';
        document.getElementById('parentName').value = '';
        document.getElementById('parentPhone').value = '';
        document.getElementById('parentSearch').value = '';
    },

    // ─── Modal Thêm phụ huynh nhanh ───

    showAddParentModal() {
        // Lưu lại form học viên hiện tại
        const currentStudentForm = {
            code: document.getElementById('studentCode')?.value || '',
            fullName: document.getElementById('fullName')?.value || '',
            dateOfBirth: document.getElementById('dateOfBirth')?.value || '',
            gender: document.getElementById('gender')?.value || 'male',
            address: document.getElementById('address')?.value || '',
            school: document.getElementById('school')?.value || '',
            grade: document.getElementById('grade')?.value || '',
            referralSource: document.getElementById('referralSource')?.value || '',
            healthNotes: document.getElementById('healthNotes')?.value || '',
            notes: document.getElementById('notes')?.value || '',
        };

        // Lưu vào sessionStorage để khôi phục sau
        sessionStorage.setItem('tempStudentForm', JSON.stringify(currentStudentForm));

        Modal.show({
            title: '➕ Thêm phụ huynh mới',
            content: `
            <form id="quickParentForm">
                <div class="form-group">
                    <label class="form-label required">Họ và tên phụ huynh</label>
                    <input type="text" id="newParentName" class="form-control" 
                           placeholder="Nhập họ và tên" required>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label required">Số điện thoại</label>
                        <input type="tel" id="newParentPhone" class="form-control" 
                               placeholder="0912345678" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Quan hệ với học viên</label>
                        <select id="newParentRelationship" class="form-control form-select">
                            <option value="Bố">Bố</option>
                            <option value="Mẹ">Mẹ</option>
                            <option value="Ông">Ông</option>
                            <option value="Bà">Bà</option>
                            <option value="Anh/Chị">Anh/Chị</option>
                            <option value="Khác">Khác</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label class="form-label">Email</label>
                    <input type="email" id="newParentEmail" class="form-control" 
                           placeholder="email@example.com">
                </div>
                
                <div class="form-group">
                    <label class="form-label">Địa chỉ</label>
                    <input type="text" id="newParentAddress" class="form-control" 
                           placeholder="Nhập địa chỉ">
                </div>
                
                <div class="form-group">
                    <label class="form-label">Nghề nghiệp</label>
                    <input type="text" id="newParentOccupation" class="form-control" 
                           placeholder="Nghề nghiệp">
                </div>
            </form>
            
            <div style="background: #f0f9ff; border: 1px solid #bae6fd; border-radius: 8px; padding: 12px; margin-top: 16px;">
                <p style="font-size: 13px; color: #0369a1; margin: 0;">
                    💡 <strong>Lưu ý:</strong> Sau khi thêm phụ huynh, bạn sẽ quay lại form học viên với phụ huynh vừa tạo được chọn sẵn.
                </p>
            </div>
        `,
            buttons: [
                { text: '❌ Hủy', class: 'btn-secondary', onclick: 'PageStudents.cancelAddParent()' },
                { text: '💾 Lưu & Chọn phụ huynh', class: 'btn-primary', onclick: 'PageStudents.saveQuickParent()' },
            ],
        });
    },

    // Hủy thêm phụ huynh và quay lại form học viên
    cancelAddParent() {
        Modal.hide();

        // Khôi phục form học viên
        const savedForm = sessionStorage.getItem('tempStudentForm');
        if (savedForm) {
            const formData = JSON.parse(savedForm);
            setTimeout(() => {
                this.showStudentForm(null);

                // Điền lại dữ liệu sau khi modal mở
                setTimeout(() => {
                    if (formData.fullName) document.getElementById('fullName').value = formData.fullName;
                    if (formData.dateOfBirth) document.getElementById('dateOfBirth').value = formData.dateOfBirth;
                    if (formData.gender) document.getElementById('gender').value = formData.gender;
                    if (formData.address) document.getElementById('address').value = formData.address;
                    if (formData.school) document.getElementById('school').value = formData.school;
                    if (formData.grade) document.getElementById('grade').value = formData.grade;
                    if (formData.referralSource) document.getElementById('referralSource').value = formData.referralSource;
                    if (formData.healthNotes) document.getElementById('healthNotes').value = formData.healthNotes;
                    if (formData.notes) document.getElementById('notes').value = formData.notes;
                }, 100);
            }, 100);

            sessionStorage.removeItem('tempStudentForm');
        }
    },

    // Lưu phụ huynh và quay lại form học viên
    saveQuickParent() {
        const name = document.getElementById('newParentName').value.trim();
        const phone = document.getElementById('newParentPhone').value.trim();
        const relationship = document.getElementById('newParentRelationship').value;
        const email = document.getElementById('newParentEmail').value.trim();
        const address = document.getElementById('newParentAddress').value.trim();
        const occupation = document.getElementById('newParentOccupation').value.trim();

        // Validate
        if (!name) {
            Toast.error('Vui lòng nhập tên phụ huynh');
            return;
        }
        if (!phone) {
            Toast.error('Vui lòng nhập số điện thoại');
            return;
        }

        // Tạo mã phụ huynh mới
        const newCode = DataManager.getNextId(STORAGE_KEYS.parents, 'PH');

        // Tạo phụ huynh mới
        const newParent = DataManager.create(STORAGE_KEYS.parents, {
            code: newCode,
            fullName: name,
            phone: phone,
            phoneBackup: '',
            relationship: relationship,
            email: email,
            address: address,
            occupation: occupation,
            studentIds: [],
            notes: '',
        });

        Toast.success('Đã thêm phụ huynh mới!');
        AuthManager.logActivity('CREATE', `Thêm phụ huynh nhanh: ${name}`);

        Modal.hide();

        // Khôi phục form học viên với phụ huynh vừa tạo
        const savedForm = sessionStorage.getItem('tempStudentForm');
        const formData = savedForm ? JSON.parse(savedForm) : {};

        setTimeout(() => {
            this.showStudentForm(null);

            // Điền lại dữ liệu và chọn phụ huynh mới
            setTimeout(() => {
                // Điền thông tin phụ huynh mới
                document.getElementById('parentId').value = newParent.id;
                document.getElementById('parentName').value = name;
                document.getElementById('parentPhone').value = phone;

                // Điền lại các trường khác
                if (formData.fullName) document.getElementById('fullName').value = formData.fullName;
                if (formData.dateOfBirth) document.getElementById('dateOfBirth').value = formData.dateOfBirth;
                if (formData.gender) document.getElementById('gender').value = formData.gender;
                if (formData.address) document.getElementById('address').value = formData.address || address; // Dùng địa chỉ PH nếu HV chưa có
                if (formData.school) document.getElementById('school').value = formData.school;
                if (formData.grade) document.getElementById('grade').value = formData.grade;
                if (formData.referralSource) document.getElementById('referralSource').value = formData.referralSource;
                if (formData.healthNotes) document.getElementById('healthNotes').value = formData.healthNotes;
                if (formData.notes) document.getElementById('notes').value = formData.notes;

                Toast.info('Đã chọn phụ huynh: ' + name);
            }, 100);
        }, 100);

        sessionStorage.removeItem('tempStudentForm');
    },


    // Submit form
    handleSubmit(event, studentId) {
        event.preventDefault();

        const formData = {
            code: document.getElementById('studentCode').value,
            fullName: document.getElementById('fullName').value.trim(),
            dateOfBirth: document.getElementById('dateOfBirth').value,
            gender: document.getElementById('gender').value,
            parentId: document.getElementById('parentId').value || null,
            parentName: document.getElementById('parentName').value.trim(),
            parentPhone: document.getElementById('parentPhone').value.trim(),
            address: document.getElementById('address').value.trim(),
            school: document.getElementById('school').value.trim(),
            grade: document.getElementById('grade').value.trim(),
            referralSource: document.getElementById('referralSource').value,
            healthNotes: document.getElementById('healthNotes').value.trim(),
            notes: document.getElementById('notes').value.trim(),
            status: STATUS.STUDENT.ACTIVE,
            enrollmentDate: studentId ? undefined : getCurrentDate(), // Chỉ set khi thêm mới
        };

        // Validate
        if (!formData.fullName) {
            Toast.error('Vui lòng nhập họ tên học viên');
            return;
        }
        if (!formData.dateOfBirth) {
            Toast.error('Vui lòng nhập ngày sinh');
            return;
        }
        if (!formData.parentName) {
            Toast.error('Vui lòng nhập tên phụ huynh');
            return;
        }
        if (!formData.parentPhone) {
            Toast.error('Vui lòng nhập SĐT phụ huynh');
            return;
        }

        try {
            if (studentId) {
                // Cập nhật
                DataManager.update(STORAGE_KEYS.students, studentId, formData);
                Toast.success('Cập nhật học viên thành công!');
                AuthManager.logActivity('UPDATE', `Cập nhật học viên: ${formData.fullName}`);
            } else {
                // Thêm mới
                DataManager.create(STORAGE_KEYS.students, formData);
                Toast.success('Thêm học viên thành công!');
                AuthManager.logActivity('CREATE', `Thêm học viên mới: ${formData.fullName}`);
            }

            Modal.hide();
            this.refreshTable();

            // Cập nhật lại stats
            UIManager.loadPage('students');

        } catch (error) {
            console.error('Lỗi lưu học viên:', error);
            Toast.error('Có lỗi xảy ra, vui lòng thử lại');
        }
    },

    // Xóa học viên
    confirmDelete(studentId) {
        const student = DataManager.getById(STORAGE_KEYS.students, studentId);
        if (!student) return;

        Modal.confirm(
            `Bạn có chắc muốn xóa học viên "${student.fullName}"?\n\nHành động này không thể hoàn tác!`,
            () => {
                DataManager.delete(STORAGE_KEYS.students, studentId);
                Toast.success('Đã xóa học viên');
                AuthManager.logActivity('DELETE', `Xóa học viên: ${student.fullName}`);
                UIManager.loadPage('students');
            }
        );
    },

    // Export Excel
    exportExcel() {
        try {
            const students = this.getFilteredStudents();

            if (students.length === 0) {
                Toast.warning('Không có dữ liệu để xuất');
                return;
            }

            // Chuẩn bị data
            const data = students.map((s, index) => {
                const enrollmentInfo = this.getStudentEnrollmentInfo(s.id);
                const age = calculateAge(s.dateOfBirth);

                return {
                    'STT': index + 1,
                    'Mã HV': s.code,
                    'Họ và tên': s.fullName,
                    'Ngày sinh': formatDate(s.dateOfBirth),
                    'Tuổi': age,
                    'Giới tính': s.gender === 'female' ? 'Nữ' : 'Nam',
                    'Phụ huynh': s.parentName || '',
                    'SĐT': s.parentPhone || '',
                    'Địa chỉ': s.address || '',
                    'Trường': s.school || '',
                    'Lớp': s.grade || '',
                    'Trạng thái': s.status === 'active' ? 'Đang học' : s.status === 'trial' ? 'Học thử' : s.status,
                    'Ngày nhập học': formatDate(s.enrollmentDate),
                    'Tiến độ': `${enrollmentInfo.usedSessions}/${enrollmentInfo.totalSessions} buổi`,
                };
            });

            // Tạo workbook
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Danh sách học viên');

            // Điều chỉnh độ rộng cột
            ws['!cols'] = [
                { wch: 5 },  // STT
                { wch: 10 }, // Mã HV
                { wch: 25 }, // Họ tên
                { wch: 12 }, // Ngày sinh
                { wch: 6 },  // Tuổi
                { wch: 10 }, // Giới tính
                { wch: 20 }, // Phụ huynh
                { wch: 15 }, // SĐT
                { wch: 30 }, // Địa chỉ
                { wch: 20 }, // Trường
                { wch: 10 }, // Lớp
                { wch: 12 }, // Trạng thái
                { wch: 12 }, // Ngày nhập học
                { wch: 12 }, // Tiến độ
            ];

            // Download
            XLSX.writeFile(wb, `DanhSachHocVien_${getCurrentDate().replace(/-/g, '')}.xlsx`);

            Toast.success('Xuất Excel thành công!');
            AuthManager.logActivity('EXPORT', `Xuất Excel danh sách học viên (${students.length} học viên)`);

        } catch (error) {
            console.error('Lỗi xuất Excel:', error);
            Toast.error('Có lỗi xảy ra khi xuất Excel');
        }
    },
};

// Cập nhật UIManager để load PageClasses
UIManager.renderPage = function (pageName) {
    const contentArea = document.getElementById('contentArea');
    if (!contentArea) return;

    contentArea.innerHTML = `
        <div class="loading-screen">
            <div class="loading-spinner"></div>
            <p>Đang tải...</p>
        </div>
    `;

    setTimeout(() => {
        switch (pageName) {
            case 'dashboard':
                PageDashboard.render(contentArea);
                break;
            case 'students':
                PageStudents.render(contentArea);
                break;
            case 'parents':
                PageParents.render(contentArea);
                break;
            case 'teachers':
                PageTeachers.render(contentArea);
                break;
            case 'classes':
                PageClasses.render(contentArea);
                break;
            case 'subjects':
                PageSubjects.render(contentArea);
                break;
            case 'rooms':
                PageRooms.render(contentArea);
                break;
            case 'settings':
                PageSettings.render(contentArea);
                break;

            default:
                contentArea.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">🚧</div>
                        <h3 class="empty-state-title">Đang phát triển</h3>
                        <p class="empty-state-text">
                            Trang "${pageName}" đang được phát triển.<br>
                            Vui lòng quay lại sau!
                        </p>
                        <button class="btn btn-primary" onclick="UIManager.loadPage('dashboard')">
                            ← Về Dashboard
                        </button>
                    </div>
                `;
        }
    }, 100);
};



console.log('✅ TASK 1.2: Module Học viên đã load');

// ════════════════════════════════════════════════════════════════
// TASK 1.3: MODULE QUẢN LÝ PHỤ HUYNH
// ════════════════════════════════════════════════════════════════

/**
 * PageParents - Trang quản lý phụ huynh
 */
const PageParents = {
    // State
    currentPage: 1,
    pageSize: 10,
    searchText: '',
    filterRelationship: '',

    /**
     * Render trang Phụ huynh
     */
    render(container) {
        const stats = this.getStats();

        container.innerHTML = `
            <!-- Stats Cards -->
            <div class="page-stats">
                <div class="page-stat-card">
                    <div class="page-stat-icon blue">👨‍👩‍👧</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value">${stats.total}</div>
                        <div class="page-stat-label">Tổng phụ huynh</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon green">👶</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value green">${stats.totalChildren}</div>
                        <div class="page-stat-label">Tổng số con</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon purple">💰</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value">${this.formatShortCurrency(stats.totalPaid)}</div>
                        <div class="page-stat-label">Đã thanh toán</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon ${stats.totalDebt > 0 ? 'red' : 'green'}">⚠️</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value ${stats.totalDebt > 0 ? 'red' : 'green'}">${this.formatShortCurrency(stats.totalDebt)}</div>
                        <div class="page-stat-label">Công nợ</div>
                    </div>
                </div>
            </div>
            
            <!-- Toolbar -->
            <div class="page-toolbar">
                <div class="toolbar-search">
                    <span class="search-icon">🔍</span>
                    <input type="text" 
                           id="parentSearch" 
                           placeholder="Tìm theo tên, SĐT, email..."
                           value="${escapeHtml(this.searchText)}"
                           onkeyup="PageParents.handleSearch(event)">
                </div>
                
                <div class="toolbar-filters">
                    <div class="toolbar-filter">
                        <select id="filterRelationship" onchange="PageParents.handleFilterRelationship(this.value)">
                            <option value="">Tất cả quan hệ</option>
                            <option value="Bố" ${this.filterRelationship === 'Bố' ? 'selected' : ''}>Bố</option>
                            <option value="Mẹ" ${this.filterRelationship === 'Mẹ' ? 'selected' : ''}>Mẹ</option>
                            <option value="Ông" ${this.filterRelationship === 'Ông' ? 'selected' : ''}>Ông</option>
                            <option value="Bà" ${this.filterRelationship === 'Bà' ? 'selected' : ''}>Bà</option>
                            <option value="Khác" ${this.filterRelationship === 'Khác' ? 'selected' : ''}>Khác</option>
                        </select>
                    </div>
                </div>
                
                <div class="toolbar-actions">
                    <button class="btn-export" onclick="PageParents.exportExcel()">
                        <span>📊</span> Export Excel
                    </button>
                    <button class="btn-add" onclick="PageParents.showAddModal()">
                        <span>➕</span> Thêm phụ huynh
                    </button>
                </div>
            </div>
            
            <!-- Table -->
            <div class="student-table">
                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 80px;">MÃ</th>
                                <th>PHỤ HUYNH</th>
                                <th>LIÊN HỆ</th>
                                <th>ĐỊA CHỈ</th>
                                <th style="width: 100px;">SỐ CON</th>
                                <th style="width: 150px;">THAO TÁC</th>
                            </tr>
                        </thead>
                        <tbody id="parentTableBody">
                            ${this.renderTableBody()}
                        </tbody>
                    </table>
                </div>
                
                <!-- Footer -->
                <div class="table-footer">
                    <div class="table-info" id="parentTableInfo">
                        ${this.renderTableInfo()}
                    </div>
                    <div class="table-pagination" id="parentTablePagination">
                        ${this.renderPagination()}
                    </div>
                    <div>
                        <select class="page-size-select" onchange="PageParents.handlePageSize(this.value)">
                            <option value="10" ${this.pageSize === 10 ? 'selected' : ''}>10 / trang</option>
                            <option value="25" ${this.pageSize === 25 ? 'selected' : ''}>25 / trang</option>
                            <option value="50" ${this.pageSize === 50 ? 'selected' : ''}>50 / trang</option>
                        </select>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Lấy thống kê
     */
    getStats() {
        const parents = DataManager.getAll(STORAGE_KEYS.parents);
        const students = DataManager.getAll(STORAGE_KEYS.students);
        const tuitions = DataManager.getAll(STORAGE_KEYS.tuitions);

        // Đếm tổng số con
        let totalChildren = 0;
        parents.forEach(p => {
            const childCount = students.filter(s => s.parentId === p.id).length;
            totalChildren += childCount;
        });

        // Tính tổng đã thanh toán và công nợ
        const totalPaid = tuitions.reduce((sum, t) => sum + (t.paidAmount || 0), 0);
        const totalDebt = tuitions.reduce((sum, t) => sum + (t.debtAmount || 0), 0);

        return {
            total: parents.length,
            totalChildren,
            totalPaid,
            totalDebt,
        };
    },

    /**
     * Format tiền ngắn gọn
     */
    formatShortCurrency(amount) {
        if (amount >= 1000000000) {
            return (amount / 1000000000).toFixed(1) + 'B';
        } else if (amount >= 1000000) {
            return (amount / 1000000).toFixed(1) + 'M';
        } else if (amount >= 1000) {
            return (amount / 1000).toFixed(0) + 'K';
        }
        return amount.toString() + 'đ';
    },

    /**
     * Lấy danh sách đã lọc
     */
    getFilteredParents() {
        let parents = DataManager.getAll(STORAGE_KEYS.parents);

        // Tìm kiếm
        if (this.searchText) {
            const search = this.searchText.toLowerCase();
            parents = parents.filter(p =>
                p.fullName.toLowerCase().includes(search) ||
                (p.phone && p.phone.includes(search)) ||
                (p.email && p.email.toLowerCase().includes(search)) ||
                (p.code && p.code.toLowerCase().includes(search))
            );
        }

        // Lọc theo quan hệ
        if (this.filterRelationship) {
            parents = parents.filter(p => p.relationship === this.filterRelationship);
        }

        return parents;
    },

    /**
     * Render body bảng
     */
    renderTableBody() {
        const parents = this.getFilteredParents();
        const start = (this.currentPage - 1) * this.pageSize;
        const end = start + this.pageSize;
        const pageParents = parents.slice(start, end);

        if (pageParents.length === 0) {
            return `
                <tr>
                    <td colspan="6" style="text-align: center; padding: 40px;">
                        <div class="empty-state">
                            <div class="empty-state-icon">📭</div>
                            <h3 class="empty-state-title">Không có dữ liệu</h3>
                            <p class="empty-state-text">Chưa có phụ huynh nào hoặc không tìm thấy kết quả</p>
                        </div>
                    </td>
                </tr>
            `;
        }

        return pageParents.map(parent => this.renderParentRow(parent)).join('');
    },

    /**
     * Render 1 dòng phụ huynh
     */
    renderParentRow(parent) {
        const students = DataManager.getAll(STORAGE_KEYS.students);
        const children = students.filter(s => s.parentId === parent.id);
        const childCount = children.length;

        // Xác định giới tính dựa trên quan hệ
        const isFemale = ['Mẹ', 'Bà'].includes(parent.relationship);
        const avatarClass = isFemale ? 'female' : 'male';
        const initial = parent.fullName.charAt(0).toUpperCase();

        // Icon quan hệ
        const relationshipIcons = {
            'Bố': '👨',
            'Mẹ': '👩',
            'Ông': '👴',
            'Bà': '👵',
            'Anh/Chị': '🧑',
            'Khác': '👤',
        };
        const relationIcon = relationshipIcons[parent.relationship] || '👤';

        return `
            <tr>
                <td>
                    <span style="color: var(--primary-color); font-weight: 600;">${escapeHtml(parent.code || '')}</span>
                </td>
                <td>
                    <div class="parent-info">
                        <div class="parent-avatar ${avatarClass}">${initial}</div>
                        <div class="parent-details">
                            <div class="parent-name">${escapeHtml(parent.fullName)}</div>
                            <div class="parent-relationship">
                                <span>${relationIcon}</span>
                                <span>${escapeHtml(parent.relationship || 'Chưa xác định')}</span>
                            </div>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="contact-methods">
                        <div class="contact-method primary">
                            <span class="icon">📞</span>
                            <span>${escapeHtml(parent.phone || 'Chưa có')}</span>
                        </div>
                        ${parent.email ? `
                            <div class="contact-method secondary">
                                <span class="icon">📧</span>
                                <span>${escapeHtml(parent.email)}</span>
                            </div>
                        ` : ''}
                        ${parent.phoneBackup ? `
                            <div class="contact-method secondary">
                                <span class="icon">📱</span>
                                <span>${escapeHtml(parent.phoneBackup)}</span>
                            </div>
                        ` : ''}
                    </div>
                </td>
                <td>
                    <span style="font-size: 13px; color: var(--text-secondary);">
                        ${escapeHtml(parent.address || 'Chưa có địa chỉ')}
                    </span>
                </td>
                <td>
                    <span class="children-count ${childCount === 0 ? 'none' : ''}">
                        👶 ${childCount} con
                    </span>
                </td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn view" title="Xem chi tiết" onclick="PageParents.showDetail('${parent.id}')">👁️</button>
                        <button class="action-btn edit" title="Sửa" onclick="PageParents.showEditModal('${parent.id}')">✏️</button>
                        <button class="action-btn delete" title="Xóa" onclick="PageParents.confirmDelete('${parent.id}')">🗑️</button>
                    </div>
                </td>
            </tr>
        `;
    },

    /**
     * Render thông tin bảng
     */
    renderTableInfo() {
        const parents = this.getFilteredParents();
        const total = parents.length;
        const start = Math.min((this.currentPage - 1) * this.pageSize + 1, total);
        const end = Math.min(this.currentPage * this.pageSize, total);

        return `Hiển thị ${start}-${end} / ${total} phụ huynh`;
    },

    /**
     * Render phân trang
     */
    renderPagination() {
        const parents = this.getFilteredParents();
        const totalPages = Math.ceil(parents.length / this.pageSize);

        if (totalPages <= 1) return '';

        let html = '';

        html += `<button class="page-btn" onclick="PageParents.goToPage(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''}>◀</button>`;

        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 1 && i <= this.currentPage + 1)) {
                html += `<button class="page-btn ${i === this.currentPage ? 'active' : ''}" onclick="PageParents.goToPage(${i})">${i}</button>`;
            } else if (i === this.currentPage - 2 || i === this.currentPage + 2) {
                html += `<span style="padding: 0 8px;">...</span>`;
            }
        }

        html += `<button class="page-btn" onclick="PageParents.goToPage(${this.currentPage + 1})" ${this.currentPage === totalPages ? 'disabled' : ''}>▶</button>`;

        return html;
    },

    /**
     * Refresh bảng
     */
    refreshTable() {
        const tbody = document.getElementById('parentTableBody');
        const info = document.getElementById('parentTableInfo');
        const pagination = document.getElementById('parentTablePagination');

        if (tbody) tbody.innerHTML = this.renderTableBody();
        if (info) info.innerHTML = this.renderTableInfo();
        if (pagination) pagination.innerHTML = this.renderPagination();
    },

    // ─── Event Handlers ───

    handleSearch: debounce(function (event) {
        PageParents.searchText = event.target.value;
        PageParents.currentPage = 1;
        PageParents.refreshTable();
    }, 300),

    handleFilterRelationship(value) {
        this.filterRelationship = value;
        this.currentPage = 1;
        this.refreshTable();
    },

    handlePageSize(value) {
        this.pageSize = parseInt(value);
        this.currentPage = 1;
        this.refreshTable();
    },

    goToPage(page) {
        const parents = this.getFilteredParents();
        const totalPages = Math.ceil(parents.length / this.pageSize);

        if (page >= 1 && page <= totalPages) {
            this.currentPage = page;
            this.refreshTable();
        }
    },

    // ─── Modal Xem Chi tiết ───

    showDetail(parentId) {
        const parent = DataManager.getById(STORAGE_KEYS.parents, parentId);
        if (!parent) {
            Toast.error('Không tìm thấy phụ huynh');
            return;
        }

        const students = DataManager.getAll(STORAGE_KEYS.students);
        const children = students.filter(s => s.parentId === parentId);
        const tuitions = DataManager.getAll(STORAGE_KEYS.tuitions);

        // Tính tài chính
        const parentTuitions = tuitions.filter(t => t.parentId === parentId);
        const totalPaid = parentTuitions.reduce((sum, t) => sum + (t.paidAmount || 0), 0);
        const totalDebt = parentTuitions.reduce((sum, t) => sum + (t.debtAmount || 0), 0);

        // Avatar
        const isFemale = ['Mẹ', 'Bà'].includes(parent.relationship);
        const avatarClass = isFemale ? 'female' : 'male';
        const initial = parent.fullName.charAt(0).toUpperCase();

        // Render danh sách con
        const childrenHtml = children.length > 0 ? children.map(child => {
            const age = calculateAge(child.dateOfBirth);
            const childAvatarClass = child.gender === 'female' ? 'female' : 'male';
            const childInitial = child.fullName.charAt(0).toUpperCase();

            // Đếm số lớp đang học
            const enrollments = DataManager.getAll(STORAGE_KEYS.enrollments)
                .filter(e => e.studentId === child.id && e.status === STATUS.STUDENT.ACTIVE);

            return `
                <div class="child-item" onclick="Modal.hide(); PageStudents.showDetail('${child.id}')" style="cursor: pointer;">
                    <div class="child-avatar ${childAvatarClass}">${childInitial}</div>
                    <div class="child-info">
                        <div class="child-name">${escapeHtml(child.fullName)}</div>
                        <div class="child-meta">${age} tuổi • ${child.gender === 'female' ? 'Nữ' : 'Nam'}</div>
                    </div>
                    <div class="child-status">
                        <span class="status-badge ${child.status === 'active' ? 'active' : child.status === 'trial' ? 'trial' : ''}">${child.status === 'active' ? 'Đang học' : child.status === 'trial' ? 'Học thử' : child.status}</span>
                        <div class="child-classes">${enrollments.length} lớp</div>
                    </div>
                </div>
            `;
        }).join('') : `
            <div class="empty-children">
                <div class="icon">👶</div>
                <p>Chưa có học viên nào được liên kết</p>
                <button class="btn btn-primary btn-sm" onclick="Modal.hide(); PageStudents.showAddModal()">
                    ➕ Thêm học viên
                </button>
            </div>
        `;

        Modal.show({
            title: '',
            size: 'lg',
            content: `
                <div class="modal-detail-header">
                    <div class="modal-avatar ${avatarClass}">${initial}</div>
                    <div class="modal-info">
                        <h2>${escapeHtml(parent.fullName)}</h2>
                        <div class="modal-meta">
                            <span>🆔 ${escapeHtml(parent.code || '')}</span>
                            <span>${parent.relationship === 'Mẹ' || parent.relationship === 'Bà' ? '👩' : '👨'} ${escapeHtml(parent.relationship || '')}</span>
                            ${parent.occupation ? `<span>💼 ${escapeHtml(parent.occupation)}</span>` : ''}
                        </div>
                    </div>
                </div>
                
                <div class="modal-section">
                    <div class="modal-section-title">📞 Thông tin liên hệ</div>
                    <div class="modal-grid">
                        <div class="modal-field">
                            <div class="modal-field-label">Số điện thoại chính</div>
                            <div class="modal-field-value">${escapeHtml(parent.phone || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">Số điện thoại phụ</div>
                            <div class="modal-field-value">${escapeHtml(parent.phoneBackup || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">Email</div>
                            <div class="modal-field-value">${escapeHtml(parent.email || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">Nghề nghiệp</div>
                            <div class="modal-field-value">${escapeHtml(parent.occupation || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field" style="grid-column: span 2;">
                            <div class="modal-field-label">Địa chỉ</div>
                            <div class="modal-field-value">${escapeHtml(parent.address || 'Chưa có')}</div>
                        </div>
                    </div>
                </div>
                
                <div class="modal-section">
                    <div class="modal-section-title">👶 Danh sách con (${children.length})</div>
                    <div class="children-list">
                        ${childrenHtml}
                    </div>
                </div>
                
                <div class="modal-section">
                    <div class="modal-section-title">💰 Thông tin tài chính</div>
                    <div class="modal-grid">
                        <div class="modal-field">
                            <div class="modal-field-label">Tổng đã thanh toán</div>
                            <div class="modal-field-value highlight">${formatCurrency(totalPaid)}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">Tổng còn nợ</div>
                            <div class="modal-field-value ${totalDebt > 0 ? 'danger' : ''}">${formatCurrency(totalDebt)}</div>
                        </div>
                    </div>
                </div>
                
                ${parent.notes ? `
                    <div class="modal-section">
                        <div class="modal-section-title">📝 Ghi chú</div>
                        <p>${escapeHtml(parent.notes)}</p>
                    </div>
                ` : ''}
                
                <!-- Quick Actions -->
                <div class="quick-actions">
                    <button class="quick-action-btn" onclick="window.location.href='tel:${parent.phone}'">
                        <span class="icon">📞</span>
                        <span class="text">Gọi điện</span>
                    </button>
                    <button class="quick-action-btn" onclick="Modal.hide(); PageStudents.showAddModal()">
                        <span class="icon">➕</span>
                        <span class="text">Thêm con</span>
                    </button>
                    <button class="quick-action-btn" onclick="Modal.hide(); UIManager.loadPage('contact-book')">
                        <span class="icon">💬</span>
                        <span class="text">Nhắn tin</span>
                    </button>
                    <button class="quick-action-btn" onclick="Modal.hide(); UIManager.loadPage('tuition')">
                        <span class="icon">💰</span>
                        <span class="text">Học phí</span>
                    </button>
                </div>
            `,
            buttons: [
                { text: 'Đóng', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '✏️ Chỉnh sửa', class: 'btn-primary', onclick: `Modal.hide(); PageParents.showEditModal('${parentId}')` },
            ],
        });

        AuthManager.logActivity('VIEW', `Xem chi tiết phụ huynh: ${parent.fullName}`);
    },

    // ─── Modal Thêm/Sửa ───

    showAddModal() {
        this.showParentForm(null);
    },

    showEditModal(parentId) {
        const parent = DataManager.getById(STORAGE_KEYS.parents, parentId);
        if (!parent) {
            Toast.error('Không tìm thấy phụ huynh');
            return;
        }
        this.showParentForm(parent);
    },

    showParentForm(parent = null) {
        const isEdit = parent !== null;
        const title = isEdit ? '✏️ Chỉnh sửa phụ huynh' : '➕ Thêm phụ huynh mới';

        const newCode = isEdit ? parent.code : DataManager.getNextId(STORAGE_KEYS.parents, 'PH');

        // Lấy danh sách học viên chưa có phụ huynh hoặc là con của PH này
        const students = DataManager.getAll(STORAGE_KEYS.students);
        const availableStudents = students.filter(s =>
            !s.parentId || s.parentId === (parent?.id || '')
        );

        // Học viên hiện tại của phụ huynh
        const currentChildIds = isEdit
            ? students.filter(s => s.parentId === parent.id).map(s => s.id)
            : [];

        Modal.show({
            title: title,
            size: 'lg',
            content: `
                <form id="parentForm" onsubmit="PageParents.handleSubmit(event, ${isEdit ? `'${parent.id}'` : 'null'})">
                    <!-- Thông tin cơ bản -->
                    <div class="form-section">
                        <div class="form-section-title">👤 Thông tin cơ bản</div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Mã phụ huynh</label>
                                <input type="text" id="parentCode" class="form-control" 
                                       value="${newCode}" readonly 
                                       style="background: #f8fafc;">
                            </div>
                            <div class="form-group">
                                <label class="form-label required">Họ và tên</label>
                                <input type="text" id="parentFullName" class="form-control" 
                                       placeholder="Nhập họ và tên"
                                       value="${isEdit ? escapeHtml(parent.fullName) : ''}" required>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label required">Quan hệ với học viên</label>
                                <select id="parentRelationship" class="form-control form-select" required>
                                    <option value="">-- Chọn --</option>
                                    <option value="Bố" ${isEdit && parent.relationship === 'Bố' ? 'selected' : ''}>Bố</option>
                                    <option value="Mẹ" ${isEdit && parent.relationship === 'Mẹ' ? 'selected' : ''}>Mẹ</option>
                                    <option value="Ông" ${isEdit && parent.relationship === 'Ông' ? 'selected' : ''}>Ông</option>
                                    <option value="Bà" ${isEdit && parent.relationship === 'Bà' ? 'selected' : ''}>Bà</option>
                                    <option value="Anh/Chị" ${isEdit && parent.relationship === 'Anh/Chị' ? 'selected' : ''}>Anh/Chị</option>
                                    <option value="Khác" ${isEdit && parent.relationship === 'Khác' ? 'selected' : ''}>Khác</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Nghề nghiệp</label>
                                <input type="text" id="parentOccupation" class="form-control" 
                                       placeholder="Nghề nghiệp"
                                       value="${isEdit ? escapeHtml(parent.occupation || '') : ''}">
                            </div>
                        </div>
                    </div>
                    
                    <!-- Thông tin liên hệ -->
                    <div class="form-section">
                        <div class="form-section-title">📞 Thông tin liên hệ</div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label required">Số điện thoại chính</label>
                                <input type="tel" id="parentPhone" class="form-control" 
                                       placeholder="0912345678"
                                       value="${isEdit ? escapeHtml(parent.phone || '') : ''}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Số điện thoại phụ</label>
                                <input type="tel" id="parentPhoneBackup" class="form-control" 
                                       placeholder="Số dự phòng"
                                       value="${isEdit ? escapeHtml(parent.phoneBackup || '') : ''}">
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Email</label>
                            <input type="email" id="parentEmail" class="form-control" 
                                   placeholder="email@example.com"
                                   value="${isEdit ? escapeHtml(parent.email || '') : ''}">
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Địa chỉ</label>
                            <input type="text" id="parentAddress" class="form-control" 
                                   placeholder="Nhập địa chỉ"
                                   value="${isEdit ? escapeHtml(parent.address || '') : ''}">
                        </div>
                    </div>
                    
                    <!-- Liên kết học viên -->
                    <div class="form-section">
                        <div class="form-section-title">👶 Liên kết học viên (con)</div>
                        
                        ${availableStudents.length > 0 ? `
                            <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 12px;">
                                Chọn các học viên là con của phụ huynh này:
                            </p>
                            <div class="children-select" id="childrenSelect">
                                ${availableStudents.map(s => {
                const age = calculateAge(s.dateOfBirth);
                const isChecked = currentChildIds.includes(s.id);
                return `
                                        <label class="children-select-item ${isChecked ? 'selected' : ''}">
                                            <input type="checkbox" name="children" value="${s.id}" ${isChecked ? 'checked' : ''}
                                                   onchange="this.parentElement.classList.toggle('selected', this.checked)">
                                            <div class="children-select-info">
                                                <div class="children-select-name">${escapeHtml(s.fullName)}</div>
                                                <div class="children-select-meta">${s.code} • ${age} tuổi • ${s.gender === 'female' ? 'Nữ' : 'Nam'}</div>
                                            </div>
                                        </label>
                                    `;
            }).join('')}
                            </div>
                        ` : `
                            <div class="empty-children">
                                <div class="icon">👶</div>
                                <p>Chưa có học viên nào có thể liên kết</p>
                                <button type="button" class="btn btn-outline btn-sm" onclick="Modal.hide(); PageStudents.showAddModal()">
                                    ➕ Thêm học viên trước
                                </button>
                            </div>
                        `}
                    </div>
                    
                    <!-- Ghi chú -->
                    <div class="form-section">
                        <div class="form-section-title">📝 Ghi chú</div>
                        <div class="form-group">
                            <textarea id="parentNotes" class="form-control" rows="3" 
                                      placeholder="Ghi chú thêm về phụ huynh...">${isEdit ? escapeHtml(parent.notes || '') : ''}</textarea>
                        </div>
                    </div>
                </form>
            `,
            buttons: [
                { text: '❌ Hủy', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '💾 Lưu phụ huynh', class: 'btn-primary', onclick: `document.getElementById('parentForm').dispatchEvent(new Event('submit', {cancelable: true}))` },
            ],
        });
    },

    // Submit form
    handleSubmit(event, parentId) {
        event.preventDefault();

        const formData = {
            code: document.getElementById('parentCode').value,
            fullName: document.getElementById('parentFullName').value.trim(),
            relationship: document.getElementById('parentRelationship').value,
            occupation: document.getElementById('parentOccupation').value.trim(),
            phone: document.getElementById('parentPhone').value.trim(),
            phoneBackup: document.getElementById('parentPhoneBackup').value.trim(),
            email: document.getElementById('parentEmail').value.trim(),
            address: document.getElementById('parentAddress').value.trim(),
            notes: document.getElementById('parentNotes').value.trim(),
        };

        // Lấy danh sách con được chọn
        const selectedChildren = [];
        document.querySelectorAll('input[name="children"]:checked').forEach(cb => {
            selectedChildren.push(cb.value);
        });

        // Validate
        if (!formData.fullName) {
            Toast.error('Vui lòng nhập họ tên');
            return;
        }
        if (!formData.relationship) {
            Toast.error('Vui lòng chọn quan hệ');
            return;
        }
        if (!formData.phone) {
            Toast.error('Vui lòng nhập số điện thoại');
            return;
        }

        try {
            let savedParent;

            if (parentId) {
                // Cập nhật
                savedParent = DataManager.update(STORAGE_KEYS.parents, parentId, formData);
                Toast.success('Cập nhật phụ huynh thành công!');
                AuthManager.logActivity('UPDATE', `Cập nhật phụ huynh: ${formData.fullName}`);
            } else {
                // Thêm mới
                savedParent = DataManager.create(STORAGE_KEYS.parents, formData);
                parentId = savedParent.id;
                Toast.success('Thêm phụ huynh thành công!');
                AuthManager.logActivity('CREATE', `Thêm phụ huynh mới: ${formData.fullName}`);
            }

            // Cập nhật liên kết học viên
            const students = DataManager.getAll(STORAGE_KEYS.students);
            students.forEach(student => {
                if (selectedChildren.includes(student.id)) {
                    // Liên kết với phụ huynh này
                    if (student.parentId !== parentId) {
                        DataManager.update(STORAGE_KEYS.students, student.id, {
                            parentId: parentId,
                            parentName: formData.fullName,
                            parentPhone: formData.phone,
                        });
                    }
                } else if (student.parentId === parentId) {
                    // Bỏ liên kết
                    DataManager.update(STORAGE_KEYS.students, student.id, {
                        parentId: null,
                        parentName: '',
                        parentPhone: '',
                    });
                }
            });

            Modal.hide();
            UIManager.loadPage('parents');

        } catch (error) {
            console.error('Lỗi lưu phụ huynh:', error);
            Toast.error('Có lỗi xảy ra, vui lòng thử lại');
        }
    },

    // Xóa phụ huynh
    confirmDelete(parentId) {
        const parent = DataManager.getById(STORAGE_KEYS.parents, parentId);
        if (!parent) return;

        // Kiểm tra có con không
        const students = DataManager.getAll(STORAGE_KEYS.students);
        const children = students.filter(s => s.parentId === parentId);

        let message = `Bạn có chắc muốn xóa phụ huynh "${parent.fullName}"?`;
        if (children.length > 0) {
            message += `\n\n⚠️ Phụ huynh này có ${children.length} học viên liên kết. Các học viên sẽ bị mất thông tin phụ huynh.`;
        }
        message += '\n\nHành động này không thể hoàn tác!';

        Modal.confirm(message, () => {
            // Xóa liên kết với học viên
            children.forEach(child => {
                DataManager.update(STORAGE_KEYS.students, child.id, {
                    parentId: null,
                    parentName: '',
                    parentPhone: '',
                });
            });

            // Xóa phụ huynh
            DataManager.delete(STORAGE_KEYS.parents, parentId);
            Toast.success('Đã xóa phụ huynh');
            AuthManager.logActivity('DELETE', `Xóa phụ huynh: ${parent.fullName}`);
            UIManager.loadPage('parents');
        });
    },

    // Export Excel
    exportExcel() {
        try {
            const parents = this.getFilteredParents();
            const students = DataManager.getAll(STORAGE_KEYS.students);

            if (parents.length === 0) {
                Toast.warning('Không có dữ liệu để xuất');
                return;
            }

            const data = parents.map((p, index) => {
                const children = students.filter(s => s.parentId === p.id);
                const childNames = children.map(c => c.fullName).join(', ');

                return {
                    'STT': index + 1,
                    'Mã PH': p.code || '',
                    'Họ và tên': p.fullName,
                    'Quan hệ': p.relationship || '',
                    'SĐT chính': p.phone || '',
                    'SĐT phụ': p.phoneBackup || '',
                    'Email': p.email || '',
                    'Địa chỉ': p.address || '',
                    'Nghề nghiệp': p.occupation || '',
                    'Số con': children.length,
                    'Danh sách con': childNames,
                    'Ghi chú': p.notes || '',
                };
            });

            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Danh sách phụ huynh');

            ws['!cols'] = [
                { wch: 5 },  // STT
                { wch: 10 }, // Mã
                { wch: 25 }, // Họ tên
                { wch: 10 }, // Quan hệ
                { wch: 15 }, // SĐT chính
                { wch: 15 }, // SĐT phụ
                { wch: 25 }, // Email
                { wch: 35 }, // Địa chỉ
                { wch: 15 }, // Nghề nghiệp
                { wch: 8 },  // Số con
                { wch: 30 }, // DS con
                { wch: 20 }, // Ghi chú
            ];

            XLSX.writeFile(wb, `DanhSachPhuHuynh_${getCurrentDate().replace(/-/g, '')}.xlsx`);

            Toast.success('Xuất Excel thành công!');
            AuthManager.logActivity('EXPORT', `Xuất Excel danh sách phụ huynh (${parents.length} phụ huynh)`);

        } catch (error) {
            console.error('Lỗi xuất Excel:', error);
            Toast.error('Có lỗi xảy ra khi xuất Excel');
        }
    },
};

console.log('✅ TASK 1.3: Module Phụ huynh đã load');

// ════════════════════════════════════════════════════════════════
// TASK 1.4: MODULE QUẢN LÝ GIÁO VIÊN
// ════════════════════════════════════════════════════════════════

/**
 * PageTeachers - Trang quản lý giáo viên
 */
const PageTeachers = {
    // State
    currentPage: 1,
    pageSize: 10,
    searchText: '',
    filterStatus: '',
    filterSubject: '',

    /**
     * Render trang Giáo viên
     */
    render(container) {
        const stats = this.getStats();

        container.innerHTML = `
            <!-- Stats Cards -->
            <div class="page-stats">
                <div class="page-stat-card">
                    <div class="page-stat-icon blue">👨‍🏫</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value">${stats.total}</div>
                        <div class="page-stat-label">Tổng giáo viên</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon green">✅</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value green">${stats.active}</div>
                        <div class="page-stat-label">Đang làm việc</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon orange">🏖️</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value orange">${stats.onLeave}</div>
                        <div class="page-stat-label">Đang nghỉ phép</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon purple">💰</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value">${this.formatShortCurrency(stats.totalSalary)}</div>
                        <div class="page-stat-label">Tổng lương/tháng</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon blue">📚</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value">${stats.totalClasses}</div>
                        <div class="page-stat-label">Tổng lớp đang dạy</div>
                    </div>
                </div>
            </div>
            
            <!-- Toolbar -->
            <div class="page-toolbar">
                <div class="toolbar-search">
                    <span class="search-icon">🔍</span>
                    <input type="text" 
                           id="teacherSearch" 
                           placeholder="Tìm theo tên, SĐT, email..."
                           value="${escapeHtml(this.searchText)}"
                           onkeyup="PageTeachers.handleSearch(event)">
                </div>
                
                <div class="toolbar-filters">
                    <div class="toolbar-filter">
                        <select id="filterStatus" onchange="PageTeachers.handleFilterStatus(this.value)">
                            <option value="">Tất cả trạng thái</option>
                            <option value="active" ${this.filterStatus === 'active' ? 'selected' : ''}>Đang làm việc</option>
                            <option value="on_leave" ${this.filterStatus === 'on_leave' ? 'selected' : ''}>Đang nghỉ phép</option>
                            <option value="inactive" ${this.filterStatus === 'inactive' ? 'selected' : ''}>Tạm nghỉ</option>
                            <option value="resigned" ${this.filterStatus === 'resigned' ? 'selected' : ''}>Đã nghỉ việc</option>
                        </select>
                    </div>
                    <div class="toolbar-filter">
                        <select id="filterSubject" onchange="PageTeachers.handleFilterSubject(this.value)">
                            <option value="">Tất cả môn dạy</option>
                            ${this.renderSubjectOptions()}
                        </select>
                    </div>
                </div>
                
                <div class="toolbar-actions">
                    <button class="btn-export" onclick="PageTeachers.exportExcel()">
                        <span>📊</span> Export Excel
                    </button>
                    <button class="btn-add" onclick="PageTeachers.showAddModal()">
                        <span>➕</span> Thêm giáo viên
                    </button>
                </div>
            </div>
            
            <!-- Table -->
            <div class="student-table">
                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 80px;">MÃ</th>
                                <th>GIÁO VIÊN</th>
                                <th>LIÊN HỆ</th>
                                <th>MÔN DẠY</th>
                                <th style="width: 100px;">HỢP ĐỒNG</th>
                                <th style="width: 100px;">TRẠNG THÁI</th>
                                <th style="width: 150px;">THAO TÁC</th>
                            </tr>
                        </thead>
                        <tbody id="teacherTableBody">
                            ${this.renderTableBody()}
                        </tbody>
                    </table>
                </div>
                
                <!-- Footer -->
                <div class="table-footer">
                    <div class="table-info" id="teacherTableInfo">
                        ${this.renderTableInfo()}
                    </div>
                    <div class="table-pagination" id="teacherTablePagination">
                        ${this.renderPagination()}
                    </div>
                    <div>
                        <select class="page-size-select" onchange="PageTeachers.handlePageSize(this.value)">
                            <option value="10" ${this.pageSize === 10 ? 'selected' : ''}>10 / trang</option>
                            <option value="25" ${this.pageSize === 25 ? 'selected' : ''}>25 / trang</option>
                            <option value="50" ${this.pageSize === 50 ? 'selected' : ''}>50 / trang</option>
                        </select>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Lấy thống kê
     */
    getStats() {
        const teachers = DataManager.getAll(STORAGE_KEYS.teachers);
        const classes = DataManager.getAll(STORAGE_KEYS.classes);

        // Đếm số lớp đang dạy
        let totalClasses = 0;
        teachers.forEach(t => {
            const teacherClasses = classes.filter(c => c.teacherId === t.id && c.status === 'active');
            totalClasses += teacherClasses.length;
        });

        // Tổng lương
        const totalSalary = teachers
            .filter(t => t.status === 'active')
            .reduce((sum, t) => sum + (t.salary || 0), 0);

        return {
            total: teachers.length,
            active: teachers.filter(t => t.status === 'active').length,
            onLeave: teachers.filter(t => t.status === 'on_leave').length,
            inactive: teachers.filter(t => t.status === 'inactive').length,
            totalSalary,
            totalClasses,
        };
    },

    /**
     * Format tiền ngắn gọn
     */
    formatShortCurrency(amount) {
        if (amount >= 1000000000) {
            return (amount / 1000000000).toFixed(1) + 'B';
        } else if (amount >= 1000000) {
            return (amount / 1000000).toFixed(1) + 'M';
        } else if (amount >= 1000) {
            return (amount / 1000).toFixed(0) + 'K';
        }
        return amount.toString() + 'đ';
    },

    /**
     * Render options môn học
     */
    renderSubjectOptions() {
        const subjects = DataManager.getAll(STORAGE_KEYS.subjects);
        return subjects.map(s => `
            <option value="${s.id}" ${this.filterSubject === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>
        `).join('');
    },

    /**
     * Lấy danh sách đã lọc
     */
    getFilteredTeachers() {
        let teachers = DataManager.getAll(STORAGE_KEYS.teachers);

        // Tìm kiếm
        if (this.searchText) {
            const search = this.searchText.toLowerCase();
            teachers = teachers.filter(t =>
                t.fullName.toLowerCase().includes(search) ||
                (t.phone && t.phone.includes(search)) ||
                (t.email && t.email.toLowerCase().includes(search)) ||
                (t.code && t.code.toLowerCase().includes(search))
            );
        }

        // Lọc theo trạng thái
        if (this.filterStatus) {
            teachers = teachers.filter(t => t.status === this.filterStatus);
        }

        // Lọc theo môn dạy
        if (this.filterSubject) {
            teachers = teachers.filter(t =>
                t.subjectIds && t.subjectIds.includes(this.filterSubject)
            );
        }

        return teachers;
    },

    /**
     * Render body bảng
     */
    renderTableBody() {
        const teachers = this.getFilteredTeachers();
        const start = (this.currentPage - 1) * this.pageSize;
        const end = start + this.pageSize;
        const pageTeachers = teachers.slice(start, end);

        if (pageTeachers.length === 0) {
            return `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 40px;">
                        <div class="empty-state">
                            <div class="empty-state-icon">📭</div>
                            <h3 class="empty-state-title">Không có dữ liệu</h3>
                            <p class="empty-state-text">Chưa có giáo viên nào hoặc không tìm thấy kết quả</p>
                        </div>
                    </td>
                </tr>
            `;
        }

        return pageTeachers.map(teacher => this.renderTeacherRow(teacher)).join('');
    },

    /**
     * Render 1 dòng giáo viên
     */
    renderTeacherRow(teacher) {
        const subjects = DataManager.getAll(STORAGE_KEYS.subjects);

        // Avatar
        const avatarClass = teacher.gender === 'female' ? 'female' : 'male';
        const initial = teacher.fullName.charAt(0).toUpperCase();

        // Lấy tên các môn dạy
        const subjectNames = (teacher.subjectIds || [])
            .map(id => {
                const subject = subjects.find(s => s.id === id);
                return subject ? subject.name : '';
            })
            .filter(name => name)
            .join(', ');

        // Loại hợp đồng
        const contractLabels = {
            'full-time': 'Cơ hữu',
            'part-time': 'Thỉnh giảng',
            'contract': 'Hợp đồng',
        };
        const contractLabel = contractLabels[teacher.contractType] || teacher.contractType;

        // Trạng thái
        const statusConfig = {
            'active': { class: 'active', text: 'Đang làm việc' },
            'on_leave': { class: 'trial', text: 'Đang nghỉ phép' },
            'inactive': { class: 'suspended', text: 'Tạm nghỉ' },
            'resigned': { class: 'suspended', text: 'Đã nghỉ việc' },
        };
        const status = statusConfig[teacher.status] || { class: '', text: teacher.status };

        return `
            <tr>
                <td>
                    <span style="color: var(--primary-color); font-weight: 600;">${escapeHtml(teacher.code)}</span>
                </td>
                <td>
                    <div class="teacher-info-cell">
                        <div class="teacher-avatar-lg ${avatarClass}">${initial}</div>
                        <div class="teacher-details">
                            <div class="teacher-name-main">${escapeHtml(teacher.fullName)}</div>
                            <div class="teacher-exp">${escapeHtml(teacher.experience || 'Chưa có thông tin')}</div>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="contact-methods">
                        <div class="contact-method primary">
                            <span class="icon">📞</span>
                            <span>${escapeHtml(teacher.phone || 'Chưa có')}</span>
                        </div>
                        ${teacher.email ? `
                            <div class="contact-method secondary">
                                <span class="icon">📧</span>
                                <span>${escapeHtml(teacher.email)}</span>
                            </div>
                        ` : ''}
                    </div>
                </td>
                <td>
                    <div class="subject-tags">
                        ${(teacher.subjectIds || []).slice(0, 2).map(id => {
            const subject = subjects.find(s => s.id === id);
            if (!subject) return '';
            return `<span class="subject-tag" style="background: ${subject.color}20; color: ${subject.color};">${escapeHtml(subject.name)}</span>`;
        }).join('')}
                        ${(teacher.subjectIds || []).length > 2 ? `<span class="subject-tag more">+${teacher.subjectIds.length - 2}</span>` : ''}
                    </div>
                </td>
                <td>
                    <span class="contract-badge ${teacher.contractType}">${contractLabel}</span>
                </td>
                <td>
                    <span class="status-badge ${status.class}">${status.text}</span>
                </td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn view" title="Xem chi tiết" onclick="PageTeachers.showDetail('${teacher.id}')">👁️</button>
                        <button class="action-btn schedule" title="Lịch dạy" onclick="PageTeachers.showSchedule('${teacher.id}')">📅</button>
                        <button class="action-btn edit" title="Sửa" onclick="PageTeachers.showEditModal('${teacher.id}')">✏️</button>
                        <button class="action-btn delete" title="Xóa" onclick="PageTeachers.confirmDelete('${teacher.id}')">🗑️</button>
                    </div>
                </td>
            </tr>
        `;
    },

    /**
     * Render thông tin bảng
     */
    renderTableInfo() {
        const teachers = this.getFilteredTeachers();
        const total = teachers.length;
        const start = Math.min((this.currentPage - 1) * this.pageSize + 1, total);
        const end = Math.min(this.currentPage * this.pageSize, total);

        return `Hiển thị ${start}-${end} / ${total} giáo viên`;
    },

    /**
     * Render phân trang
     */
    renderPagination() {
        const teachers = this.getFilteredTeachers();
        const totalPages = Math.ceil(teachers.length / this.pageSize);

        if (totalPages <= 1) return '';

        let html = '';

        html += `<button class="page-btn" onclick="PageTeachers.goToPage(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''}>◀</button>`;

        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 1 && i <= this.currentPage + 1)) {
                html += `<button class="page-btn ${i === this.currentPage ? 'active' : ''}" onclick="PageTeachers.goToPage(${i})">${i}</button>`;
            } else if (i === this.currentPage - 2 || i === this.currentPage + 2) {
                html += `<span style="padding: 0 8px;">...</span>`;
            }
        }

        html += `<button class="page-btn" onclick="PageTeachers.goToPage(${this.currentPage + 1})" ${this.currentPage === totalPages ? 'disabled' : ''}>▶</button>`;

        return html;
    },

    /**
     * Refresh bảng
     */
    refreshTable() {
        const tbody = document.getElementById('teacherTableBody');
        const info = document.getElementById('teacherTableInfo');
        const pagination = document.getElementById('teacherTablePagination');

        if (tbody) tbody.innerHTML = this.renderTableBody();
        if (info) info.innerHTML = this.renderTableInfo();
        if (pagination) pagination.innerHTML = this.renderPagination();
    },

    // ─── Event Handlers ───

    handleSearch: debounce(function (event) {
        PageTeachers.searchText = event.target.value;
        PageTeachers.currentPage = 1;
        PageTeachers.refreshTable();
    }, 300),

    handleFilterStatus(value) {
        this.filterStatus = value;
        this.currentPage = 1;
        this.refreshTable();
    },

    handleFilterSubject(value) {
        this.filterSubject = value;
        this.currentPage = 1;
        this.refreshTable();
    },

    handlePageSize(value) {
        this.pageSize = parseInt(value);
        this.currentPage = 1;
        this.refreshTable();
    },

    goToPage(page) {
        const teachers = this.getFilteredTeachers();
        const totalPages = Math.ceil(teachers.length / this.pageSize);

        if (page >= 1 && page <= totalPages) {
            this.currentPage = page;
            this.refreshTable();
        }
    },

    // ─── Modal Xem Chi tiết (THEO HÌNH MẪU) ───

    showDetail(teacherId) {
        const teacher = DataManager.getById(STORAGE_KEYS.teachers, teacherId);
        if (!teacher) {
            Toast.error('Không tìm thấy giáo viên');
            return;
        }

        const subjects = DataManager.getAll(STORAGE_KEYS.subjects);
        const classes = DataManager.getAll(STORAGE_KEYS.classes);

        // Avatar
        const avatarClass = teacher.gender === 'female' ? 'female' : 'male';
        const initial = teacher.fullName.charAt(0).toUpperCase();

        // Lấy tên các môn dạy
        const subjectNames = (teacher.subjectIds || [])
            .map(id => {
                const subject = subjects.find(s => s.id === id);
                return subject ? subject.name : '';
            })
            .filter(name => name)
            .join(', ');

        // Lấy danh sách lớp đang dạy
        const teacherClasses = classes.filter(c => c.teacherId === teacherId && c.status === 'active');

        // Loại hợp đồng
        const contractLabels = {
            'full-time': 'Toàn thời gian',
            'part-time': 'Bán thời gian',
            'contract': 'Hợp đồng',
        };
        const contractLabel = contractLabels[teacher.contractType] || teacher.contractType;

        // Chức vụ
        const positionLabels = {
            'teacher': 'Giáo viên',
            'head_teacher': 'Giáo viên trưởng',
            'manager': 'Quản lý',
        };
        const positionLabel = positionLabels[teacher.position] || 'Giáo viên';

        // Trạng thái
        const statusConfig = {
            'active': { class: 'active', text: 'Đang làm việc' },
            'on_leave': { class: 'trial', text: 'Đang nghỉ phép' },
            'inactive': { class: 'suspended', text: 'Tạm nghỉ' },
            'resigned': { class: 'suspended', text: 'Đã nghỉ việc' },
        };
        const status = statusConfig[teacher.status] || { class: '', text: teacher.status };

        // Loại HĐ badge
        const contractBadge = teacher.contractType === 'full-time' ? 'Cơ hữu' :
            teacher.contractType === 'part-time' ? 'Thỉnh giảng' : 'Hợp đồng';

        // Render danh sách lớp đang dạy
        const classListHtml = teacherClasses.length > 0 ? teacherClasses.map(cls => {
            // Lấy thông tin môn học
            const subject = subjects.find(s => s.id === cls.subjectId);
            const subjectIcon = subject ? this.getSubjectIcon(subject.name) : '📚';

            // Lấy lịch học
            const scheduleText = (cls.schedule || []).map(s => {
                const dayNames = ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
                return `${dayNames[s.dayOfWeek]} ${s.startTime}`;
            }).join(', ');

            return `
                <div class="class-item">
                    <div class="class-icon" style="background: ${subject?.color || '#3b82f6'}20;">
                        ${subjectIcon}
                    </div>
                    <div class="class-details">
                        <div class="class-name">${escapeHtml(cls.name)}</div>
                        <div class="class-teacher">${cls.currentStudents || 0} học viên | ${escapeHtml(cls.roomName || '')}</div>
                    </div>
                    <div class="class-schedule">
                        <div class="class-progress-text">${scheduleText}</div>
                    </div>
                </div>
            `;
        }).join('') : '<p style="color: var(--text-muted); text-align: center; padding: 20px;">Chưa có lớp nào</p>';

        Modal.show({
            title: '',
            size: 'lg',
            content: `
                <div class="modal-detail-header">
                    <div class="modal-avatar ${avatarClass}">${initial}</div>
                    <div class="modal-info">
                        <h2>${escapeHtml(teacher.fullName)}</h2>
                        <div class="modal-meta">
                            <span>🆔 ${escapeHtml(teacher.code)}</span>
                            <span>👨‍🏫 ${positionLabel}</span>
                        </div>
                        <div style="display: flex; gap: 8px; margin-top: 8px;">
                            <span class="status-badge ${status.class}">${status.text}</span>
                            <span class="contract-badge ${teacher.contractType}">${contractBadge}</span>
                        </div>
                    </div>
                </div>
                
                <!-- Thông tin cơ bản -->
                <div class="modal-section">
                    <div class="modal-section-title">📋 Thông tin cơ bản</div>
                    <div class="modal-grid">
                        <div class="modal-field">
                            <div class="modal-field-label">CHỨC VỤ</div>
                            <div class="modal-field-value">${positionLabel}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">NGÀY GIA NHẬP</div>
                            <div class="modal-field-value">${formatDate(teacher.startDate)}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">LOẠI HỢP ĐỒNG</div>
                            <div class="modal-field-value">${contractLabel}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">TỈ LỆ CÓ MẶT</div>
                            <div class="modal-field-value highlight">${teacher.attendanceRate || 0}%</div>
                        </div>
                    </div>
                </div>
                
                <!-- Thông tin liên hệ -->
                <div class="modal-section">
                    <div class="modal-section-title">📞 Thông tin liên hệ</div>
                    <div class="modal-grid">
                        <div class="modal-field">
                            <div class="modal-field-label">SỐ ĐIỆN THOẠI</div>
                            <div class="modal-field-value">${escapeHtml(teacher.phone || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">EMAIL</div>
                            <div class="modal-field-value">${escapeHtml(teacher.email || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field" style="grid-column: span 2;">
                            <div class="modal-field-label">ĐỊA CHỈ</div>
                            <div class="modal-field-value">${escapeHtml(teacher.address || 'Chưa có')}</div>
                        </div>
                    </div>
                </div>
                
                <!-- Thông tin ngân hàng (KHUNG ĐỎ theo hình) -->
                <div class="modal-section" style="border: 2px solid #ef4444; border-radius: 8px; padding: 16px;">
                    <div class="modal-section-title">🏦 Thông tin ngân hàng</div>
                    <div class="modal-grid">
                        <div class="modal-field">
                            <div class="modal-field-label">NGÂN HÀNG</div>
                            <div class="modal-field-value">${escapeHtml(teacher.bankName || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">SỐ TÀI KHOẢN</div>
                            <div class="modal-field-value">${escapeHtml(teacher.bankAccount || 'Chưa có')}</div>
                        </div>
                    </div>
                </div>
                
                <!-- Thông tin nghỉ phép (KHUNG ĐỎ theo hình) -->
                <div class="modal-section" style="border: 2px solid #ef4444; border-radius: 8px; padding: 16px;">
                    <div class="modal-section-title">📊 Thông tin nghỉ phép</div>
                    <div class="leave-stats">
                        <div class="leave-stat">
                            <div class="leave-value">${teacher.annualLeave || 12}</div>
                            <div class="leave-label">Tổng ngày phép/năm</div>
                        </div>
                        <div class="leave-stat">
                            <div class="leave-value orange">${teacher.usedLeave || 0}</div>
                            <div class="leave-label">Đã sử dụng</div>
                        </div>
                        <div class="leave-stat">
                            <div class="leave-value green">${teacher.remainingLeave || (teacher.annualLeave - teacher.usedLeave) || 12}</div>
                            <div class="leave-label">Còn lại</div>
                        </div>
                    </div>
                </div>
                
                <!-- Lớp đang dạy (KHUNG ĐỎ theo hình) -->
                <div class="modal-section" style="border: 2px solid #ef4444; border-radius: 8px; padding: 16px;">
                    <div class="modal-section-title">📚 Lớp đang dạy (${teacherClasses.length})</div>
                    <div class="class-list">
                        ${classListHtml}
                    </div>
                </div>
                
                ${teacher.notes ? `
                    <div class="modal-section">
                        <div class="modal-section-title">📝 Ghi chú</div>
                        <p>${escapeHtml(teacher.notes)}</p>
                    </div>
                ` : ''}
            `,
            buttons: [
                { text: 'Đóng', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '✏️ Chỉnh sửa', class: 'btn-primary', onclick: `Modal.hide(); PageTeachers.showEditModal('${teacherId}')` },
            ],
        });

        AuthManager.logActivity('VIEW', `Xem chi tiết giáo viên: ${teacher.fullName}`);
    },

    /**
     * Lấy icon theo tên môn học
     */
    getSubjectIcon(subjectName) {
        const name = (subjectName || '').toLowerCase();
        if (name.includes('cờ')) return '♟️';
        if (name.includes('mỹ') || name.includes('vẽ')) return '🎨';
        if (name.includes('toán')) return '🔢';
        if (name.includes('anh') || name.includes('english')) return '🔤';
        if (name.includes('nhảy') || name.includes('dance')) return '💃';
        if (name.includes('chữ') || name.includes('viết')) return '✍️';
        return '📚';
    },

    // ─── Modal Lịch dạy ───

    showSchedule(teacherId) {
        const teacher = DataManager.getById(STORAGE_KEYS.teachers, teacherId);
        if (!teacher) {
            Toast.error('Không tìm thấy giáo viên');
            return;
        }

        const classes = DataManager.getAll(STORAGE_KEYS.classes);
        const teacherClasses = classes.filter(c => c.teacherId === teacherId && c.status === 'active');

        // Tạo lịch tuần
        const scheduleByDay = {
            2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 0: [] // 0 = CN
        };

        teacherClasses.forEach(cls => {
            (cls.schedule || []).forEach(s => {
                scheduleByDay[s.dayOfWeek].push({
                    className: cls.name,
                    startTime: s.startTime,
                    endTime: s.endTime,
                    room: cls.roomName || '',
                });
            });
        });

        // Sort theo giờ
        Object.keys(scheduleByDay).forEach(day => {
            scheduleByDay[day].sort((a, b) => a.startTime.localeCompare(b.startTime));
        });

        const dayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
        const today = new Date();
        const currentDay = today.getDay();

        // Tính tổng số buổi và giờ
        let totalSessions = 0;
        let totalHours = 0;
        Object.values(scheduleByDay).forEach(sessions => {
            totalSessions += sessions.length;
            sessions.forEach(s => {
                const start = s.startTime.split(':').map(Number);
                const end = s.endTime.split(':').map(Number);
                const hours = (end[0] * 60 + end[1] - start[0] * 60 - start[1]) / 60;
                totalHours += hours;
            });
        });

        Modal.show({
            title: `📅 Lịch dạy của ${teacher.fullName}`,
            size: 'lg',
            content: `
                <div class="schedule-week">
                    <div class="schedule-header">
                        <span>Lịch dạy hàng tuần</span>
                    </div>
                    
                    <div class="schedule-grid">
                        ${[2, 3, 4, 5, 6, 7, 0].map(day => {
                const isToday = day === currentDay;
                const sessions = scheduleByDay[day];

                return `
                                <div class="schedule-day-col ${isToday ? 'today' : ''}">
                                    <div class="schedule-day-header">
                                        <span class="day-name">${dayNames[day]}</span>
                                        ${isToday ? '<span class="today-badge">Hôm nay</span>' : ''}
                                    </div>
                                    <div class="schedule-day-content">
                                        ${sessions.length > 0 ? sessions.map(s => `
                                            <div class="schedule-session">
                                                <div class="session-time">${s.startTime} - ${s.endTime}</div>
                                                <div class="session-name">${escapeHtml(s.className)}</div>
                                                <div class="session-room">${escapeHtml(s.room)}</div>
                                            </div>
                                        `).join('') : '<div class="no-session">Không có lịch</div>'}
                                    </div>
                                </div>
                            `;
            }).join('')}
                    </div>
                    
                    <div class="schedule-summary">
                        <div class="summary-item">
                            <span class="summary-value">${totalSessions}</span>
                            <span class="summary-label">buổi/tuần</span>
                        </div>
                        <div class="summary-item">
                            <span class="summary-value">${totalHours.toFixed(1)}</span>
                            <span class="summary-label">giờ/tuần</span>
                        </div>
                        <div class="summary-item">
                            <span class="summary-value">${teacherClasses.length}</span>
                            <span class="summary-label">lớp đang dạy</span>
                        </div>
                    </div>
                </div>
            `,
            buttons: [
                { text: 'Đóng', class: 'btn-secondary', onclick: 'Modal.hide()' },
            ],
        });
    },

    // ─── Modal Thêm/Sửa ───

    showAddModal() {
        this.showTeacherForm(null);
    },

    showEditModal(teacherId) {
        const teacher = DataManager.getById(STORAGE_KEYS.teachers, teacherId);
        if (!teacher) {
            Toast.error('Không tìm thấy giáo viên');
            return;
        }
        this.showTeacherForm(teacher);
    },

    showTeacherForm(teacher = null) {
        const isEdit = teacher !== null;
        const title = isEdit ? '✏️ Chỉnh sửa giáo viên' : '➕ Thêm giáo viên mới';

        const newCode = isEdit ? teacher.code : DataManager.getNextId(STORAGE_KEYS.teachers, 'GV');
        const subjects = DataManager.getAll(STORAGE_KEYS.subjects);

        // Danh sách ngân hàng
        const banks = [
            'Vietcombank', 'Techcombank', 'BIDV', 'VietinBank', 'ACB',
            'Sacombank', 'MB Bank', 'VPBank', 'TPBank', 'Agribank', 'Khác'
        ];

        Modal.show({
            title: title,
            size: 'lg',
            content: `
                <form id="teacherForm" onsubmit="PageTeachers.handleSubmit(event, ${isEdit ? `'${teacher.id}'` : 'null'})">
                    <!-- Thông tin cá nhân -->
                    <div class="form-section">
                        <div class="form-section-title">👤 Thông tin cá nhân</div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Mã giáo viên</label>
                                <input type="text" id="teacherCode" class="form-control" 
                                       value="${newCode}" readonly 
                                       style="background: #f8fafc;">
                            </div>
                            <div class="form-group">
                                <label class="form-label required">Họ và tên</label>
                                <input type="text" id="teacherFullName" class="form-control" 
                                       placeholder="Nhập họ và tên"
                                       value="${isEdit ? escapeHtml(teacher.fullName) : ''}" required>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Ngày sinh</label>
                                <input type="date" id="teacherDOB" class="form-control" 
                                       value="${isEdit ? teacher.dateOfBirth || '' : ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Giới tính</label>
                                <select id="teacherGender" class="form-control form-select">
                                    <option value="male" ${!isEdit || teacher.gender === 'male' ? 'selected' : ''}>Nam</option>
                                    <option value="female" ${isEdit && teacher.gender === 'female' ? 'selected' : ''}>Nữ</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">CMND/CCCD</label>
                                <input type="text" id="teacherIdNumber" class="form-control" 
                                       placeholder="Số CMND/CCCD"
                                       value="${isEdit ? escapeHtml(teacher.idNumber || '') : ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label required">Số điện thoại</label>
                                <input type="tel" id="teacherPhone" class="form-control" 
                                       placeholder="0912345678"
                                       value="${isEdit ? escapeHtml(teacher.phone || '') : ''}" required>
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Email</label>
                            <input type="email" id="teacherEmail" class="form-control" 
                                   placeholder="email@example.com"
                                   value="${isEdit ? escapeHtml(teacher.email || '') : ''}">
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Địa chỉ</label>
                            <input type="text" id="teacherAddress" class="form-control" 
                                   placeholder="Nhập địa chỉ"
                                   value="${isEdit ? escapeHtml(teacher.address || '') : ''}">
                        </div>
                    </div>
                    
                    <!-- Thông tin công việc -->
                    <div class="form-section">
                        <div class="form-section-title">💼 Thông tin công việc</div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Chức vụ</label>
                                <select id="teacherPosition" class="form-control form-select">
                                    <option value="teacher" ${!isEdit || teacher.position === 'teacher' ? 'selected' : ''}>Giáo viên</option>
                                    <option value="head_teacher" ${isEdit && teacher.position === 'head_teacher' ? 'selected' : ''}>Giáo viên trưởng</option>
                                    <option value="manager" ${isEdit && teacher.position === 'manager' ? 'selected' : ''}>Quản lý</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Loại hợp đồng</label>
                                <select id="teacherContract" class="form-control form-select">
                                    <option value="full-time" ${!isEdit || teacher.contractType === 'full-time' ? 'selected' : ''}>Cơ hữu (Toàn thời gian)</option>
                                    <option value="part-time" ${isEdit && teacher.contractType === 'part-time' ? 'selected' : ''}>Thỉnh giảng (Bán thời gian)</option>
                                    <option value="contract" ${isEdit && teacher.contractType === 'contract' ? 'selected' : ''}>Hợp đồng thời vụ</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label required">Môn dạy</label>
                            <div class="subject-checkboxes">
                                ${subjects.map(s => `
                                    <label class="checkbox-item">
                                        <input type="checkbox" name="teacherSubjects" value="${s.id}"
                                               ${isEdit && (teacher.subjectIds || []).includes(s.id) ? 'checked' : ''}>
                                        <span class="checkbox-label" style="background: ${s.color}20; border-color: ${s.color};">
                                            ${escapeHtml(s.name)}
                                        </span>
                                    </label>
                                `).join('')}
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Bằng cấp</label>
                                <input type="text" id="teacherQualification" class="form-control" 
                                       placeholder="VD: Cử nhân Sư phạm"
                                       value="${isEdit ? escapeHtml(teacher.qualification || '') : ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Kinh nghiệm</label>
                                <input type="text" id="teacherExperience" class="form-control" 
                                       placeholder="VD: 5 năm"
                                       value="${isEdit ? escapeHtml(teacher.experience || '') : ''}">
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Ngày bắt đầu</label>
                                <input type="date" id="teacherStartDate" class="form-control" 
                                       value="${isEdit ? teacher.startDate || '' : getCurrentDate()}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Lương cơ bản</label>
                                <input type="number" id="teacherSalary" class="form-control" 
                                       placeholder="10000000"
                                       value="${isEdit ? teacher.salary || '' : ''}">
                            </div>
                        </div>
                    </div>
                    
                    <!-- Thông tin ngân hàng -->
                    <div class="form-section">
                        <div class="form-section-title">🏦 Thông tin ngân hàng</div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Ngân hàng</label>
                                <select id="teacherBankName" class="form-control form-select">
                                    <option value="">-- Chọn ngân hàng --</option>
                                    ${banks.map(bank => `
                                        <option value="${bank}" ${isEdit && teacher.bankName === bank ? 'selected' : ''}>${bank}</option>
                                    `).join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Số tài khoản</label>
                                <input type="text" id="teacherBankAccount" class="form-control" 
                                       placeholder="Số tài khoản"
                                       value="${isEdit ? escapeHtml(teacher.bankAccount || '') : ''}">
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Chi nhánh</label>
                            <input type="text" id="teacherBankBranch" class="form-control" 
                                   placeholder="Chi nhánh (tùy chọn)"
                                   value="${isEdit ? escapeHtml(teacher.bankBranch || '') : ''}">
                        </div>
                    </div>
                    
                    <!-- Thông tin nghỉ phép -->
                    <div class="form-section">
                        <div class="form-section-title">📊 Thông tin nghỉ phép</div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Tổng ngày phép/năm</label>
                                <input type="number" id="teacherAnnualLeave" class="form-control" 
                                       value="${isEdit ? teacher.annualLeave || 12 : 12}" min="0">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Đã sử dụng</label>
                                <input type="number" id="teacherUsedLeave" class="form-control" 
                                       value="${isEdit ? teacher.usedLeave || 0 : 0}" min="0">
                            </div>
                        </div>
                    </div>
                    
                    <!-- Trạng thái & Ghi chú -->
                    <div class="form-section">
                        <div class="form-section-title">📝 Trạng thái & Ghi chú</div>
                        
                        <div class="form-group">
                            <label class="form-label">Trạng thái</label>
                            <select id="teacherStatus" class="form-control form-select">
                                <option value="active" ${!isEdit || teacher.status === 'active' ? 'selected' : ''}>Đang làm việc</option>
                                <option value="on_leave" ${isEdit && teacher.status === 'on_leave' ? 'selected' : ''}>Đang nghỉ phép</option>
                                <option value="inactive" ${isEdit && teacher.status === 'inactive' ? 'selected' : ''}>Tạm nghỉ</option>
                                <option value="resigned" ${isEdit && teacher.status === 'resigned' ? 'selected' : ''}>Đã nghỉ việc</option>
                            </select>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Ghi chú</label>
                            <textarea id="teacherNotes" class="form-control" rows="3" 
                                      placeholder="Ghi chú thêm...">${isEdit ? escapeHtml(teacher.notes || '') : ''}</textarea>
                        </div>
                    </div>
                </form>
            `,
            buttons: [
                { text: '❌ Hủy', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '💾 Lưu giáo viên', class: 'btn-primary', onclick: `document.getElementById('teacherForm').dispatchEvent(new Event('submit', {cancelable: true}))` },
            ],
        });
    },

    // Submit form
    handleSubmit(event, teacherId) {
        event.preventDefault();

        // Lấy danh sách môn dạy được chọn
        const selectedSubjects = [];
        document.querySelectorAll('input[name="teacherSubjects"]:checked').forEach(cb => {
            selectedSubjects.push(cb.value);
        });

        const annualLeave = parseInt(document.getElementById('teacherAnnualLeave').value) || 12;
        const usedLeave = parseInt(document.getElementById('teacherUsedLeave').value) || 0;

        const formData = {
            code: document.getElementById('teacherCode').value,
            fullName: document.getElementById('teacherFullName').value.trim(),
            gender: document.getElementById('teacherGender').value,
            dateOfBirth: document.getElementById('teacherDOB').value || null,
            phone: document.getElementById('teacherPhone').value.trim(),
            email: document.getElementById('teacherEmail').value.trim(),
            address: document.getElementById('teacherAddress').value.trim(),
            idNumber: document.getElementById('teacherIdNumber').value.trim(),

            position: document.getElementById('teacherPosition').value,
            contractType: document.getElementById('teacherContract').value,
            subjectIds: selectedSubjects,
            qualification: document.getElementById('teacherQualification').value.trim(),
            experience: document.getElementById('teacherExperience').value.trim(),
            startDate: document.getElementById('teacherStartDate').value || null,
            salary: parseInt(document.getElementById('teacherSalary').value) || 0,

            bankName: document.getElementById('teacherBankName').value,
            bankAccount: document.getElementById('teacherBankAccount').value.trim(),
            bankBranch: document.getElementById('teacherBankBranch').value.trim(),

            annualLeave: annualLeave,
            usedLeave: usedLeave,
            remainingLeave: annualLeave - usedLeave,

            status: document.getElementById('teacherStatus').value,
            notes: document.getElementById('teacherNotes').value.trim(),

            attendanceRate: teacherId ? undefined : 100, // Mặc định 100% khi thêm mới
        };

        // Validate
        if (!formData.fullName) {
            Toast.error('Vui lòng nhập họ tên');
            return;
        }
        if (!formData.phone) {
            Toast.error('Vui lòng nhập số điện thoại');
            return;
        }
        if (selectedSubjects.length === 0) {
            Toast.error('Vui lòng chọn ít nhất 1 môn dạy');
            return;
        }

        try {
            if (teacherId) {
                // Cập nhật
                DataManager.update(STORAGE_KEYS.teachers, teacherId, formData);
                Toast.success('Cập nhật giáo viên thành công!');
                AuthManager.logActivity('UPDATE', `Cập nhật giáo viên: ${formData.fullName}`);
            } else {
                // Thêm mới
                DataManager.create(STORAGE_KEYS.teachers, formData);
                Toast.success('Thêm giáo viên thành công!');
                AuthManager.logActivity('CREATE', `Thêm giáo viên mới: ${formData.fullName}`);
            }

            Modal.hide();
            UIManager.loadPage('teachers');

        } catch (error) {
            console.error('Lỗi lưu giáo viên:', error);
            Toast.error('Có lỗi xảy ra, vui lòng thử lại');
        }
    },

    // Xóa giáo viên
    confirmDelete(teacherId) {
        const teacher = DataManager.getById(STORAGE_KEYS.teachers, teacherId);
        if (!teacher) return;

        // Kiểm tra có lớp đang dạy không
        const classes = DataManager.getAll(STORAGE_KEYS.classes);
        const teachingClasses = classes.filter(c => c.teacherId === teacherId && c.status === 'active');

        let message = `Bạn có chắc muốn xóa giáo viên "${teacher.fullName}"?`;
        if (teachingClasses.length > 0) {
            message += `\n\n⚠️ Giáo viên này đang dạy ${teachingClasses.length} lớp. Các lớp sẽ cần được chỉ định giáo viên mới.`;
        }
        message += '\n\nHành động này không thể hoàn tác!';

        Modal.confirm(message, () => {
            // Xóa liên kết với user (nếu có)
            const users = DataManager.getAll(STORAGE_KEYS.users);
            const linkedUser = users.find(u => u.teacherId === teacherId);
            if (linkedUser) {
                DataManager.update(STORAGE_KEYS.users, linkedUser.id, { teacherId: null });
            }

            // Xóa giáo viên khỏi các lớp
            teachingClasses.forEach(cls => {
                DataManager.update(STORAGE_KEYS.classes, cls.id, {
                    teacherId: null,
                    teacherName: '',
                });
            });

            // Xóa giáo viên
            DataManager.delete(STORAGE_KEYS.teachers, teacherId);
            Toast.success('Đã xóa giáo viên');
            AuthManager.logActivity('DELETE', `Xóa giáo viên: ${teacher.fullName}`);
            UIManager.loadPage('teachers');
        });
    },

    // Export Excel
    exportExcel() {
        try {
            const teachers = this.getFilteredTeachers();
            const subjects = DataManager.getAll(STORAGE_KEYS.subjects);
            const classes = DataManager.getAll(STORAGE_KEYS.classes);

            if (teachers.length === 0) {
                Toast.warning('Không có dữ liệu để xuất');
                return;
            }

            const data = teachers.map((t, index) => {
                // Lấy tên môn dạy
                const subjectNames = (t.subjectIds || [])
                    .map(id => {
                        const subject = subjects.find(s => s.id === id);
                        return subject ? subject.name : '';
                    })
                    .filter(name => name)
                    .join(', ');

                // Đếm số lớp
                const classCount = classes.filter(c => c.teacherId === t.id && c.status === 'active').length;

                // Loại HĐ
                const contractLabels = { 'full-time': 'Cơ hữu', 'part-time': 'Thỉnh giảng', 'contract': 'Hợp đồng' };

                // Trạng thái
                const statusLabels = { 'active': 'Đang làm', 'on_leave': 'Nghỉ phép', 'inactive': 'Tạm nghỉ', 'resigned': 'Đã nghỉ' };

                return {
                    'STT': index + 1,
                    'Mã GV': t.code || '',
                    'Họ và tên': t.fullName,
                    'Giới tính': t.gender === 'female' ? 'Nữ' : 'Nam',
                    'Ngày sinh': t.dateOfBirth ? formatDate(t.dateOfBirth) : '',
                    'SĐT': t.phone || '',
                    'Email': t.email || '',
                    'Địa chỉ': t.address || '',
                    'Môn dạy': subjectNames,
                    'Loại HĐ': contractLabels[t.contractType] || t.contractType,
                    'Ngày bắt đầu': t.startDate ? formatDate(t.startDate) : '',
                    'Lương': t.salary || 0,
                    'Ngân hàng': t.bankName || '',
                    'Số TK': t.bankAccount || '',
                    'Ngày phép còn': t.remainingLeave || 0,
                    'Số lớp': classCount,
                    'Trạng thái': statusLabels[t.status] || t.status,
                };
            });

            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Danh sách giáo viên');

            ws['!cols'] = [
                { wch: 5 },  // STT
                { wch: 10 }, // Mã
                { wch: 25 }, // Họ tên
                { wch: 10 }, // Giới tính
                { wch: 12 }, // Ngày sinh
                { wch: 15 }, // SĐT
                { wch: 25 }, // Email
                { wch: 30 }, // Địa chỉ
                { wch: 25 }, // Môn dạy
                { wch: 12 }, // Loại HĐ
                { wch: 12 }, // Ngày BĐ
                { wch: 15 }, // Lương
                { wch: 15 }, // Ngân hàng
                { wch: 15 }, // Số TK
                { wch: 12 }, // Ngày phép
                { wch: 8 },  // Số lớp
                { wch: 12 }, // Trạng thái
            ];

            XLSX.writeFile(wb, `DanhSachGiaoVien_${getCurrentDate().replace(/-/g, '')}.xlsx`);

            Toast.success('Xuất Excel thành công!');
            AuthManager.logActivity('EXPORT', `Xuất Excel danh sách giáo viên (${teachers.length} giáo viên)`);

        } catch (error) {
            console.error('Lỗi xuất Excel:', error);
            Toast.error('Có lỗi xảy ra khi xuất Excel');
        }
    },
};

console.log('✅ TASK 1.4: Module Giáo viên đã load');

// ════════════════════════════════════════════════════════════════
// TASK 1.2: CLASS SCHEDULE MANAGEMENT QUAN LY LOP HỌC
// ════════════════════════════════════════════════════════════════

/**
 * ClassScheduleManager - Quản lý lịch học định kỳ
 */
const ClassScheduleManager = {
    /**
     * Lấy tất cả lịch học của một lớp
     * @param {string} classId - ID lớp học
     * @returns {Array} Danh sách lịch học
     */
    getByClassId(classId) {
        const schedules = DataManager.getAll(STORAGE_KEYS.classSchedules);
        return schedules
            .filter(s => s.classId === classId && s.isActive)
            .sort((a, b) => a.dayOfWeek - b.dayOfWeek);
    },

    /**
     * Lấy lịch học theo ID
     * @param {string} scheduleId - ID lịch học
     * @returns {Object|null}
     */
    getById(scheduleId) {
        return DataManager.getById(STORAGE_KEYS.classSchedules, scheduleId);
    },

    /**
     * Tạo lịch học mới
     * @param {Object} data - Dữ liệu lịch học
     * @returns {Object} Lịch học đã tạo
     */
    create(data) {
        const newSchedule = {
            id: generateId('SCH'),
            classId: data.classId,
            dayOfWeek: parseInt(data.dayOfWeek),
            startTime: data.startTime,
            endTime: data.endTime,
            isActive: true,
            createdAt: getCurrentDateTime(),
        };
        
        const schedules = DataManager.getAll(STORAGE_KEYS.classSchedules);
        schedules.push(newSchedule);
        StorageManager.save(STORAGE_KEYS.classSchedules, schedules);
        
        return newSchedule;
    },

    /**
     * Cập nhật lịch học
     * @param {string} scheduleId - ID lịch học
     * @param {Object} data - Dữ liệu cập nhật
     * @returns {Object|null}
     */
    update(scheduleId, data) {
        return DataManager.update(STORAGE_KEYS.classSchedules, scheduleId, data);
    },

    /**
     * Xóa lịch học (soft delete)
     * @param {string} scheduleId - ID lịch học
     * @returns {boolean}
     */
    delete(scheduleId) {
        return DataManager.update(STORAGE_KEYS.classSchedules, scheduleId, { isActive: false });
    },

    /**
     * Xóa tất cả lịch học của một lớp
     * @param {string} classId - ID lớp học
     */
    deleteByClassId(classId) {
        const schedules = DataManager.getAll(STORAGE_KEYS.classSchedules);
        schedules.forEach(s => {
            if (s.classId === classId) {
                s.isActive = false;
            }
        });
        StorageManager.save(STORAGE_KEYS.classSchedules, schedules);
    },

    /**
     * Lưu nhiều lịch học cùng lúc (cho form tạo/sửa lớp)
     * @param {string} classId - ID lớp học
     * @param {Array} newSchedules - Danh sách lịch mới từ form
     */
    saveSchedulesForClass(classId, newSchedules) {
        // 1. Xóa tất cả lịch cũ của lớp này
        this.deleteByClassId(classId);
        
        // 2. Tạo các lịch mới
        const allSchedules = DataManager.getAll(STORAGE_KEYS.classSchedules);
        
        newSchedules.forEach(sch => {
            if (sch.startTime && sch.endTime) {
                allSchedules.push({
                    id: generateId('SCH'),
                    classId: classId,
                    dayOfWeek: parseInt(sch.dayOfWeek),
                    startTime: sch.startTime,
                    endTime: sch.endTime,
                    isActive: true,
                    createdAt: getCurrentDateTime(),
                });
            }
        });
        
        StorageManager.save(STORAGE_KEYS.classSchedules, allSchedules);
    },

    /**
     * Kiểm tra xung đột lịch giáo viên
     * @param {string} teacherId - ID giáo viên
     * @param {number} dayOfWeek - Thứ trong tuần
     * @param {string} startTime - Giờ bắt đầu
     * @param {string} endTime - Giờ kết thúc
     * @param {string} excludeClassId - Loại trừ lớp này (khi sửa)
     * @returns {Object|null} Lớp bị xung đột hoặc null
     */
    checkTeacherConflict(teacherId, dayOfWeek, startTime, endTime, excludeClassId = null) {
        const classes = DataManager.getAll(STORAGE_KEYS.classes);
        const schedules = DataManager.getAll(STORAGE_KEYS.classSchedules);
        
        // Lấy các lớp của giáo viên này
        const teacherClasses = classes.filter(c => 
            c.teacherId === teacherId && 
            c.status === 'active' &&
            c.id !== excludeClassId
        );
        
        for (const cls of teacherClasses) {
            const classSchedules = schedules.filter(s => 
                s.classId === cls.id && 
                s.isActive && 
                s.dayOfWeek === dayOfWeek
            );
            
            for (const sch of classSchedules) {
                // Kiểm tra overlap thời gian
                if (this.isTimeOverlap(startTime, endTime, sch.startTime, sch.endTime)) {
                    return {
                        class: cls,
                        schedule: sch,
                        message: `Giáo viên đã có lịch dạy lớp "${cls.name}" vào ${getDayOfWeekName(dayOfWeek)} (${sch.startTime} - ${sch.endTime})`
                    };
                }
            }
        }
        
        return null;
    },

    /**
     * Kiểm tra xung đột phòng học
     * @param {string} roomId - ID phòng học
     * @param {number} dayOfWeek - Thứ trong tuần
     * @param {string} startTime - Giờ bắt đầu
     * @param {string} endTime - Giờ kết thúc
     * @param {string} excludeClassId - Loại trừ lớp này (khi sửa)
     * @returns {Object|null} Lớp bị xung đột hoặc null
     */
    checkRoomConflict(roomId, dayOfWeek, startTime, endTime, excludeClassId = null) {
        const classes = DataManager.getAll(STORAGE_KEYS.classes);
        const schedules = DataManager.getAll(STORAGE_KEYS.classSchedules);
        
        // Lấy các lớp dùng phòng này
        const roomClasses = classes.filter(c => 
            c.roomId === roomId && 
            c.status === 'active' &&
            c.id !== excludeClassId
        );
        
        for (const cls of roomClasses) {
            const classSchedules = schedules.filter(s => 
                s.classId === cls.id && 
                s.isActive && 
                s.dayOfWeek === dayOfWeek
            );
            
            for (const sch of classSchedules) {
                if (this.isTimeOverlap(startTime, endTime, sch.startTime, sch.endTime)) {
                    return {
                        class: cls,
                        schedule: sch,
                        message: `Phòng học đã được sử dụng bởi lớp "${cls.name}" vào ${getDayOfWeekName(dayOfWeek)} (${sch.startTime} - ${sch.endTime})`
                    };
                }
            }
        }
        
        return null;
    },

    /**
     * Kiểm tra 2 khoảng thời gian có overlap không
     */
    isTimeOverlap(start1, end1, start2, end2) {
        return start1 < end2 && end1 > start2;
    },
};

/**
 * Helper: Lấy tên thứ trong tuần
 * @param {number} dayNumber - Số thứ (1-7, 1=CN hoặc 2=T2 tùy convention)
 * @returns {string} Tên thứ
 */
function getDayOfWeekName(dayNumber) {
    const days = {
        0: 'Chủ nhật',
        1: 'Chủ nhật', 
        2: 'Thứ 2',
        3: 'Thứ 3',
        4: 'Thứ 4',
        5: 'Thứ 5',
        6: 'Thứ 6',
        7: 'Thứ 7',
    };
    return days[dayNumber] || `Thứ ${dayNumber}`;
}

/**
 * Helper: Lấy tên thứ ngắn gọn
 */
function getDayOfWeekShort(dayNumber) {
    const days = {
        0: 'CN', 1: 'CN', 2: 'T2', 3: 'T3', 4: 'T4', 5: 'T5', 6: 'T6', 7: 'T7'
    };
    return days[dayNumber] || '';
}

/**
 * Helper: Format hiển thị lịch học
 * @param {Array} schedules - Danh sách lịch học
 * @returns {string} Chuỗi hiển thị (VD: "T2,T4 17:00-18:30")
 */
function formatScheduleDisplay(schedules) {
    if (!schedules || schedules.length === 0) return 'Chưa có lịch';
    
    // Group theo time slot
    const grouped = {};
    schedules.forEach(s => {
        const timeKey = `${s.startTime}-${s.endTime}`;
        if (!grouped[timeKey]) {
            grouped[timeKey] = [];
        }
        grouped[timeKey].push(getDayOfWeekShort(s.dayOfWeek));
    });
    
    // Format output
    const parts = [];
    Object.entries(grouped).forEach(([time, days]) => {
        parts.push(`${days.join(',')} ${time}`);
    });
    
    return parts.join(' | ');
}

console.log('✅ TASK 1.2: ClassScheduleManager đã load');


// ════════════════════════════════════════════════════════════════
// TASK 1.2: MODULE QUẢN LÝ LỚP HỌC (PageClasses)
// ════════════════════════════════════════════════════════════════

/**
 * PageClasses - Trang quản lý lớp học
 */
const PageClasses = {
    // State
    currentPage: 1,
    pageSize: 10,
    searchText: '',
    filterStatus: '',
    filterSubject: '',
    filterTeacher: '',

    /**
     * Render trang Lớp học
     */
    render(container) {
        const stats = this.getStats();

        container.innerHTML = `
            <!-- Stats Cards -->
            <div class="page-stats">
                <div class="page-stat-card">
                    <div class="page-stat-icon blue">🏫</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value">${stats.total}</div>
                        <div class="page-stat-label">Tổng lớp học</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon green">✅</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value green">${stats.active}</div>
                        <div class="page-stat-label">Đang hoạt động</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon orange">🆕</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value orange">${stats.upcoming}</div>
                        <div class="page-stat-label">Sắp mở</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon purple">👨‍🎓</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value">${stats.totalStudents}</div>
                        <div class="page-stat-label">Tổng học viên</div>
                    </div>
                </div>
                <div class="page-stat-card">
                    <div class="page-stat-icon blue">📅</div>
                    <div class="page-stat-info">
                        <div class="page-stat-value">${stats.todayClasses}</div>
                        <div class="page-stat-label">Lớp học hôm nay</div>
                    </div>
                </div>
            </div>
            
            <!-- Toolbar -->
            <div class="page-toolbar">
                <div class="toolbar-search">
                    <span class="search-icon">🔍</span>
                    <input type="text" 
                           id="classSearch" 
                           placeholder="Tìm theo tên lớp, mã lớp..."
                           value="${escapeHtml(this.searchText)}"
                           onkeyup="PageClasses.handleSearch(event)">
                </div>
                
                <div class="toolbar-filters">
                    <div class="toolbar-filter">
                        <select id="filterClassStatus" onchange="PageClasses.handleFilterStatus(this.value)">
                            <option value="">Tất cả trạng thái</option>
                            <option value="active" ${this.filterStatus === 'active' ? 'selected' : ''}>Đang hoạt động</option>
                            <option value="upcoming" ${this.filterStatus === 'upcoming' ? 'selected' : ''}>Sắp mở</option>
                            <option value="completed" ${this.filterStatus === 'completed' ? 'selected' : ''}>Đã kết thúc</option>
                            <option value="cancelled" ${this.filterStatus === 'cancelled' ? 'selected' : ''}>Đã hủy</option>
                        </select>
                    </div>
                    <div class="toolbar-filter">
                        <select id="filterClassSubject" onchange="PageClasses.handleFilterSubject(this.value)">
                            <option value="">Tất cả môn học</option>
                            ${this.renderSubjectOptions()}
                        </select>
                    </div>
                    <div class="toolbar-filter">
                        <select id="filterClassTeacher" onchange="PageClasses.handleFilterTeacher(this.value)">
                            <option value="">Tất cả giáo viên</option>
                            ${this.renderTeacherOptions()}
                        </select>
                    </div>
                </div>
                
                <div class="toolbar-actions">
                    <button class="btn-export" onclick="PageClasses.exportExcel()">
                        <span>📊</span> Export Excel
                    </button>
                    <button class="btn-add" onclick="PageClasses.showAddModal()">
                        <span>➕</span> Thêm lớp học
                    </button>
                </div>
            </div>
            
            <!-- Table -->
            <div class="student-table">
                <div class="table-responsive">
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 80px;">MÃ</th>
                                <th>TÊN LỚP</th>
                                <th>MÔN HỌC</th>
                                <th>GIÁO VIÊN</th>
                                <th>LỊCH HỌC</th>
                                <th style="width: 100px;">HỌC VIÊN</th>
                                <th style="width: 100px;">TRẠNG THÁI</th>
                                <th style="width: 150px;">THAO TÁC</th>
                            </tr>
                        </thead>
                        <tbody id="classTableBody">
                            ${this.renderTableBody()}
                        </tbody>
                    </table>
                </div>
                
                <!-- Footer -->
                <div class="table-footer">
                    <div class="table-info" id="classTableInfo">
                        ${this.renderTableInfo()}
                    </div>
                    <div class="table-pagination" id="classTablePagination">
                        ${this.renderPagination()}
                    </div>
                    <div>
                        <select class="page-size-select" onchange="PageClasses.handlePageSize(this.value)">
                            <option value="10" ${this.pageSize === 10 ? 'selected' : ''}>10 / trang</option>
                            <option value="25" ${this.pageSize === 25 ? 'selected' : ''}>25 / trang</option>
                            <option value="50" ${this.pageSize === 50 ? 'selected' : ''}>50 / trang</option>
                        </select>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Lấy thống kê
     */
    getStats() {
        const classes = DataManager.getAll(STORAGE_KEYS.classes);
        const enrollments = DataManager.getAll(STORAGE_KEYS.enrollments);
        const schedules = DataManager.getAll(STORAGE_KEYS.classSchedules);

        // Đếm học viên (không trùng)
        const studentIds = new Set();
        enrollments.filter(e => e.status === 'active').forEach(e => studentIds.add(e.studentId));

        // Đếm lớp học hôm nay
        const today = new Date().getDay();
        const todayDayOfWeek = today === 0 ? 7 : today; // Convert 0 (CN) thành 7
        
        const todayClassIds = new Set();
        schedules.filter(s => s.isActive && s.dayOfWeek === todayDayOfWeek).forEach(s => {
            const cls = classes.find(c => c.id === s.classId && c.status === 'active');
            if (cls) todayClassIds.add(cls.id);
        });

        return {
            total: classes.length,
            active: classes.filter(c => c.status === 'active').length,
            upcoming: classes.filter(c => c.status === 'upcoming').length,
            completed: classes.filter(c => c.status === 'completed').length,
            totalStudents: studentIds.size,
            todayClasses: todayClassIds.size,
        };
    },

    /**
     * Render options môn học
     */
    renderSubjectOptions() {
        const subjects = DataManager.getAll(STORAGE_KEYS.subjects);
        return subjects.map(s => `
            <option value="${s.id}" ${this.filterSubject === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>
        `).join('');
    },

    /**
     * Render options giáo viên
     */
    renderTeacherOptions() {
        const teachers = DataManager.getAll(STORAGE_KEYS.teachers);
        return teachers.filter(t => t.status === 'active').map(t => `
            <option value="${t.id}" ${this.filterTeacher === t.id ? 'selected' : ''}>${escapeHtml(t.fullName)}</option>
        `).join('');
    },

    /**
     * Lấy danh sách đã lọc
     */
    getFilteredClasses() {
        let classes = DataManager.getAll(STORAGE_KEYS.classes);

        // Tìm kiếm
        if (this.searchText) {
            const search = this.searchText.toLowerCase();
            classes = classes.filter(c =>
                c.name.toLowerCase().includes(search) ||
                (c.code && c.code.toLowerCase().includes(search))
            );
        }

        // Lọc theo trạng thái
        if (this.filterStatus) {
            classes = classes.filter(c => c.status === this.filterStatus);
        }

        // Lọc theo môn học
        if (this.filterSubject) {
            classes = classes.filter(c => c.subjectId === this.filterSubject);
        }

        // Lọc theo giáo viên
        if (this.filterTeacher) {
            classes = classes.filter(c => c.teacherId === this.filterTeacher);
        }

        return classes;
    },

    /**
     * Render body bảng
     */
    renderTableBody() {
        const classes = this.getFilteredClasses();
        const start = (this.currentPage - 1) * this.pageSize;
        const end = start + this.pageSize;
        const pageClasses = classes.slice(start, end);

        if (pageClasses.length === 0) {
            return `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 40px;">
                        <div class="empty-state">
                            <div class="empty-state-icon">📭</div>
                            <h3 class="empty-state-title">Không có dữ liệu</h3>
                            <p class="empty-state-text">Chưa có lớp học nào hoặc không tìm thấy kết quả</p>
                        </div>
                    </td>
                </tr>
            `;
        }

        return pageClasses.map(cls => this.renderClassRow(cls)).join('');
    },

    /**
     * Render 1 dòng lớp học
     */
    renderClassRow(cls) {
        const subjects = DataManager.getAll(STORAGE_KEYS.subjects);
        const teachers = DataManager.getAll(STORAGE_KEYS.teachers);
        const enrollments = DataManager.getAll(STORAGE_KEYS.enrollments);
        
        // Lấy thông tin môn học
        const subject = subjects.find(s => s.id === cls.subjectId);
        
        // Lấy thông tin giáo viên
        const teacher = teachers.find(t => t.id === cls.teacherId);
        
        // Lấy lịch học
        const schedules = ClassScheduleManager.getByClassId(cls.id);
        const scheduleText = formatScheduleDisplay(schedules);
        
        // Đếm học viên
        const studentCount = enrollments.filter(e => e.classId === cls.id && e.status === 'active').length;

        // Trạng thái
        const statusConfig = {
            'active': { class: 'active', text: 'Đang hoạt động' },
            'upcoming': { class: 'trial', text: 'Sắp mở' },
            'completed': { class: 'completed', text: 'Đã kết thúc' },
            'cancelled': { class: 'suspended', text: 'Đã hủy' },
        };
        const status = statusConfig[cls.status] || { class: '', text: cls.status };

        return `
            <tr>
                <td>
                    <span style="color: var(--primary-color); font-weight: 600;">${escapeHtml(cls.code)}</span>
                </td>
                <td>
                    <div class="class-name-cell">
                        <div class="class-name-main">${escapeHtml(cls.name)}</div>
                        <div class="class-room">${escapeHtml(cls.roomName || 'Chưa có phòng')}</div>
                    </div>
                </td>
                <td>
                    ${subject ? `
                        <span class="subject-tag" style="background: ${subject.color}20; color: ${subject.color};">
                            ${escapeHtml(subject.name)}
                        </span>
                    ` : '<span style="color: var(--text-muted);">-</span>'}
                </td>
                <td>
                    ${teacher ? `
                        <div class="teacher-info">
                            <div class="teacher-avatar">${teacher.fullName.charAt(0)}</div>
                            <span class="teacher-name">${escapeHtml(teacher.fullName)}</span>
                        </div>
                    ` : '<span style="color: var(--text-muted);">Chưa có</span>'}
                </td>
                <td>
                    <div class="schedule-display">
                        ${schedules.length > 0 ? schedules.map(s => `
                            <span class="schedule-tag">${getDayOfWeekShort(s.dayOfWeek)} ${s.startTime}</span>
                        `).join('') : '<span style="color: var(--text-muted);">Chưa có lịch</span>'}
                    </div>
                </td>
                <td>
                    <div class="student-count">
                        <span class="count-number">${studentCount}</span>
                        <span class="count-max">/ ${cls.maxStudents || '∞'}</span>
                    </div>
                </td>
                <td>
                    <span class="status-badge ${status.class}">${status.text}</span>
                </td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn view" title="Xem chi tiết" onclick="PageClasses.showDetail('${cls.id}')">👁️</button>
                        <button class="action-btn schedule" title="Lịch học" onclick="PageClasses.showSchedule('${cls.id}')">📅</button>
                        <button class="action-btn edit" title="Sửa" onclick="PageClasses.showEditModal('${cls.id}')">✏️</button>
                        <button class="action-btn delete" title="Xóa" onclick="PageClasses.confirmDelete('${cls.id}')">🗑️</button>
                    </div>
                </td>
            </tr>
        `;
    },

    /**
     * Render thông tin bảng
     */
    renderTableInfo() {
        const classes = this.getFilteredClasses();
        const total = classes.length;
        const start = Math.min((this.currentPage - 1) * this.pageSize + 1, total);
        const end = Math.min(this.currentPage * this.pageSize, total);

        return `Hiển thị ${start}-${end} / ${total} lớp học`;
    },

    /**
     * Render phân trang
     */
    renderPagination() {
        const classes = this.getFilteredClasses();
        const totalPages = Math.ceil(classes.length / this.pageSize);

        if (totalPages <= 1) return '';

        let html = '';
        html += `<button class="page-btn" onclick="PageClasses.goToPage(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''}>◀</button>`;

        for (let i = 1; i <= totalPages; i++) {
            if (i === 1 || i === totalPages || (i >= this.currentPage - 1 && i <= this.currentPage + 1)) {
                html += `<button class="page-btn ${i === this.currentPage ? 'active' : ''}" onclick="PageClasses.goToPage(${i})">${i}</button>`;
            } else if (i === this.currentPage - 2 || i === this.currentPage + 2) {
                html += `<span style="padding: 0 8px;">...</span>`;
            }
        }

        html += `<button class="page-btn" onclick="PageClasses.goToPage(${this.currentPage + 1})" ${this.currentPage === totalPages ? 'disabled' : ''}>▶</button>`;

        return html;
    },

    /**
     * Refresh bảng
     */
    refreshTable() {
        const tbody = document.getElementById('classTableBody');
        const info = document.getElementById('classTableInfo');
        const pagination = document.getElementById('classTablePagination');

        if (tbody) tbody.innerHTML = this.renderTableBody();
        if (info) info.innerHTML = this.renderTableInfo();
        if (pagination) pagination.innerHTML = this.renderPagination();
    },

    // ─── Event Handlers ───

    handleSearch: debounce(function(event) {
        PageClasses.searchText = event.target.value;
        PageClasses.currentPage = 1;
        PageClasses.refreshTable();
    }, 300),

    handleFilterStatus(value) {
        this.filterStatus = value;
        this.currentPage = 1;
        this.refreshTable();
    },

    handleFilterSubject(value) {
        this.filterSubject = value;
        this.currentPage = 1;
        this.refreshTable();
    },

    handleFilterTeacher(value) {
        this.filterTeacher = value;
        this.currentPage = 1;
        this.refreshTable();
    },

    handlePageSize(value) {
        this.pageSize = parseInt(value);
        this.currentPage = 1;
        this.refreshTable();
    },

    goToPage(page) {
        const classes = this.getFilteredClasses();
        const totalPages = Math.ceil(classes.length / this.pageSize);

        if (page >= 1 && page <= totalPages) {
            this.currentPage = page;
            this.refreshTable();
        }
    },

    // ─── Modal Xem Chi tiết ───

    showDetail(classId) {
        const cls = DataManager.getById(STORAGE_KEYS.classes, classId);
        if (!cls) {
            Toast.error('Không tìm thấy lớp học');
            return;
        }

        const subjects = DataManager.getAll(STORAGE_KEYS.subjects);
        const teachers = DataManager.getAll(STORAGE_KEYS.teachers);
        const rooms = DataManager.getAll(STORAGE_KEYS.rooms);
        const enrollments = DataManager.getAll(STORAGE_KEYS.enrollments);
        const students = DataManager.getAll(STORAGE_KEYS.students);

        const subject = subjects.find(s => s.id === cls.subjectId);
        const teacher = teachers.find(t => t.id === cls.teacherId);
        const room = rooms.find(r => r.id === cls.roomId);

        // Lấy lịch học
        const schedules = ClassScheduleManager.getByClassId(classId);

        // Lấy danh sách học viên
        const classEnrollments = enrollments.filter(e => e.classId === classId && e.status === 'active');
        const classStudents = classEnrollments.map(e => {
            const student = students.find(s => s.id === e.studentId);
            return { ...e, student };
        });

        // Trạng thái
        const statusConfig = {
            'active': { class: 'active', text: 'Đang hoạt động' },
            'upcoming': { class: 'trial', text: 'Sắp mở' },
            'completed': { class: 'completed', text: 'Đã kết thúc' },
            'cancelled': { class: 'suspended', text: 'Đã hủy' },
        };
        const status = statusConfig[cls.status] || { class: '', text: cls.status };

        Modal.show({
            title: '',
            size: 'lg',
            content: `
                <div class="modal-detail-header">
                    <div class="modal-avatar" style="background: ${subject?.color || '#3b82f6'};">
                        ${subject?.name?.charAt(0) || '📚'}
                    </div>
                    <div class="modal-info">
                        <h2>${escapeHtml(cls.name)}</h2>
                        <div class="modal-meta">
                            <span>🆔 ${escapeHtml(cls.code)}</span>
                            <span>📚 ${escapeHtml(subject?.name || 'Chưa có môn')}</span>
                        </div>
                        <span class="status-badge ${status.class}">${status.text}</span>
                    </div>
                </div>
                
                <div class="modal-section">
                    <div class="modal-section-title">📋 Thông tin lớp học</div>
                    <div class="modal-grid">
                        <div class="modal-field">
                            <div class="modal-field-label">GIÁO VIÊN</div>
                            <div class="modal-field-value">${escapeHtml(teacher?.fullName || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">PHÒNG HỌC</div>
                            <div class="modal-field-value">${escapeHtml(room?.name || cls.roomName || 'Chưa có')}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">NGÀY BẮT ĐẦU</div>
                            <div class="modal-field-value">${formatDate(cls.startDate)}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">NGÀY KẾT THÚC</div>
                            <div class="modal-field-value">${cls.endDate ? formatDate(cls.endDate) : 'Chưa xác định'}</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">SỐ BUỔI</div>
                            <div class="modal-field-value">${cls.completedSessions || 0}/${cls.totalSessions || 0} buổi</div>
                        </div>
                        <div class="modal-field">
                            <div class="modal-field-label">HỌC PHÍ/BUỔI</div>
                            <div class="modal-field-value highlight">${formatCurrency(cls.pricePerSession || 0)}</div>
                        </div>
                    </div>
                </div>
                
                <div class="modal-section">
                    <div class="modal-section-title">📅 Lịch học định kỳ</div>
                    <div class="schedule-list-detail">
                        ${schedules.length > 0 ? schedules.map(s => `
                            <div class="schedule-item-detail">
                                <div class="schedule-day-badge">${getDayOfWeekShort(s.dayOfWeek)}</div>
                                <div class="schedule-time-detail">
                                    <span class="time-text">${getDayOfWeekName(s.dayOfWeek)}</span>
                                    <span class="time-value">${s.startTime} - ${s.endTime}</span>
                                </div>
                            </div>
                        `).join('') : '<p style="color: var(--text-muted);">Chưa có lịch học</p>'}
                    </div>
                </div>
                
                <div class="modal-section">
                    <div class="modal-section-title">👨‍🎓 Học viên đăng ký (${classStudents.length}/${cls.maxStudents || '∞'})</div>
                    <div class="student-list-compact">
                        ${classStudents.length > 0 ? classStudents.map(e => `
                            <div class="student-item-compact">
                                <div class="student-avatar-sm ${e.student?.gender === 'female' ? 'female' : 'male'}">
                                    ${e.student?.fullName?.charAt(0) || '?'}
                                </div>
                                <div class="student-info-compact">
                                    <div class="student-name-compact">${escapeHtml(e.student?.fullName || 'N/A')}</div>
                                    <div class="student-sessions">${e.usedSessions || 0}/${e.totalSessions || 0} buổi</div>
                                </div>
                            </div>
                        `).join('') : '<p style="color: var(--text-muted); text-align: center; padding: 20px;">Chưa có học viên</p>'}
                    </div>
                </div>
                
                ${cls.notes ? `
                    <div class="modal-section">
                        <div class="modal-section-title">📝 Ghi chú</div>
                        <p>${escapeHtml(cls.notes)}</p>
                    </div>
                ` : ''}
            `,
            buttons: [
                { text: 'Đóng', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '✏️ Chỉnh sửa', class: 'btn-primary', onclick: `Modal.hide(); PageClasses.showEditModal('${classId}')` },
            ],
        });

        AuthManager.logActivity('VIEW', `Xem chi tiết lớp học: ${cls.name}`);
    },

    // ─── Modal Lịch học ───

    showSchedule(classId) {
        const cls = DataManager.getById(STORAGE_KEYS.classes, classId);
        if (!cls) {
            Toast.error('Không tìm thấy lớp học');
            return;
        }

        const schedules = ClassScheduleManager.getByClassId(classId);
        const today = new Date();
        const currentDayOfWeek = today.getDay() === 0 ? 7 : today.getDay();

        // Tạo calendar view cho tháng hiện tại
        const year = today.getFullYear();
        const month = today.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        
        // Tạo danh sách ngày có lịch học
        const scheduleDays = schedules.map(s => s.dayOfWeek);

        Modal.show({
            title: `📅 Lịch học: ${cls.name}`,
            size: 'lg',
            content: `
                <div class="class-schedule-view">
                    <div class="schedule-summary-box">
                        <h4>Lịch học hàng tuần</h4>
                        <div class="weekly-schedule">
                            ${[2, 3, 4, 5, 6, 7, 0].map(day => {
                                const daySchedule = schedules.find(s => s.dayOfWeek === day);
                                const isToday = (day === 0 ? 7 : day) === currentDayOfWeek;
                                
                                return `
                                    <div class="week-day ${daySchedule ? 'has-class' : ''} ${isToday ? 'today' : ''}">
                                        <div class="day-header">
                                            ${getDayOfWeekShort(day)}
                                            ${isToday ? '<span class="today-dot"></span>' : ''}
                                        </div>
                                        ${daySchedule ? `
                                            <div class="day-time">${daySchedule.startTime}</div>
                                            <div class="day-time">${daySchedule.endTime}</div>
                                        ` : '<div class="day-empty">-</div>'}
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                    
                    <div class="schedule-info-box">
                        <div class="info-row">
                            <span class="info-label">📍 Phòng học:</span>
                            <span class="info-value">${escapeHtml(cls.roomName || 'Chưa có')}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">👨‍🏫 Giáo viên:</span>
                            <span class="info-value">${escapeHtml(cls.teacherName || 'Chưa có')}</span>
                        </div>
                        <div class="info-row">
                            <span class="info-label">📊 Tiến độ:</span>
                            <span class="info-value">${cls.completedSessions || 0}/${cls.totalSessions || 0} buổi</span>
                        </div>
                    </div>
                </div>
            `,
            buttons: [
                { text: 'Đóng', class: 'btn-secondary', onclick: 'Modal.hide()' },
            ],
        });
    },

    // ─── Modal Thêm/Sửa Lớp học ───

    showAddModal() {
        this.showClassForm(null);
    },

    showEditModal(classId) {
        const cls = DataManager.getById(STORAGE_KEYS.classes, classId);
        if (!cls) {
            Toast.error('Không tìm thấy lớp học');
            return;
        }
        this.showClassForm(cls);
    },

    showClassForm(cls = null) {
        const isEdit = cls !== null;
        const title = isEdit ? '✏️ Chỉnh sửa lớp học' : '➕ Thêm lớp học mới';

        const newCode = isEdit ? cls.code : DataManager.getNextId(STORAGE_KEYS.classes, 'LH');
        
        const subjects = DataManager.getAll(STORAGE_KEYS.subjects);
        const teachers = DataManager.getAll(STORAGE_KEYS.teachers).filter(t => t.status === 'active');
        const rooms = DataManager.getAll(STORAGE_KEYS.rooms).filter(r => r.status === 'active');

        // Lấy lịch học hiện tại (nếu edit)
        const existingSchedules = isEdit ? ClassScheduleManager.getByClassId(cls.id) : [];

        Modal.show({
            title: title,
            size: 'lg',
            content: `
                <form id="classForm" onsubmit="PageClasses.handleSubmit(event, ${isEdit ? `'${cls.id}'` : 'null'})">
                    <!-- Thông tin cơ bản -->
                    <div class="form-section">
                        <div class="form-section-title">📚 Thông tin cơ bản</div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Mã lớp</label>
                                <input type="text" id="classCode" class="form-control" 
                                       value="${newCode}" readonly 
                                       style="background: #f8fafc;">
                            </div>
                            <div class="form-group">
                                <label class="form-label required">Tên lớp</label>
                                <input type="text" id="className" class="form-control" 
                                       placeholder="VD: Cờ vua cơ bản - T2,T4 17h"
                                       value="${isEdit ? escapeHtml(cls.name) : ''}" required>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label required">Môn học</label>
                                <select id="classSubject" class="form-control form-select" required>
                                    <option value="">-- Chọn môn học --</option>
                                    ${subjects.map(s => `
                                        <option value="${s.id}" ${isEdit && cls.subjectId === s.id ? 'selected' : ''}>
                                            ${escapeHtml(s.name)}
                                        </option>
                                    `).join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Trình độ</label>
                                <select id="classLevel" class="form-control form-select">
                                    <option value="beginner" ${!isEdit || cls.level === 'beginner' ? 'selected' : ''}>Cơ bản</option>
                                    <option value="intermediate" ${isEdit && cls.level === 'intermediate' ? 'selected' : ''}>Trung cấp</option>
                                    <option value="advanced" ${isEdit && cls.level === 'advanced' ? 'selected' : ''}>Nâng cao</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label required">Giáo viên</label>
                                <select id="classTeacher" class="form-control form-select" required>
                                    <option value="">-- Chọn giáo viên --</option>
                                    ${teachers.map(t => `
                                        <option value="${t.id}" ${isEdit && cls.teacherId === t.id ? 'selected' : ''}>
                                            ${escapeHtml(t.fullName)}
                                        </option>
                                    `).join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label required">Phòng học</label>
                                <select id="classRoom" class="form-control form-select" required>
                                    <option value="">-- Chọn phòng --</option>
                                    ${rooms.map(r => `
                                        <option value="${r.id}" ${isEdit && cls.roomId === r.id ? 'selected' : ''}>
                                            ${escapeHtml(r.name)} (${r.capacity} chỗ)
                                        </option>
                                    `).join('')}
                                </select>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Lịch học định kỳ -->
                    <div class="form-section">
                        <div class="form-section-title">📅 Lịch học định kỳ</div>
                        <p class="form-hint" style="margin-bottom: 16px;">Tick chọn các ngày học trong tuần và nhập giờ học (format 24h)</p>
                        
                        <div class="schedule-form" id="scheduleForm">
                            ${[2, 3, 4, 5, 6, 7, 0].map(day => {
                                const existing = existingSchedules.find(s => s.dayOfWeek === day);
                                const dayName = getDayOfWeekName(day);
                                const dayShort = getDayOfWeekShort(day);
                                
                                return `
                                    <div class="schedule-row" data-day="${day}">
                                        <label class="schedule-checkbox">
                                            <input type="checkbox" 
                                                   name="scheduleDay" 
                                                   value="${day}"
                                                   ${existing ? 'checked' : ''}
                                                   onchange="PageClasses.toggleScheduleRow(this, ${day})">
                                            <span class="schedule-day-label">${dayName}</span>
                                        </label>
                                        <div class="schedule-time-inputs ${existing ? '' : 'disabled'}">
                                            <input type="time" 
                                                   id="startTime_${day}" 
                                                   class="form-control schedule-time"
                                                   value="${existing ? existing.startTime : ''}"
                                                   ${existing ? '' : 'disabled'}>
                                            <span class="time-separator">đến</span>
                                            <input type="time" 
                                                   id="endTime_${day}" 
                                                   class="form-control schedule-time"
                                                   value="${existing ? existing.endTime : ''}"
                                                   ${existing ? '' : 'disabled'}>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                    
                    <!-- Thời gian & Học phí -->
                    <div class="form-section">
                        <div class="form-section-title">📆 Thời gian & Học phí</div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label required">Ngày bắt đầu</label>
                                <input type="date" id="classStartDate" class="form-control" 
                                       value="${isEdit ? cls.startDate : getCurrentDate()}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label">Ngày kết thúc</label>
                                <input type="date" id="classEndDate" class="form-control" 
                                       value="${isEdit && cls.endDate ? cls.endDate : ''}">
                                <div class="form-hint">Để trống nếu lớp mở liên tục</div>
                            </div>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Tổng số buổi</label>
                                <input type="number" id="classTotalSessions" class="form-control" 
                                       placeholder="8"
                                       value="${isEdit ? cls.totalSessions || '' : ''}" min="1">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Học phí/buổi</label>
                                <input type="number" id="classPricePerSession" class="form-control" 
                                       placeholder="100000"
                                       value="${isEdit ? cls.pricePerSession || '' : ''}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Số học viên tối đa</label>
                                <input type="number" id="classMaxStudents" class="form-control" 
                                       placeholder="12"
                                       value="${isEdit ? cls.maxStudents || '' : '12'}" min="1">
                            </div>
                        </div>
                    </div>
                    
                    <!-- Trạng thái & Ghi chú -->
                    <div class="form-section">
                        <div class="form-section-title">📝 Trạng thái & Ghi chú</div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Trạng thái</label>
                                <select id="classStatus" class="form-control form-select">
                                    <option value="upcoming" ${!isEdit || cls.status === 'upcoming' ? 'selected' : ''}>Sắp mở</option>
                                    <option value="active" ${isEdit && cls.status === 'active' ? 'selected' : ''}>Đang hoạt động</option>
                                    <option value="completed" ${isEdit && cls.status === 'completed' ? 'selected' : ''}>Đã kết thúc</option>
                                    <option value="cancelled" ${isEdit && cls.status === 'cancelled' ? 'selected' : ''}>Đã hủy</option>
                                </select>
                            </div>
                        </div>
                        
                        <div class="form-group">
                            <label class="form-label">Ghi chú</label>
                            <textarea id="classNotes" class="form-control" rows="2" 
                                      placeholder="Ghi chú thêm về lớp học...">${isEdit ? escapeHtml(cls.notes || '') : ''}</textarea>
                        </div>
                    </div>
                </form>
            `,
            buttons: [
                { text: '❌ Hủy', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '💾 Lưu lớp học', class: 'btn-primary', onclick: `document.getElementById('classForm').dispatchEvent(new Event('submit', {cancelable: true}))` },
            ],
        });
    },

    /**
     * Toggle enable/disable time inputs khi check/uncheck ngày
     */
    toggleScheduleRow(checkbox, day) {
        const row = checkbox.closest('.schedule-row');
        const timeInputs = row.querySelector('.schedule-time-inputs');
        const inputs = row.querySelectorAll('input[type="time"]');
        
        if (checkbox.checked) {
            timeInputs.classList.remove('disabled');
            inputs.forEach(input => {
                input.disabled = false;
                if (!input.value) {
                    // Set default time
                    if (input.id.startsWith('startTime')) {
                        input.value = '17:00';
                    } else {
                        input.value = '18:30';
                    }
                }
            });
        } else {
            timeInputs.classList.add('disabled');
            inputs.forEach(input => {
                input.disabled = true;
            });
        }
    },

    /**
     * Submit form tạo/sửa lớp học
     */
    handleSubmit(event, classId) {
        event.preventDefault();

        const subjects = DataManager.getAll(STORAGE_KEYS.subjects);
        const teachers = DataManager.getAll(STORAGE_KEYS.teachers);
        const rooms = DataManager.getAll(STORAGE_KEYS.rooms);

        const subjectId = document.getElementById('classSubject').value;
        const teacherId = document.getElementById('classTeacher').value;
        const roomId = document.getElementById('classRoom').value;

        const subject = subjects.find(s => s.id === subjectId);
        const teacher = teachers.find(t => t.id === teacherId);
        const room = rooms.find(r => r.id === roomId);

        // Lấy lịch học từ form
        const scheduleData = [];
        document.querySelectorAll('.schedule-row').forEach(row => {
            const checkbox = row.querySelector('input[type="checkbox"]');
            if (checkbox && checkbox.checked) {
                const day = parseInt(row.dataset.day);
                const startTime = document.getElementById(`startTime_${day}`).value;
                const endTime = document.getElementById(`endTime_${day}`).value;
                
                if (startTime && endTime) {
                    scheduleData.push({
                        dayOfWeek: day,
                        startTime: startTime,
                        endTime: endTime,
                    });
                }
            }
        });

        const formData = {
            code: document.getElementById('classCode').value,
            name: document.getElementById('className').value.trim(),
            subjectId: subjectId,
            subjectName: subject?.name || '',
            level: document.getElementById('classLevel').value,
            teacherId: teacherId,
            teacherName: teacher?.fullName || '',
            roomId: roomId,
            roomName: room?.name || '',
            startDate: document.getElementById('classStartDate').value,
            endDate: document.getElementById('classEndDate').value || null,
            totalSessions: parseInt(document.getElementById('classTotalSessions').value) || 0,
            completedSessions: classId ? undefined : 0, // Giữ nguyên nếu edit
            pricePerSession: parseInt(document.getElementById('classPricePerSession').value) || 0,
            maxStudents: parseInt(document.getElementById('classMaxStudents').value) || 12,
            currentStudents: classId ? undefined : 0, // Giữ nguyên nếu edit
            status: document.getElementById('classStatus').value,
            notes: document.getElementById('classNotes').value.trim(),
            // Lưu schedule vào class object (để hiển thị nhanh)
            schedule: scheduleData,
        };

        // Validate
        if (!formData.name) {
            Toast.error('Vui lòng nhập tên lớp');
            return;
        }
        if (!formData.subjectId) {
            Toast.error('Vui lòng chọn môn học');
            return;
        }
        if (!formData.teacherId) {
            Toast.error('Vui lòng chọn giáo viên');
            return;
        }
        if (!formData.roomId) {
            Toast.error('Vui lòng chọn phòng học');
            return;
        }
        if (!formData.startDate) {
            Toast.error('Vui lòng chọn ngày bắt đầu');
            return;
        }
        if (scheduleData.length === 0) {
            Toast.error('Vui lòng chọn ít nhất 1 ngày học');
            return;
        }

        // Kiểm tra xung đột lịch
        for (const sch of scheduleData) {
            // Kiểm tra giáo viên
            const teacherConflict = ClassScheduleManager.checkTeacherConflict(
                teacherId, sch.dayOfWeek, sch.startTime, sch.endTime, classId
            );
            if (teacherConflict) {
                Toast.error(teacherConflict.message);
                return;
            }

            // Kiểm tra phòng học
            const roomConflict = ClassScheduleManager.checkRoomConflict(
                roomId, sch.dayOfWeek, sch.startTime, sch.endTime, classId
            );
            if (roomConflict) {
                Toast.error(roomConflict.message);
                return;
            }
        }

        try {
            let savedClass;

            if (classId) {
                // Cập nhật
                savedClass = DataManager.update(STORAGE_KEYS.classes, classId, formData);
                Toast.success('Cập nhật lớp học thành công!');
                AuthManager.logActivity('UPDATE', `Cập nhật lớp học: ${formData.name}`);
            } else {
                // Thêm mới
                savedClass = DataManager.create(STORAGE_KEYS.classes, formData);
                classId = savedClass.id;
                Toast.success('Thêm lớp học thành công!');
                AuthManager.logActivity('CREATE', `Thêm lớp học mới: ${formData.name}`);
            }

            // Lưu lịch học vào bảng CLASS_SCHEDULE
            ClassScheduleManager.saveSchedulesForClass(classId, scheduleData);

            Modal.hide();
            UIManager.loadPage('classes');

        } catch (error) {
            console.error('Lỗi lưu lớp học:', error);
            Toast.error('Có lỗi xảy ra, vui lòng thử lại');
        }
    },

    // Xóa lớp học
    confirmDelete(classId) {
        const cls = DataManager.getById(STORAGE_KEYS.classes, classId);
        if (!cls) return;

        // Kiểm tra có học viên không
        const enrollments = DataManager.getAll(STORAGE_KEYS.enrollments);
        const classEnrollments = enrollments.filter(e => e.classId === classId && e.status === 'active');

        let message = `Bạn có chắc muốn xóa lớp học "${cls.name}"?`;
        if (classEnrollments.length > 0) {
            message += `\n\n⚠️ Lớp này có ${classEnrollments.length} học viên đang đăng ký.`;
        }
        message += '\n\nHành động này không thể hoàn tác!';

        Modal.confirm(message, () => {
            // Xóa lịch học
            ClassScheduleManager.deleteByClassId(classId);

            // Cập nhật enrollments
            classEnrollments.forEach(e => {
                DataManager.update(STORAGE_KEYS.enrollments, e.id, { status: 'cancelled' });
            });

            // Xóa lớp học
            DataManager.delete(STORAGE_KEYS.classes, classId);
            Toast.success('Đã xóa lớp học');
            AuthManager.logActivity('DELETE', `Xóa lớp học: ${cls.name}`);
            UIManager.loadPage('classes');
        });
    },

    // Export Excel
    exportExcel() {
        try {
            const classes = this.getFilteredClasses();
            const subjects = DataManager.getAll(STORAGE_KEYS.subjects);
            const teachers = DataManager.getAll(STORAGE_KEYS.teachers);
            const enrollments = DataManager.getAll(STORAGE_KEYS.enrollments);

            if (classes.length === 0) {
                Toast.warning('Không có dữ liệu để xuất');
                return;
            }

            const data = classes.map((c, index) => {
                const subject = subjects.find(s => s.id === c.subjectId);
                const teacher = teachers.find(t => t.id === c.teacherId);
                const schedules = ClassScheduleManager.getByClassId(c.id);
                const studentCount = enrollments.filter(e => e.classId === c.id && e.status === 'active').length;

                const statusLabels = {
                    'active': 'Đang hoạt động',
                    'upcoming': 'Sắp mở',
                    'completed': 'Đã kết thúc',
                    'cancelled': 'Đã hủy',
                };

                return {
                    'STT': index + 1,
                    'Mã lớp': c.code || '',
                    'Tên lớp': c.name,
                    'Môn học': subject?.name || '',
                    'Giáo viên': teacher?.fullName || '',
                    'Phòng học': c.roomName || '',
                    'Lịch học': formatScheduleDisplay(schedules),
                    'Ngày BĐ': c.startDate ? formatDate(c.startDate) : '',
                    'Ngày KT': c.endDate ? formatDate(c.endDate) : '',
                    'Số buổi': `${c.completedSessions || 0}/${c.totalSessions || 0}`,
                    'Học viên': `${studentCount}/${c.maxStudents || '∞'}`,
                    'Học phí/buổi': c.pricePerSession || 0,
                    'Trạng thái': statusLabels[c.status] || c.status,
                };
            });

            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Danh sách lớp học');

            ws['!cols'] = [
                { wch: 5 }, { wch: 10 }, { wch: 30 }, { wch: 15 },
                { wch: 20 }, { wch: 12 }, { wch: 25 }, { wch: 12 },
                { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 15 },
            ];

            XLSX.writeFile(wb, `DanhSachLopHoc_${getCurrentDate().replace(/-/g, '')}.xlsx`);

            Toast.success('Xuất Excel thành công!');
            AuthManager.logActivity('EXPORT', `Xuất Excel danh sách lớp học (${classes.length} lớp)`);

        } catch (error) {
            console.error('Lỗi xuất Excel:', error);
            Toast.error('Có lỗi xảy ra khi xuất Excel');
        }
    },
};

console.log('✅ TASK 1.2: PageClasses đã load');


// ════════════════════════════════════════════════════════════════
// TASK 1.2: MODULE CÀI ĐẶT (PageSettings)
// ════════════════════════════════════════════════════════════════

/**
 * PageSettings - Trang cài đặt hệ thống
 */
const PageSettings = {
    /**
     * Render trang Cài đặt
     */
    render(container) {
        const settings = StorageManager.get(STORAGE_KEYS.settings) || {};
        const storageInfo = StorageManager.getStorageInfo();

        container.innerHTML = `
            <div class="settings-page">
                <!-- Thông tin trung tâm -->
                <div class="settings-card">
                    <div class="settings-card-header">
                        <h3>🏫 Thông tin trung tâm</h3>
                    </div>
                    <div class="settings-card-body">
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Tên trung tâm</label>
                                <input type="text" id="settingCenterName" class="form-control" 
                                       value="${escapeHtml(settings.centerName || APP_CONFIG.centerName)}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Số điện thoại</label>
                                <input type="text" id="settingCenterPhone" class="form-control" 
                                       value="${escapeHtml(settings.centerPhone || APP_CONFIG.centerPhone)}">
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label">Email</label>
                                <input type="email" id="settingCenterEmail" class="form-control" 
                                       value="${escapeHtml(settings.centerEmail || APP_CONFIG.centerEmail)}">
                            </div>
                            <div class="form-group">
                                <label class="form-label">Địa chỉ</label>
                                <input type="text" id="settingCenterAddress" class="form-control" 
                                       value="${escapeHtml(settings.centerAddress || APP_CONFIG.centerAddress)}">
                            </div>
                        </div>
                        <button class="btn btn-primary" onclick="PageSettings.saveCenterInfo()">
                            💾 Lưu thông tin
                        </button>
                    </div>
                </div>
                
                <!-- Thông tin hệ thống -->
                <div class="settings-card">
                    <div class="settings-card-header">
                        <h3>ℹ️ Thông tin hệ thống</h3>
                    </div>
                    <div class="settings-card-body">
                        <div class="system-info-grid">
                            <div class="system-info-item">
                                <span class="info-label">Phiên bản:</span>
                                <span class="info-value">${APP_CONFIG.appVersion}</span>
                            </div>
                            <div class="system-info-item">
                                <span class="info-label">Chế độ:</span>
                                <span class="info-value">Offline</span>
                            </div>
                            <div class="system-info-item">
                                <span class="info-label">Dung lượng sử dụng:</span>
                                <span class="info-value">${storageInfo.appSizeFormatted}</span>
                            </div>
                            <div class="system-info-item">
                                <span class="info-label">Dung lượng tối đa:</span>
                                <span class="info-value">5 MB</span>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Backup & Restore -->
                <div class="settings-card">
                    <div class="settings-card-header">
                        <h3>💾 Sao lưu & Khôi phục</h3>
                    </div>
                    <div class="settings-card-body">
                        <div class="backup-actions">
                            <div class="backup-item">
                                <div class="backup-info">
                                    <h4>📤 Sao lưu dữ liệu</h4>
                                    <p>Tải xuống file backup chứa toàn bộ dữ liệu</p>
                                </div>
                                <button class="btn btn-success" onclick="PageSettings.backupData()">
                                    📥 Tải backup
                                </button>
                            </div>
                            <div class="backup-item">
                                <div class="backup-info">
                                    <h4>📥 Khôi phục dữ liệu</h4>
                                    <p>Tải lên file backup để khôi phục</p>
                                </div>
                                <input type="file" id="restoreFile" accept=".json" style="display: none;" 
                                       onchange="PageSettings.restoreData(this)">
                                <button class="btn btn-warning" onclick="document.getElementById('restoreFile').click()">
                                    📤 Chọn file
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Vùng nguy hiểm -->
                <div class="settings-card danger-zone">
                    <div class="settings-card-header">
                        <h3>⚠️ Vùng nguy hiểm</h3>
                    </div>
                    <div class="settings-card-body">
                        <div class="danger-item">
                            <div class="danger-info">
                                <h4>🗑️ Xóa dữ liệu mẫu</h4>
                                <p>Xóa tất cả dữ liệu demo, giữ lại cấu trúc hệ thống. Sử dụng khi triển khai thực tế.</p>
                            </div>
                            <button class="btn btn-danger" onclick="PageSettings.showDeleteSampleDataModal()">
                                🗑️ Xóa dữ liệu mẫu
                            </button>
                        </div>
                        <div class="danger-item">
                            <div class="danger-info">
                                <h4>🔄 Reset về dữ liệu mẫu</h4>
                                <p>Xóa toàn bộ và khôi phục về dữ liệu mẫu ban đầu.</p>
                            </div>
                            <button class="btn btn-danger" onclick="PageSettings.showResetDataModal()">
                                🔄 Reset dữ liệu
                            </button>
                        </div>
                        <div class="danger-item">
                            <div class="danger-info">
                                <h4>💥 Xóa toàn bộ dữ liệu</h4>
                                <p>Xóa hoàn toàn tất cả dữ liệu. Hành động này KHÔNG THỂ hoàn tác!</p>
                            </div>
                            <button class="btn btn-danger" onclick="PageSettings.showClearAllDataModal()">
                                💥 Xóa tất cả
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    /**
     * Lưu thông tin trung tâm
     */
    saveCenterInfo() {
        const settings = StorageManager.get(STORAGE_KEYS.settings) || {};
        
        settings.centerName = document.getElementById('settingCenterName').value.trim();
        settings.centerPhone = document.getElementById('settingCenterPhone').value.trim();
        settings.centerEmail = document.getElementById('settingCenterEmail').value.trim();
        settings.centerAddress = document.getElementById('settingCenterAddress').value.trim();
        settings.updatedAt = getCurrentDateTime();
        
        StorageManager.save(STORAGE_KEYS.settings, settings);
        
        Toast.success('Đã lưu thông tin trung tâm!');
        AuthManager.logActivity('UPDATE', 'Cập nhật thông tin trung tâm');
    },

    /**
     * Backup dữ liệu
     */
    backupData() {
        StorageManager.exportToFile();
        Toast.success('Đã tạo file backup!');
        AuthManager.logActivity('BACKUP', 'Tạo file backup dữ liệu');
    },

    /**
     * Restore dữ liệu
     */
    async restoreData(input) {
        if (!input.files || input.files.length === 0) return;

        const file = input.files[0];
        
        Modal.confirm(
            `Bạn có chắc muốn khôi phục dữ liệu từ file "${file.name}"?\n\nDữ liệu hiện tại sẽ bị ghi đè!`,
            async () => {
                try {
                    const success = await StorageManager.importFromFile(file);
                    if (success) {
                        Toast.success('Khôi phục dữ liệu thành công! Trang sẽ được tải lại...');
                        setTimeout(() => location.reload(), 1500);
                    } else {
                        Toast.error('Khôi phục thất bại');
                    }
                } catch (error) {
                    console.error('Restore error:', error);
                    Toast.error('File backup không hợp lệ');
                }
            }
        );

        // Reset input
        input.value = '';
    },

    /**
     * Modal xóa dữ liệu mẫu
     */
    showDeleteSampleDataModal() {
        Modal.show({
            title: '⚠️ Xóa dữ liệu mẫu',
            content: `
                <div style="text-align: center; padding: 20px;">
                    <div style="font-size: 48px; margin-bottom: 16px;">🗑️</div>
                    <p style="font-size: 16px; margin-bottom: 20px;">
                        Bạn có chắc muốn xóa tất cả dữ liệu mẫu?
                    </p>
                    <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 12px; text-align: left;">
                        <p style="font-size: 14px; color: #b91c1c; margin: 0;">
                            <strong>Sẽ bị xóa:</strong>
                        </p>
                        <ul style="margin: 8px 0 0 20px; font-size: 13px; color: #b91c1c;">
                            <li>Tất cả học viên mẫu</li>
                            <li>Tất cả phụ huynh mẫu</li>
                            <li>Tất cả giáo viên mẫu</li>
                            <li>Tất cả lớp học và lịch học mẫu</li>
                            <li>Tất cả điểm danh, học phí mẫu</li>
                        </ul>
                        <p style="font-size: 13px; color: #059669; margin: 12px 0 0 0;">
                            <strong>✓ Giữ lại:</strong> Tài khoản admin, cài đặt hệ thống, danh sách môn học & phòng học
                        </p>
                    </div>
                </div>
            `,
            buttons: [
                { text: 'Hủy', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '🗑️ Xóa dữ liệu mẫu', class: 'btn-danger', onclick: 'PageSettings.deleteSampleData()' },
            ],
        });
    },

    /**
     * Thực hiện xóa dữ liệu mẫu
     */
    deleteSampleData() {
        // Xóa các bảng dữ liệu mẫu
        const tablesToClear = [
            STORAGE_KEYS.students,
            STORAGE_KEYS.parents,
            STORAGE_KEYS.teachers,
            STORAGE_KEYS.classes,
            STORAGE_KEYS.classSchedules,
            STORAGE_KEYS.enrollments,
            STORAGE_KEYS.sessions,
            STORAGE_KEYS.attendance,
            STORAGE_KEYS.makeupRequests,
            STORAGE_KEYS.tuitions,
            STORAGE_KEYS.payments,
            STORAGE_KEYS.evaluations,
            STORAGE_KEYS.messages,
        ];

        tablesToClear.forEach(table => {
            StorageManager.save(table, []);
        });

        // Giữ lại admin user, xóa các user khác
        const users = DataManager.getAll(STORAGE_KEYS.users);
        const adminUser = users.find(u => u.role === 'admin');
        if (adminUser) {
            StorageManager.save(STORAGE_KEYS.users, [adminUser]);
        }

        Modal.hide();
        Toast.success('Đã xóa dữ liệu mẫu! Trang sẽ được tải lại...');
        AuthManager.logActivity('DELETE', 'Xóa toàn bộ dữ liệu mẫu');
        
        setTimeout(() => location.reload(), 1500);
    },

    /**
     * Modal reset về dữ liệu mẫu
     */
    showResetDataModal() {
        Modal.confirm(
            'Bạn có chắc muốn RESET về dữ liệu mẫu ban đầu?\n\nTất cả dữ liệu hiện tại sẽ bị xóa và thay thế bằng dữ liệu mẫu!',
            async () => {
                await resetToSampleData();
            }
        );
    },

    /**
     * Modal xóa toàn bộ dữ liệu
     */
    showClearAllDataModal() {
        Modal.show({
            title: '💥 Xóa toàn bộ dữ liệu',
            content: `
                <div style="text-align: center; padding: 20px;">
                    <div style="font-size: 48px; margin-bottom: 16px;">💥</div>
                    <p style="font-size: 16px; margin-bottom: 12px; color: #b91c1c; font-weight: 600;">
                        CẢNH BÁO: Hành động này KHÔNG THỂ hoàn tác!
                    </p>
                    <p style="font-size: 14px; margin-bottom: 20px;">
                        Toàn bộ dữ liệu sẽ bị xóa vĩnh viễn, bao gồm cả tài khoản admin.
                    </p>
                    <div class="form-group">
                        <label class="form-label">Nhập <strong>XOA TAT CA</strong> để xác nhận:</label>
                        <input type="text" id="confirmDeleteText" class="form-control" placeholder="XOA TAT CA">
                    </div>
                </div>
            `,
            buttons: [
                { text: 'Hủy', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '💥 XÓA TẤT CẢ', class: 'btn-danger', onclick: 'PageSettings.executeClearAll()' },
            ],
        });
    },

    /**
     * Thực hiện xóa toàn bộ
     */
    executeClearAll() {
        const confirmText = document.getElementById('confirmDeleteText').value;
        
        if (confirmText !== 'XOA TAT CA') {
            Toast.error('Vui lòng nhập đúng "XOA TAT CA" để xác nhận');
            return;
        }

        Modal.hide();
        clearAllSampleData();
    },
};

console.log('✅ TASK 1.2: PageSettings đã load');


// ════════════════════════════════════════════════════════════════
// TASK 1.7: MODULE QUẢN LÝ MÔN HỌC
// ════════════════════════════════════════════════════════════════

/**
 * PageSubjects - Trang quản lý môn học
 */
const PageSubjects = {
    searchText: '',

    /**
     * Render trang Môn học
     */
    render(container) {
        const subjects = this.getFilteredSubjects();
        const classes = DataManager.getAll(STORAGE_KEYS.classes);

        container.innerHTML = `
            <!-- Header -->
            <div class="page-header-simple">
                <div class="header-left">
                    <h2>📚 Quản lý Môn học</h2>
                    <p class="header-subtitle">Tổng cộng ${subjects.length} môn học</p>
                </div>
                <div class="header-right">
                    <button class="btn btn-primary" onclick="PageSubjects.showAddModal()">
                        ➕ Thêm môn học
                    </button>
                </div>
            </div>
            
            <!-- Toolbar -->
            <div class="page-toolbar">
                <div class="toolbar-search">
                    <span class="search-icon">🔍</span>
                    <input type="text" 
                           id="subjectSearch" 
                           placeholder="Tìm kiếm môn học..."
                           value="${escapeHtml(this.searchText)}"
                           onkeyup="PageSubjects.handleSearch(event)">
                </div>
            </div>
            
            <!-- Table -->
            <div class="card">
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th style="width: 80px;">MÃ</th>
                                <th>TÊN MÔN HỌC</th>
                                <th style="width: 80px;">MÀU</th>
                                <th style="width: 120px;">GIÁ/BUỔI</th>
                                <th style="width: 100px;">THỜI LƯỢNG</th>
                                <th style="width: 100px;">SỐ LỚP</th>
                                <th style="width: 100px;">TRẠNG THÁI</th>
                                <th style="width: 120px;">THAO TÁC</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${subjects.length > 0 ? subjects.map(subject => {
                                const classCount = classes.filter(c => c.subjectId === subject.id).length;
                                return this.renderSubjectRow(subject, classCount);
                            }).join('') : `
                                <tr>
                                    <td colspan="8" class="text-center" style="padding: 40px;">
                                        <div class="empty-state">
                                            <div class="empty-state-icon">📚</div>
                                            <h3>Chưa có môn học nào</h3>
                                            <button class="btn btn-primary" onclick="PageSubjects.showAddModal()">
                                                ➕ Thêm môn học đầu tiên
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            `}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    /**
     * Lấy danh sách đã lọc
     */
    getFilteredSubjects() {
        let subjects = DataManager.getAll(STORAGE_KEYS.subjects);

        if (this.searchText) {
            const search = this.searchText.toLowerCase();
            subjects = subjects.filter(s =>
                s.name.toLowerCase().includes(search) ||
                (s.code && s.code.toLowerCase().includes(search))
            );
        }

        return subjects;
    },

    /**
     * Render 1 dòng môn học
     */
    renderSubjectRow(subject, classCount) {
        const statusBadge = subject.status === 'active' 
            ? '<span class="status-badge active">Hoạt động</span>'
            : '<span class="status-badge suspended">Tạm ngưng</span>';

        return `
            <tr>
                <td><span class="code-badge">${escapeHtml(subject.code || '')}</span></td>
                <td>
                    <div class="subject-name-cell">
                        <span class="subject-icon" style="background: ${subject.color}20; color: ${subject.color};">
                            ${this.getSubjectIcon(subject.name)}
                        </span>
                        <div>
                            <div class="subject-name">${escapeHtml(subject.name)}</div>
                            <div class="subject-desc">${escapeHtml(subject.description || '').substring(0, 50)}${subject.description?.length > 50 ? '...' : ''}</div>
                        </div>
                    </div>
                </td>
                <td>
                    <span class="color-preview" style="background: ${subject.color};"></span>
                </td>
                <td><strong>${formatCurrency(subject.pricePerSession || 0)}</strong></td>
                <td>${subject.sessionDuration || 90} phút</td>
                <td><span class="class-count-badge">${classCount} lớp</span></td>
                <td>${statusBadge}</td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn edit" title="Sửa" onclick="PageSubjects.showEditModal('${subject.id}')">✏️</button>
                        <button class="action-btn delete" title="Xóa" onclick="PageSubjects.confirmDelete('${subject.id}')">🗑️</button>
                    </div>
                </td>
            </tr>
        `;
    },

    /**
     * Lấy icon theo tên môn
     */
    getSubjectIcon(name) {
        const n = (name || '').toLowerCase();
        if (n.includes('cờ')) return '♟️';
        if (n.includes('mỹ') || n.includes('vẽ')) return '🎨';
        if (n.includes('toán')) return '🔢';
        if (n.includes('anh') || n.includes('english')) return '🔤';
        if (n.includes('nhảy') || n.includes('dance')) return '💃';
        if (n.includes('chữ') || n.includes('viết')) return '✍️';
        if (n.includes('tiền') || n.includes('tiểu')) return '💒';
        return '📚';
    },

    /**
     * Tìm kiếm
     */
    handleSearch: debounce(function(event) {
        PageSubjects.searchText = event.target.value;
        UIManager.loadPage('subjects');
    }, 300),

    /**
     * Modal Thêm
     */
    showAddModal() {
        this.showSubjectForm(null);
    },

    /**
     * Modal Sửa
     */
    showEditModal(subjectId) {
        const subject = DataManager.getById(STORAGE_KEYS.subjects, subjectId);
        if (!subject) {
            Toast.error('Không tìm thấy môn học');
            return;
        }
        this.showSubjectForm(subject);
    },

    /**
     * Form Thêm/Sửa
     */
    showSubjectForm(subject = null) {
        const isEdit = subject !== null;
        const title = isEdit ? '✏️ Chỉnh sửa môn học' : '➕ Thêm môn học mới';
        const newCode = isEdit ? subject.code : DataManager.getNextId(STORAGE_KEYS.subjects, 'MH');

        // Màu sắc gợi ý
        const suggestedColors = [
            '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6',
            '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'
        ];

        Modal.show({
            title: title,
            content: `
                <form id="subjectForm" onsubmit="PageSubjects.handleSubmit(event, ${isEdit ? `'${subject.id}'` : 'null'})">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Mã môn học</label>
                            <input type="text" id="subjectCode" class="form-control" 
                                   value="${escapeHtml(newCode)}" readonly style="background: #f8fafc;">
                        </div>
                        <div class="form-group">
                            <label class="form-label required">Tên môn học</label>
                            <input type="text" id="subjectName" class="form-control" 
                                   placeholder="VD: Cờ vua, Mỹ thuật..."
                                   value="${isEdit ? escapeHtml(subject.name) : ''}" required>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Mô tả</label>
                        <textarea id="subjectDesc" class="form-control" rows="2" 
                                  placeholder="Mô tả ngắn về môn học...">${isEdit ? escapeHtml(subject.description || '') : ''}</textarea>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Màu đại diện</label>
                        <div class="color-picker-wrapper">
                            <input type="color" id="subjectColor" class="color-input" 
                                   value="${isEdit ? subject.color : '#3b82f6'}">
                            <div class="color-suggestions">
                                ${suggestedColors.map(c => `
                                    <span class="color-option" style="background: ${c};" 
                                          onclick="document.getElementById('subjectColor').value='${c}'"></span>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label required">Giá/buổi (VNĐ)</label>
                            <input type="number" id="subjectPrice" class="form-control" 
                                   placeholder="80000"
                                   value="${isEdit ? subject.pricePerSession : ''}" min="0" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Thời lượng (phút)</label>
                            <input type="number" id="subjectDuration" class="form-control" 
                                   value="${isEdit ? subject.sessionDuration : 90}" min="30">
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Trạng thái</label>
                        <select id="subjectStatus" class="form-control form-select">
                            <option value="active" ${!isEdit || subject.status === 'active' ? 'selected' : ''}>Hoạt động</option>
                            <option value="inactive" ${isEdit && subject.status === 'inactive' ? 'selected' : ''}>Tạm ngưng</option>
                        </select>
                    </div>
                </form>
            `,
            buttons: [
                { text: '❌ Hủy', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '💾 Lưu', class: 'btn-primary', onclick: `document.getElementById('subjectForm').dispatchEvent(new Event('submit', {cancelable: true}))` },
            ],
        });
    },

    /**
     * Submit form
     */
    handleSubmit(event, subjectId) {
        event.preventDefault();

        const formData = {
            code: document.getElementById('subjectCode').value,
            name: document.getElementById('subjectName').value.trim(),
            description: document.getElementById('subjectDesc').value.trim(),
            color: document.getElementById('subjectColor').value,
            pricePerSession: parseInt(document.getElementById('subjectPrice').value) || 0,
            sessionDuration: parseInt(document.getElementById('subjectDuration').value) || 90,
            status: document.getElementById('subjectStatus').value,
        };

        if (!formData.name) {
            Toast.error('Vui lòng nhập tên môn học');
            return;
        }

        try {
            if (subjectId) {
                DataManager.update(STORAGE_KEYS.subjects, subjectId, formData);
                Toast.success('Cập nhật môn học thành công!');
                AuthManager.logActivity('UPDATE', `Cập nhật môn học: ${formData.name}`);
            } else {
                DataManager.create(STORAGE_KEYS.subjects, formData);
                Toast.success('Thêm môn học thành công!');
                AuthManager.logActivity('CREATE', `Thêm môn học: ${formData.name}`);
            }

            Modal.hide();
            UIManager.loadPage('subjects');
        } catch (error) {
            console.error('Lỗi:', error);
            Toast.error('Có lỗi xảy ra');
        }
    },

    /**
     * Xóa môn học
     */
    confirmDelete(subjectId) {
        const subject = DataManager.getById(STORAGE_KEYS.subjects, subjectId);
        if (!subject) return;

        const classes = DataManager.getAll(STORAGE_KEYS.classes).filter(c => c.subjectId === subjectId);

        let message = `Bạn có chắc muốn xóa môn "${subject.name}"?`;
        if (classes.length > 0) {
            message += `\n\n⚠️ Có ${classes.length} lớp đang sử dụng môn học này!`;
        }

        Modal.confirm(message, () => {
            DataManager.delete(STORAGE_KEYS.subjects, subjectId);
            Toast.success('Đã xóa môn học');
            AuthManager.logActivity('DELETE', `Xóa môn học: ${subject.name}`);
            UIManager.loadPage('subjects');
        });
    },
};

console.log('✅ TASK 1.7: Module Môn học đã load');

// ════════════════════════════════════════════════════════════════
// TASK 1.8: MODULE QUẢN LÝ PHÒNG HỌC
// ════════════════════════════════════════════════════════════════

/**
 * PageRooms - Trang quản lý phòng học
 */
const PageRooms = {
    searchText: '',

    /**
     * Render trang Phòng học
     */
    render(container) {
        const rooms = this.getFilteredRooms();
        const classes = DataManager.getAll(STORAGE_KEYS.classes);

        // Tính tổng sức chứa
        const totalCapacity = rooms.reduce((sum, r) => sum + (r.capacity || 0), 0);
        const activeRooms = rooms.filter(r => r.status === 'active').length;

        container.innerHTML = `
            <!-- Header -->
            <div class="page-header-simple">
                <div class="header-left">
                    <h2>🏠 Quản lý Phòng học</h2>
                    <p class="header-subtitle">${rooms.length} phòng • Tổng sức chứa: ${totalCapacity} chỗ</p>
                </div>
                <div class="header-right">
                    <button class="btn btn-primary" onclick="PageRooms.showAddModal()">
                        ➕ Thêm phòng học
                    </button>
                </div>
            </div>
            
            <!-- Stats mini -->
            <div class="mini-stats">
                <div class="mini-stat">
                    <span class="mini-stat-value">${rooms.length}</span>
                    <span class="mini-stat-label">Tổng phòng</span>
                </div>
                <div class="mini-stat">
                    <span class="mini-stat-value green">${activeRooms}</span>
                    <span class="mini-stat-label">Đang hoạt động</span>
                </div>
                <div class="mini-stat">
                    <span class="mini-stat-value">${totalCapacity}</span>
                    <span class="mini-stat-label">Tổng sức chứa</span>
                </div>
            </div>
            
            <!-- Toolbar -->
            <div class="page-toolbar">
                <div class="toolbar-search">
                    <span class="search-icon">🔍</span>
                    <input type="text" 
                           id="roomSearch" 
                           placeholder="Tìm kiếm phòng học..."
                           value="${escapeHtml(this.searchText)}"
                           onkeyup="PageRooms.handleSearch(event)">
                </div>
            </div>
            
            <!-- Room Cards -->
            <div class="room-cards-grid">
                ${rooms.length > 0 ? rooms.map(room => {
                    const roomClasses = classes.filter(c => c.roomId === room.id && c.status === 'active');
                    return this.renderRoomCard(room, roomClasses);
                }).join('') : `
                    <div class="empty-state" style="grid-column: 1 / -1;">
                        <div class="empty-state-icon">🏠</div>
                        <h3>Chưa có phòng học nào</h3>
                        <button class="btn btn-primary" onclick="PageRooms.showAddModal()">
                            ➕ Thêm phòng học đầu tiên
                        </button>
                    </div>
                `}
            </div>
        `;
    },

    /**
     * Lấy danh sách đã lọc
     */
    getFilteredRooms() {
        let rooms = DataManager.getAll(STORAGE_KEYS.rooms);

        if (this.searchText) {
            const search = this.searchText.toLowerCase();
            rooms = rooms.filter(r =>
                r.name.toLowerCase().includes(search) ||
                (r.code && r.code.toLowerCase().includes(search))
            );
        }

        return rooms;
    },

    /**
     * Render 1 card phòng học
     */
    renderRoomCard(room, roomClasses) {
        const statusClass = room.status === 'active' ? 'active' : 'inactive';
        const statusText = room.status === 'active' ? 'Hoạt động' : 'Tạm ngưng';
        
        // Thiết bị
        const equipment = room.equipment || [];
        const equipmentHtml = equipment.length > 0 
            ? equipment.map(e => `<span class="equipment-tag">${escapeHtml(e)}</span>`).join('')
            : '<span class="no-equipment">Chưa có thiết bị</span>';

        return `
            <div class="room-card ${statusClass}">
                <div class="room-card-header">
                    <div class="room-icon">🏠</div>
                    <div class="room-info">
                        <h3>${escapeHtml(room.name)}</h3>
                        <span class="room-code">${escapeHtml(room.code || '')}</span>
                    </div>
                    <span class="room-status ${statusClass}">${statusText}</span>
                </div>
                
                <div class="room-card-body">
                    <div class="room-stat">
                        <span class="stat-icon">👥</span>
                        <span class="stat-label">Sức chứa:</span>
                        <span class="stat-value">${room.capacity || 0} chỗ</span>
                    </div>
                    
                    <div class="room-stat">
                        <span class="stat-icon">📚</span>
                        <span class="stat-label">Đang sử dụng:</span>
                        <span class="stat-value">${roomClasses.length} lớp</span>
                    </div>
                    
                    <div class="room-equipment">
                        <span class="equipment-label">🔧 Thiết bị:</span>
                        <div class="equipment-list">
                            ${equipmentHtml}
                        </div>
                    </div>
                    
                    ${room.notes ? `
                        <div class="room-notes">
                            <span>📝</span> ${escapeHtml(room.notes)}
                        </div>
                    ` : ''}
                </div>
                
                <div class="room-card-footer">
                    <button class="btn btn-outline btn-sm" onclick="PageRooms.showEditModal('${room.id}')">
                        ✏️ Sửa
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="PageRooms.confirmDelete('${room.id}')">
                        🗑️ Xóa
                    </button>
                </div>
            </div>
        `;
    },

    /**
     * Tìm kiếm
     */
    handleSearch: debounce(function(event) {
        PageRooms.searchText = event.target.value;
        UIManager.loadPage('rooms');
    }, 300),

    /**
     * Modal Thêm
     */
    showAddModal() {
        this.showRoomForm(null);
    },

    /**
     * Modal Sửa
     */
    showEditModal(roomId) {
        const room = DataManager.getById(STORAGE_KEYS.rooms, roomId);
        if (!room) {
            Toast.error('Không tìm thấy phòng học');
            return;
        }
        this.showRoomForm(room);
    },

    /**
     * Form Thêm/Sửa
     */
    showRoomForm(room = null) {
        const isEdit = room !== null;
        const title = isEdit ? '✏️ Chỉnh sửa phòng học' : '➕ Thêm phòng học mới';
        const newCode = isEdit ? room.code : DataManager.getNextId(STORAGE_KEYS.rooms, 'PH');

        // Thiết bị gợi ý
        const suggestedEquipment = [
            'Bảng trắng', 'Máy chiếu', 'Điều hòa', 'Quạt', 
            'Bàn ghế', 'Tivi', 'Loa', 'Micro', 'Đèn LED'
        ];

        const currentEquipment = room?.equipment || [];

        Modal.show({
            title: title,
            content: `
                <form id="roomForm" onsubmit="PageRooms.handleSubmit(event, ${isEdit ? `'${room.id}'` : 'null'})">
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Mã phòng</label>
                            <input type="text" id="roomCode" class="form-control" 
                                   value="${escapeHtml(newCode)}" readonly style="background: #f8fafc;">
                        </div>
                        <div class="form-group">
                            <label class="form-label required">Tên phòng</label>
                            <input type="text" id="roomName" class="form-control" 
                                   placeholder="VD: Phòng 101, Phòng VIP..."
                                   value="${isEdit ? escapeHtml(room.name) : ''}" required>
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label required">Sức chứa (số chỗ)</label>
                            <input type="number" id="roomCapacity" class="form-control" 
                                   placeholder="12"
                                   value="${isEdit ? room.capacity : ''}" min="1" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Trạng thái</label>
                            <select id="roomStatus" class="form-control form-select">
                                <option value="active" ${!isEdit || room.status === 'active' ? 'selected' : ''}>Hoạt động</option>
                                <option value="inactive" ${isEdit && room.status === 'inactive' ? 'selected' : ''}>Tạm ngưng</option>
                            </select>
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Thiết bị</label>
                        <div class="equipment-checkboxes">
                            ${suggestedEquipment.map(e => `
                                <label class="checkbox-item-simple">
                                    <input type="checkbox" name="roomEquipment" value="${e}"
                                           ${currentEquipment.includes(e) ? 'checked' : ''}>
                                    <span>${e}</span>
                                </label>
                            `).join('')}
                        </div>
                        <input type="text" id="roomEquipmentOther" class="form-control mt-2" 
                               placeholder="Thiết bị khác (cách nhau bởi dấu phẩy)">
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Ghi chú</label>
                        <textarea id="roomNotes" class="form-control" rows="2" 
                                  placeholder="Ghi chú về phòng học...">${isEdit ? escapeHtml(room.notes || '') : ''}</textarea>
                    </div>
                </form>
            `,
            buttons: [
                { text: '❌ Hủy', class: 'btn-secondary', onclick: 'Modal.hide()' },
                { text: '💾 Lưu', class: 'btn-primary', onclick: `document.getElementById('roomForm').dispatchEvent(new Event('submit', {cancelable: true}))` },
            ],
        });
    },

    /**
     * Submit form
     */
    handleSubmit(event, roomId) {
        event.preventDefault();

        // Lấy thiết bị được chọn
        const equipment = [];
        document.querySelectorAll('input[name="roomEquipment"]:checked').forEach(cb => {
            equipment.push(cb.value);
        });

        // Thêm thiết bị khác
        const otherEquipment = document.getElementById('roomEquipmentOther').value;
        if (otherEquipment) {
            otherEquipment.split(',').forEach(e => {
                const trimmed = e.trim();
                if (trimmed && !equipment.includes(trimmed)) {
                    equipment.push(trimmed);
                }
            });
        }

        const formData = {
            code: document.getElementById('roomCode').value,
            name: document.getElementById('roomName').value.trim(),
            capacity: parseInt(document.getElementById('roomCapacity').value) || 0,
            equipment: equipment,
            status: document.getElementById('roomStatus').value,
            notes: document.getElementById('roomNotes').value.trim(),
        };

        if (!formData.name) {
            Toast.error('Vui lòng nhập tên phòng');
            return;
        }
        if (!formData.capacity) {
            Toast.error('Vui lòng nhập sức chứa');
            return;
        }

        try {
            if (roomId) {
                DataManager.update(STORAGE_KEYS.rooms, roomId, formData);
                Toast.success('Cập nhật phòng học thành công!');
                AuthManager.logActivity('UPDATE', `Cập nhật phòng: ${formData.name}`);
            } else {
                DataManager.create(STORAGE_KEYS.rooms, formData);
                Toast.success('Thêm phòng học thành công!');
                AuthManager.logActivity('CREATE', `Thêm phòng: ${formData.name}`);
            }

            Modal.hide();
            UIManager.loadPage('rooms');
        } catch (error) {
            console.error('Lỗi:', error);
            Toast.error('Có lỗi xảy ra');
        }
    },

    /**
     * Xóa phòng học
     */
    confirmDelete(roomId) {
        const room = DataManager.getById(STORAGE_KEYS.rooms, roomId);
        if (!room) return;

        const classes = DataManager.getAll(STORAGE_KEYS.classes).filter(c => c.roomId === roomId);

        let message = `Bạn có chắc muốn xóa phòng "${room.name}"?`;
        if (classes.length > 0) {
            message += `\n\n⚠️ Có ${classes.length} lớp đang sử dụng phòng này!`;
        }

        Modal.confirm(message, () => {
            DataManager.delete(STORAGE_KEYS.rooms, roomId);
            Toast.success('Đã xóa phòng học');
            AuthManager.logActivity('DELETE', `Xóa phòng: ${room.name}`);
            UIManager.loadPage('rooms');
        });
    },
};

console.log('✅ TASK 1.8: Module Phòng học đã load');



// ─────────────────────────────────────────────────────────────
// KHỞI ĐỘNG KHI TRANG LOAD XONG
// ─────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', initializeApp);

console.log('✅ PHẦN 8: Khởi động hệ thống đã load');
console.log('═'.repeat(50));
console.log('🎉 FILE app.js ĐÃ LOAD HOÀN TẤT!');
console.log('═'.repeat(50));
