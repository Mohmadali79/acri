<?php
// نظام الأرشفة الإلكترونية - ملف الطباعة
// Print System for Electronic Archive

session_start();
require_once 'config.php';

// التحقق من تسجيل الدخول
if (!isset($_SESSION['user_id'])) {
    header('HTTP/1.1 401 Unauthorized');
    echo json_encode(['success' => false, 'message' => 'يجب تسجيل الدخول أولاً']);
    exit;
}

// التحقق من وجود معرف المستند
if (!isset($_GET['id']) || empty($_GET['id'])) {
    header('HTTP/1.1 400 Bad Request');
    echo json_encode(['success' => false, 'message' => 'معرف المستند مطلوب']);
    exit;
}

$documentId = intval($_GET['id']);
$userId = $_SESSION['user_id'];

try {
    // إنشاء اتصال بقاعدة البيانات
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

    if ($conn->connect_error) {
        throw new Exception('فشل في الاتصال بقاعدة البيانات: ' . $conn->connect_error);
    }

    // تعيين charset لتجنب مشاكل الترميز
    $conn->set_charset('utf8mb4');

    // الحصول على بيانات المستند
    $sql = "SELECT d.*, u.username as uploader_name
            FROM documents d
            LEFT JOIN users u ON d.uploaded_by = u.id
            WHERE d.id = ?";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('خطأ في تحضير الاستعلام: ' . $conn->error);
    }

    $stmt->bind_param('i', $documentId);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        header('HTTP/1.1 404 Not Found');
        echo json_encode(['success' => false, 'message' => 'المستند غير موجود']);
        exit;
    }

    $document = $result->fetch_assoc();

    // التحقق من صلاحية الوصول للمستند
    $isPublic = isset($document['is_public']) ? $document['is_public'] : true;

    if (!$isPublic) {
        // التحقق من صلاحيات المستخدم للمستند الخاص
        $checkPermissionSql = "SELECT 1 FROM document_permissions
                              WHERE document_id = ? AND user_id = ?
                              UNION
                              SELECT 1 FROM user_roles ur
                              JOIN role_permissions rp ON ur.role_id = rp.role_id
                              JOIN permissions p ON rp.permission_id = p.id
                              WHERE ur.user_id = ? AND p.code = 'view_documents'";

        $permStmt = $conn->prepare($checkPermissionSql);
        if ($permStmt) {
            $permStmt->bind_param('iii', $documentId, $userId, $userId);
            $permStmt->execute();
            $permResult = $permStmt->get_result();

            if ($permResult->num_rows === 0) {
                header('HTTP/1.1 403 Forbidden');
                echo json_encode(['success' => false, 'message' => 'ليس لديك صلاحية لعرض هذا المستند']);
                exit;
            }
            $permStmt->close();
        }
    }

    // التحقق من وجود الملف
    $filePath = $document['file_path'];
    if (!file_exists($filePath)) {
        header('HTTP/1.1 404 Not Found');
        echo json_encode(['success' => false, 'message' => 'ملف المستند غير موجود على الخادم']);
        exit;
    }

    // تحديد نوع المحتوى حسب امتداد الملف
    $fileExtension = strtolower(pathinfo($document['file_name'], PATHINFO_EXTENSION));
    $contentTypes = [
        'pdf' => 'application/pdf',
        'doc' => 'application/msword',
        'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'xls' => 'application/vnd.ms-excel',
        'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'ppt' => 'application/vnd.ms-powerpoint',
        'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'txt' => 'text/plain',
        'jpg' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'png' => 'image/png',
        'gif' => 'image/gif',
        'html' => 'text/html',
        'htm' => 'text/html',
        'css' => 'text/css',
        'js' => 'application/javascript'
    ];

    $contentType = $contentTypes[$fileExtension] ?? 'application/octet-stream';

    // إعداد headers للطباعة
    header('Content-Type: ' . $contentType);
    header('Content-Disposition: inline; filename="' . basename($document['file_name']) . '"');
    header('Cache-Control: private, max-age=0, must-revalidate');
    header('Pragma: public');

    // إضافة headers للطباعة
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');

    // قراءة وإرسال محتوى الملف
    if ($fileHandle = fopen($filePath, 'rb')) {
        while (!feof($fileHandle) && connection_status() === 0) {
            echo fread($fileHandle, 8192);
            flush();
        }
        fclose($fileHandle);
    } else {
        header('HTTP/1.1 500 Internal Server Error');
        echo json_encode(['success' => false, 'message' => 'فشل في قراءة الملف']);
        exit;
    }

    // تسجيل عملية الطباعة في سجل العمليات (اختياري)
    if (isset($_GET['log']) && $_GET['log'] === '1') {
        $logSql = "INSERT INTO document_activities (document_id, user_id, activity_type, activity_date, ip_address)
                   VALUES (?, ?, 'print', NOW(), ?)";

        $logStmt = $conn->prepare($logSql);
        if ($logStmt) {
            $ipAddress = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
            $logStmt->bind_param('iis', $documentId, $userId, $ipAddress);
            $logStmt->execute();
            $logStmt->close();
        }
    }

    $stmt->close();
    $conn->close();

} catch (Exception $e) {
    header('HTTP/1.1 500 Internal Server Error');
    echo json_encode([
        'success' => false,
        'message' => 'حدث خطأ أثناء معالجة طلب الطباعة: ' . $e->getMessage()
    ]);
    exit;
}
?>
