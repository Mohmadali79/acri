<?php
// نظام الأرشفة الإلكترونية - معالج رفع الملفات

require_once 'config.php';

// بدء الجلسة للحصول على معرف المستخدم
session_start();

header('Content-Type: application/json; charset=utf-8');

// التحقق من طريقة الطلب
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    die(generateResponse(false, 'طريقة طلب غير صحيحة'));
}

// التحقق من البيانات المطلوبة
if (!isset($_POST['title']) || !isset($_POST['category']) || !isset($_FILES['file'])) {
    die(generateResponse(false, 'البيانات المطلوبة غير مكتملة'));
}

$title = sanitizeInput($_POST['title']);
$category = sanitizeInput($_POST['category']);
$description = isset($_POST['description']) ? sanitizeInput($_POST['description']) : '';

// التحقق من طول وصف المستند (يجب أن يكون قصيراً - أقل من 100 حرف)
if (strlen($description) > 100) {
    die(generateResponse(false, 'وصف المستند يجب أن يكون قصيراً (أقل من 100 حرف). الطول الحالي: ' . strlen($description) . ' حرف'));
}
$file = $_FILES['file'];

// تسجيل معلومات الملف للتشخيص
error_log('Upload file info: ' . print_r([
    'name' => $file['name'] ?? 'not set',
    'type' => $file['type'] ?? 'not set',
    'size' => $file['size'] ?? 'not set',
    'error' => $file['error'] ?? 'not set',
    'tmp_name' => $file['tmp_name'] ?? 'not set'
], true));

// التحقق من صحة البيانات
if (empty($title) || empty($category)) {
    die(generateResponse(false, 'يرجى ملء جميع الحقول المطلوبة'));
}

// التحقق من صحة الملف
$fileValidation = validateFile($file);
if ($fileValidation !== true) {
    die(generateResponse(false, $fileValidation));
}

try {
    $pdo = connectDB();

    // إنشاء اسم فريد للملف
    $fileExtension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    $uniqueFileName = uniqid() . '_' . time() . '.' . $fileExtension;
    $filePath = UPLOAD_DIR . $uniqueFileName;

    // التحقق من وجود مجلد الرفع وإنشاؤه إذا لم يكن موجوداً
    if (!file_exists(UPLOAD_DIR)) {
        if (!mkdir(UPLOAD_DIR, 0777, true)) {
            die(generateResponse(false, 'فشل في إنشاء مجلد الرفع'));
        }
    }

    // التحقق من صلاحيات الكتابة
    if (!is_writable(UPLOAD_DIR)) {
        die(generateResponse(false, 'مجلد الرفع غير قابل للكتابة'));
    }

    // رفع الملف
    if (!move_uploaded_file($file['tmp_name'], $filePath)) {
        $error = error_get_last();
        error_log('Move uploaded file failed: ' . print_r([
            'source' => $file['tmp_name'],
            'destination' => $filePath,
            'source_exists' => file_exists($file['tmp_name']),
            'destination_dir_exists' => file_exists(dirname($filePath)),
            'destination_dir_writable' => is_writable(dirname($filePath)),
            'last_error' => $error
        ], true));
        die(generateResponse(false, 'فشل في رفع الملف إلى الخادم'));
    }

    // الحصول على معرف المستخدم الحالي (إذا كان متاحاً)
    $uploadedBy = isset($_SESSION['user_id']) ? $_SESSION['user_id'] : null;

    // حفظ معلومات الملف في قاعدة البيانات
    $stmt = $pdo->prepare("
        INSERT INTO documents (title, description, category, file_name, file_path, file_size, file_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ");

    $stmt->execute([
        $title,
        $description,
        $category,
        $file['name'],
        $filePath,
        $file['size'],
        $fileExtension
    ]);

    // الحصول على معرف السجل المضاف
    $documentId = $pdo->lastInsertId();

    echo generateResponse(true, 'تم رفع المستند بنجاح', [
        'id' => $documentId,
        'title' => $title,
        'category' => $category,
        'file_name' => $file['name'],
        'file_size' => $file['size']
    ]);

} catch (PDOException $e) {
    // حذف الملف المرفوع في حالة فشل قاعدة البيانات
    if (isset($filePath) && file_exists($filePath)) {
        unlink($filePath);
    }

    error_log('Upload error: ' . $e->getMessage());
    echo generateResponse(false, 'حدث خطأ أثناء حفظ المستند');
} catch (Exception $e) {
    // حذف الملف المرفوع في حالة فشل عام
    if (isset($filePath) && file_exists($filePath)) {
        unlink($filePath);
    }

    error_log('General upload error: ' . $e->getMessage());
    echo generateResponse(false, 'حدث خطأ غير متوقع');
}
