<?php
// نظام الأرشفة الإلكترونية - الحصول على المستندات

require_once 'config.php';

// تعيين رأس الاستجابة فقط إذا لم يتم إرسال أي output بعد
if (!headers_sent()) {
    header('Content-Type: application/json; charset=utf-8');
}

// التحقق من طريقة الطلب (إزالة التحقق للاختبار)
if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] !== 'GET') {
    die(generateResponse(false, 'طريقة طلب غير صحيحة'));
}

try {
    $pdo = connectDB();
    if (!$pdo) {
        throw new Exception('فشل في الاتصال بقاعدة البيانات');
    }

    // بناء استعلام البحث
    $whereClause = [];
    $params = [];

    // البحث في العنوان والوصف ونوع الملف
    if (isset($_GET['search']) && !empty($_GET['search'])) {
        $searchTerm = sanitizeInput($_GET['search']);
        $whereClause[] = "(title LIKE ? OR description LIKE ? OR file_type LIKE ?)";
        $params[] = '%' . $searchTerm . '%';
        $params[] = '%' . $searchTerm . '%';
        $params[] = '%' . $searchTerm . '%';
    }

    // التصفية حسب الفئة
    if (isset($_GET['category']) && !empty($_GET['category'])) {
        $category = sanitizeInput($_GET['category']);
        $whereClause[] = "category = ?";
        $params[] = $category;
    }

    // التصفية حسب نوع الملف
    if (isset($_GET['file_type']) && !empty($_GET['file_type'])) {
        $fileType = sanitizeInput($_GET['file_type']);
        $whereClause[] = "file_type = ?";
        $params[] = $fileType;
    }

    // التصفية حسب حجم الملف
    if (isset($_GET['file_size']) && !empty($_GET['file_size'])) {
        $fileSize = sanitizeInput($_GET['file_size']);
        switch ($fileSize) {
            case 'small':
                $whereClause[] = "file_size < 1048576"; // أقل من 1MB
                break;
            case 'medium':
                $whereClause[] = "file_size >= 1048576 AND file_size < 10485760"; // 1MB - 10MB
                break;
            case 'large':
                $whereClause[] = "file_size >= 10485760"; // أكبر من 10MB
                break;
        }
    }

    // التصفية حسب التاريخ - اليوم
    if (isset($_GET['uploaded_today']) && $_GET['uploaded_today'] == '1') {
        $today = date('Y-m-d');
        $whereClause[] = "DATE(upload_date) = ?";
        $params[] = $today;
    }

    // التصفية حسب التاريخ - هذا الأسبوع
    if (isset($_GET['uploaded_this_week']) && $_GET['uploaded_this_week'] == '1') {
        $weekStart = date('Y-m-d', strtotime('monday this week'));
        $weekEnd = date('Y-m-d', strtotime('sunday this week'));
        $whereClause[] = "DATE(upload_date) BETWEEN ? AND ?";
        $params[] = $weekStart;
        $params[] = $weekEnd;
    }

    // التصفية حسب التاريخ - هذا الشهر
    if (isset($_GET['uploaded_this_month']) && $_GET['uploaded_this_month'] == '1') {
        $monthStart = date('Y-m-01');
        $monthEnd = date('Y-m-t');
        $whereClause[] = "DATE(upload_date) BETWEEN ? AND ?";
        $params[] = $monthStart;
        $params[] = $monthEnd;
    }

    // تطبيق التصفية
    $whereSQL = !empty($whereClause) ? 'WHERE ' . implode(' AND ', $whereClause) : '';

    // إعدادات التصفح (Pagination)
    $page = isset($_GET['page']) ? max(1, intval($_GET['page'])) : 1;
    $limit = isset($_GET['limit']) ? min(50, max(1, intval($_GET['limit']))) : 10; // الحد الأقصى 50، الافتراضي 10
    $offset = ($page - 1) * $limit;

    // حساب العدد الإجمالي للمستندات (بدون LIMIT/OFFSET)
    $countParams = $params; // نسخة من params بدون LIMIT/OFFSET
    $countSQL = "SELECT COUNT(*) as total FROM documents $whereSQL";
    $countStmt = $pdo->prepare($countSQL);
    $countStmt->execute($countParams);
    $totalCount = $countStmt->fetch()['total'];

    // إضافة معايير LIMIT و OFFSET للـ params للاستعلام الرئيسي (كأرقام صحيحة)
    $params[] = (int)$limit;
    $params[] = (int)$offset;

    // حساب عدد الصفحات
    $totalPages = ceil($totalCount / $limit);

    // استعلام الحصول على المستندات مع التصفح
    $sql = "
        SELECT
            id,
            title,
            description,
            category,
            file_name,
            file_path,
            file_size,
            file_type,
            upload_date,
            created_at
        FROM documents
        $whereSQL
        ORDER BY upload_date DESC
        LIMIT ? OFFSET ?
    ";

    $stmt = $pdo->prepare($sql);

    // ربط المعايير بالاستعلام مع تحديد الأنواع
    $paramIndex = 1;
    foreach ($params as $param) {
        if ($paramIndex > count($params) - 2) {
            // LIMIT و OFFSET يجب أن تكون أرقام صحيحة
            $stmt->bindValue($paramIndex, $param, PDO::PARAM_INT);
        } else {
            // باقي المعايير كـ strings
            $stmt->bindValue($paramIndex, $param, PDO::PARAM_STR);
        }
        $paramIndex++;
    }

    $stmt->execute();
    $documents = $stmt->fetchAll();

    // تنسيق البيانات للعرض
    $formattedDocuments = array_map(function($doc) {
        return [
            'id' => (int)$doc['id'],
            'title' => $doc['title'],
            'description' => $doc['description'],
            'category' => $doc['category'],
            'file_name' => $doc['file_name'],
            'file_path' => $doc['file_path'],
            'file_size' => (int)$doc['file_size'],
            'file_type' => $doc['file_type'],
            'upload_date' => $doc['upload_date'],
            'created_at' => $doc['created_at']
        ];
    }, $documents);

    echo generateResponse(true, 'تم الحصول على المستندات بنجاح', [
        'documents' => $formattedDocuments,
        'pagination' => [
            'current_page' => $page,
            'total_pages' => $totalPages,
            'total_count' => $totalCount,
            'per_page' => $limit,
            'has_next' => $page < $totalPages,
            'has_prev' => $page > 1
        ]
    ]);

} catch (PDOException $e) {
    error_log('Get documents error: ' . $e->getMessage());
    echo generateResponse(false, 'خطأ في قاعدة البيانات: ' . $e->getMessage());
} catch (Exception $e) {
    error_log('General get documents error: ' . $e->getMessage());
    echo generateResponse(false, 'حدث خطأ غير متوقع: ' . $e->getMessage());
}
