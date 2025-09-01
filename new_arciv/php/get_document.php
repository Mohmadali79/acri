<?php
// نظام الأرشفة الإلكترونية - الحصول على مستند واحد للتعديل

require_once 'config.php';

// تعيين رأس الاستجابة فقط إذا لم يتم إرسال أي output بعد
if (!headers_sent()) {
    header('Content-Type: application/json; charset=utf-8');
}

// التحقق من طريقة الطلب
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] !== 'GET') {
    die(generateResponse(false, 'طريقة طلب غير صحيحة'));
}

// التحقق من وجود معرف المستند
if (!isset($_GET['id']) || empty($_GET['id'])) {
    die(generateResponse(false, 'معرف المستند مطلوب'));
}

try {
    $pdo = connectDB();
    if (!$pdo) {
        throw new Exception('فشل في الاتصال بقاعدة البيانات');
    }

    // الحصول على بيانات المستند
    $id = sanitizeInput($_GET['id']);
    $sql = "SELECT id, title, description, category, file_name, file_path, file_size, file_type, upload_date, created_at
            FROM documents WHERE id = ?";

    $stmt = $pdo->prepare($sql);
    $stmt->execute([$id]);
    $document = $stmt->fetch();

    if (!$document) {
        echo generateResponse(false, 'المستند غير موجود');
        exit;
    }

    // تنسيق البيانات للعرض
    $formattedDocument = [
        'id' => (int)$document['id'],
        'title' => $document['title'],
        'description' => $document['description'],
        'category' => $document['category'],
        'file_name' => $document['file_name'],
        'file_path' => $document['file_path'],
        'file_size' => (int)$document['file_size'],
        'file_type' => $document['file_type'],
        'upload_date' => $document['upload_date'],
        'created_at' => $document['created_at']
    ];

    echo generateResponse(true, 'تم الحصول على بيانات المستند بنجاح', $formattedDocument);

} catch (PDOException $e) {
    error_log('Get document error: ' . $e->getMessage());
    echo generateResponse(false, 'خطأ في قاعدة البيانات: ' . $e->getMessage());
} catch (Exception $e) {
    error_log('General get document error: ' . $e->getMessage());
    echo generateResponse(false, 'حدث خطأ غير متوقع: ' . $e->getMessage());
}
