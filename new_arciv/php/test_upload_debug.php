<?php
// اختبار رفع المستندات - للتشخيص والاختبار
require_once 'config.php';

header('Content-Type: application/json; charset=utf-8');

// اختبار الاتصال بقاعدة البيانات
function testDatabaseConnection() {
    try {
        $pdo = connectDB();
        return ['success' => true, 'message' => 'تم الاتصال بقاعدة البيانات بنجاح'];
    } catch (Exception $e) {
        return ['success' => false, 'message' => 'خطأ في الاتصال بقاعدة البيانات: ' . $e->getMessage()];
    }
}

// اختبار وجود جدول المستندات
function testDocumentsTable() {
    try {
        $pdo = connectDB();
        $stmt = $pdo->query("SHOW TABLES LIKE 'documents'");
        $tableExists = $stmt->rowCount() > 0;

        if ($tableExists) {
            // اختبار هيكل الجدول
            $stmt = $pdo->query("DESCRIBE documents");
            $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
            return [
                'success' => true,
                'message' => 'جدول المستندات موجود',
                'columns' => array_column($columns, 'Field')
            ];
        } else {
            return ['success' => false, 'message' => 'جدول المستندات غير موجود'];
        }
    } catch (Exception $e) {
        return ['success' => false, 'message' => 'خطأ في فحص جدول المستندات: ' . $e->getMessage()];
    }
}

// اختبار مجلد الرفع
function testUploadDirectory() {
    $uploadDir = UPLOAD_DIR;

    $tests = [
        'exists' => file_exists($uploadDir),
        'is_dir' => is_dir($uploadDir),
        'readable' => is_readable($uploadDir),
        'writable' => is_writable($uploadDir),
        'path' => $uploadDir
    ];

    if (!$tests['exists']) {
        // محاولة إنشاء المجلد
        if (mkdir($uploadDir, 0777, true)) {
            $tests['created'] = true;
            $tests['writable'] = is_writable($uploadDir);
        } else {
            $tests['created'] = false;
        }
    }

    return $tests;
}

// اختبار رفع ملف وهمي
function testFileUpload() {
    // إنشاء ملف وهمي للاختبار
    $testFileName = 'test_' . uniqid() . '.txt';
    $testFilePath = UPLOAD_DIR . $testFileName;
    $testContent = 'This is a test file for upload functionality.';

    try {
        // كتابة الملف
        if (file_put_contents($testFilePath, $testContent)) {
            // قراءة الملف للتأكد
            $readContent = file_get_contents($testFilePath);

            // حذف الملف
            unlink($testFilePath);

            return [
                'success' => true,
                'message' => 'تم اختبار رفع الملف بنجاح',
                'content_match' => $readContent === $testContent
            ];
        } else {
            return ['success' => false, 'message' => 'فشل في كتابة الملف التجريبي'];
        }
    } catch (Exception $e) {
        return ['success' => false, 'message' => 'خطأ في اختبار رفع الملف: ' . $e->getMessage()];
    }
}

// تشغيل جميع الاختبارات
$tests = [
    'database' => testDatabaseConnection(),
    'table' => testDocumentsTable(),
    'directory' => testUploadDirectory(),
    'file_upload' => testFileUpload()
];

// تحليل النتائج
$overallSuccess = array_reduce($tests, function($carry, $test) {
    return $carry && $test['success'];
}, true);

echo json_encode([
    'success' => $overallSuccess,
    'message' => $overallSuccess ? 'جميع الاختبارات نجحت' : 'تم العثور على مشاكل',
    'tests' => $tests
], JSON_UNESCAPED_UNICODE);
?>
