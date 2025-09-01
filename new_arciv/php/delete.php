<?php
// نظام الأرشفة الإلكترونية - حذف المستندات

require_once 'config.php';

header('Content-Type: application/json; charset=utf-8');

// التحقق من طريقة الطلب (POST أو DELETE)
if (!in_array($_SERVER['REQUEST_METHOD'], ['POST', 'DELETE'])) {
    die(generateResponse(false, 'طريقة طلب غير صحيحة'));
}

// التحقق من وجود معرف المستند
if (!isset($_GET['id']) || empty($_GET['id'])) {
    die(generateResponse(false, 'معرف المستند مطلوب'));
}

$documentId = (int)$_GET['id'];

try {
    $pdo = connectDB();

    // الحصول على معلومات المستند قبل الحذف
    $stmt = $pdo->prepare("
        SELECT id, title, file_path
        FROM documents
        WHERE id = ?
    ");

    $stmt->execute([$documentId]);
    $document = $stmt->fetch();

    if (!$document) {
        die(generateResponse(false, 'المستند غير موجود'));
    }

    // بدء المعاملة
    $pdo->beginTransaction();

    // حذف السجل من قاعدة البيانات
    $stmt = $pdo->prepare("DELETE FROM documents WHERE id = ?");
    $stmt->execute([$documentId]);

    // حذف الملف من الخادم
    if (file_exists($document['file_path'])) {
        if (!unlink($document['file_path'])) {
            // إلغاء المعاملة إذا فشل حذف الملف
            $pdo->rollBack();
            die(generateResponse(false, 'فشل في حذف الملف من الخادم'));
        }
    }

    // تأكيد المعاملة
    $pdo->commit();

    echo generateResponse(true, 'تم حذف المستند بنجاح', [
        'id' => $documentId,
        'title' => $document['title']
    ]);

} catch (PDOException $e) {
    // إلغاء المعاملة في حالة الخطأ
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('Delete error: ' . $e->getMessage());
    echo generateResponse(false, 'حدث خطأ أثناء حذف المستند');
} catch (Exception $e) {
    // إلغاء المعاملة في حالة الخطأ العام
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('General delete error: ' . $e->getMessage());
    echo generateResponse(false, 'حدث خطأ غير متوقع');
}
