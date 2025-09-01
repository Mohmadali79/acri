<?php
// نظام الأرشفة الإلكترونية - ملف الإعدادات

// إعدادات قاعدة البيانات
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'archive_system');

// إعدادات الملفات
define('UPLOAD_DIR', __DIR__ . '/../uploads/');
define('MAX_FILE_SIZE', 50 * 1024 * 1024); // 50 ميجابايت
define('ALLOWED_EXTENSIONS', ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'jpg', 'jpeg', 'png', 'gif']);

// إعدادات الأمان
define('SECRET_KEY', 'your-secret-key-here');

// دوال مساعدة
function connectDB() {
    try {
        $pdo = new PDO(
            "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
            DB_USER,
            DB_PASS,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4"
            ]
        );
        return $pdo;
    } catch (PDOException $e) {
        die(json_encode(['success' => false, 'message' => 'خطأ في الاتصال بقاعدة البيانات']));
    }
}

// إنشاء اتصال قاعدة البيانات العام
try {
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4",
        DB_USER,
        DB_PASS,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4"
        ]
    );
} catch (PDOException $e) {
    // في حالة عدم وجود قاعدة البيانات، سيتم إنشاؤها
    $pdo = null;
}

function sanitizeInput($input) {
    return htmlspecialchars(trim($input), ENT_QUOTES, 'UTF-8');
}

function generateResponse($success, $message, $data = null) {
    $response = ['success' => $success, 'message' => $message];
    if ($data !== null) {
        $response['data'] = $data;
    }
    return json_encode($response, JSON_UNESCAPED_UNICODE);
}

function validateFile($file) {
    // التحقق من وجود الملف
    if (!isset($file)) {
        return 'لم يتم اختيار ملف';
    }

    // التحقق من أخطاء الرفع
    switch ($file['error']) {
        case UPLOAD_ERR_OK:
            break;
        case UPLOAD_ERR_NO_FILE:
            return 'لم يتم اختيار ملف';
        case UPLOAD_ERR_INI_SIZE:
        case UPLOAD_ERR_FORM_SIZE:
            return 'حجم الملف كبير جداً';
        case UPLOAD_ERR_PARTIAL:
            return 'تم رفع الملف جزئياً فقط';
        case UPLOAD_ERR_NO_TMP_DIR:
            return 'مجلد الملفات المؤقتة غير موجود';
        case UPLOAD_ERR_CANT_WRITE:
            return 'فشل في كتابة الملف على القرص';
        case UPLOAD_ERR_EXTENSION:
            return 'امتداد PHP أوقف رفع الملف';
        default:
            return 'خطأ غير معروف في رفع الملف';
    }

    // التحقق من حجم الملف
    if ($file['size'] > MAX_FILE_SIZE) {
        return 'حجم الملف كبير جداً. الحد الأقصى: ' . (MAX_FILE_SIZE / 1024 / 1024) . ' ميجابايت';
    }

    // التحقق من أن الملف ليس فارغاً
    if ($file['size'] == 0) {
        return 'الملف فارغ';
    }

    // التحقق من نوع الملف
    $fileExtension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    if (!in_array($fileExtension, ALLOWED_EXTENSIONS)) {
        return 'نوع الملف غير مدعوم. الأنواع المدعومة: ' . implode(', ', ALLOWED_EXTENSIONS);
    }

    // التحقق من وجود الملف المؤقت
    if (!file_exists($file['tmp_name'])) {
        return 'الملف المؤقت غير موجود';
    }

    return true;
}

function createUploadDirectory() {
    if (!file_exists(UPLOAD_DIR)) {
        mkdir(UPLOAD_DIR, 0777, true);
    }
}

// إنشاء مجلد رفع الملفات
createUploadDirectory();
