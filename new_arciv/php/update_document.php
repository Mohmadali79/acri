<?php
// نظام الأرشفة الإلكترونية - تحديث بيانات المستند

require_once 'config.php';

// تعيين رأس الاستجابة فقط إذا لم يتم إرسال أي output بعد
if (!headers_sent()) {
    header('Content-Type: application/json; charset=utf-8');
}

// التحقق من طريقة الطلب
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] !== 'POST') {
    die(generateResponse(false, 'طريقة طلب غير صحيحة'));
}

// التحقق من وجود معرف المستند
if (!isset($_POST['id']) || empty($_POST['id'])) {
    die(generateResponse(false, 'معرف المستند مطلوب'));
}

try {
    $pdo = connectDB();
    if (!$pdo) {
        throw new Exception('فشل في الاتصال بقاعدة البيانات');
    }

    // التحقق من وجود المستند أولاً
    $id = sanitizeInput($_POST['id']);
    $checkSql = "SELECT id FROM documents WHERE id = ?";
    $checkStmt = $pdo->prepare($checkSql);
    $checkStmt->execute([$id]);
    $existingDocument = $checkStmt->fetch();

    if (!$existingDocument) {
        echo generateResponse(false, 'المستند غير موجود');
        exit;
    }

    // جمع البيانات المراد تحديثها
    $updateFields = [];
    $params = [];

    // التحقق من العنوان
    if (isset($_POST['title']) && !empty(trim($_POST['title']))) {
        $title = sanitizeInput(trim($_POST['title']));
        if (strlen($title) > 255) {
            die(generateResponse(false, 'العنوان طويل جداً (الحد الأقصى 255 حرف)'));
        }
        $updateFields[] = "title = ?";
        $params[] = $title;
    }

    // التحقق من الوصف
    if (isset($_POST['description'])) {
        $description = sanitizeInput(trim($_POST['description']));
        if (strlen($description) > 1000) {
            die(generateResponse(false, 'الوصف طويل جداً (الحد الأقصى 1000 حرف)'));
        }
        $updateFields[] = "description = ?";
        $params[] = $description;
    }

    // التحقق من الفئة
    if (isset($_POST['category']) && !empty(trim($_POST['category']))) {
        $category = sanitizeInput(trim($_POST['category']));
        $validCategories = ['وارد', 'صادر', 'إداري', 'مالي', 'تقني', 'قانوني', 'أخرى'];
        if (!in_array($category, $validCategories)) {
            die(generateResponse(false, 'الفئة غير صحيحة'));
        }
        $updateFields[] = "category = ?";
        $params[] = $category;
    }

    // التحقق من وجود حقول للتحديث
    if (empty($updateFields)) {
        die(generateResponse(false, 'لا توجد بيانات للتحديث'));
    }

    // إضافة معرف المستند للمعايير
    $params[] = $id;

    // بناء استعلام التحديث
    $sql = "UPDATE documents SET " . implode(', ', $updateFields) . " WHERE id = ?";

    $stmt = $pdo->prepare($sql);
    $result = $stmt->execute($params);

    if ($result) {
        echo generateResponse(true, 'تم تحديث المستند بنجاح');
    } else {
        echo generateResponse(false, 'فشل في تحديث المستند');
    }

} catch (PDOException $e) {
    error_log('Update document error: ' . $e->getMessage());
    echo generateResponse(false, 'خطأ في قاعدة البيانات: ' . $e->getMessage());
} catch (Exception $e) {
    error_log('General update document error: ' . $e->getMessage());
    echo generateResponse(false, 'حدث خطأ غير متوقع: ' . $e->getMessage());
}
