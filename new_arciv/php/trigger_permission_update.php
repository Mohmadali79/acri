<?php
// إعداد رأس الاستجابة ل JSON
header("Content-Type: application/json; charset=UTF-8");

// تضمين ملف الاتصال بقاعدة البيانات
require_once "db_connection.php";

try {
    // تحديث الصلاحيات المخزنة مؤقتاً
    $stmt = $conn->prepare("
        SELECT p.id, p.name, p.description, 
               JSON_ARRAYAGG(
                   JSON_OBJECT(
                       'id', r.id,
                       'name', r.name,
                       'description', r.description
                   )
               ) AS roles,
               JSON_ARRAYAGG(
                   JSON_OBJECT(
                       'id', u.id,
                       'name', u.name,
                       'email', u.email
                   )
               ) AS users
        FROM permissions p
        LEFT JOIN permission_roles pr ON p.id = pr.permission_id
        LEFT JOIN roles r ON pr.role_id = r.id
        LEFT JOIN permission_users pu ON p.id = pu.permission_id
        LEFT JOIN users u ON pu.user_id = u.id
        GROUP BY p.id, p.name, p.description
    ");

    $stmt->execute();
    $result = $stmt->get_result();

    $permissions = [];

    while ($row = $result->fetch_assoc()) {
        // تحويل JSON strings إلى arrays
        $row['roles'] = $row['roles'] ? json_decode($row['roles'], true) : [];
        $row['users'] = $row['users'] ? json_decode($row['users'], true) : [];

        $permissions[] = $row;
    }

    // تسجيل التحديث في جدول النظام
    $updateMessage = "تم تحديث الصلاحيات في " . date('Y-m-d H:i:s') . ". إجمالي الصلاحيات: " . count($permissions);
    $stmt = $conn->prepare("INSERT INTO system_logs (action, details) VALUES (?, ?)");
    $stmt->bind_param("ss", $action, $updateMessage);
    $stmt->execute();

    // إرجاع البيانات المحدثة
    echo json_encode([
        "success" => true,
        "message" => "تم تحديث الصلاحيات بنجاح",
        "permissions_count" => count($permissions),
        "permissions" => $permissions
    ]);

} catch (Exception $e) {
    // في حالة حدوث خطأ
    echo json_encode([
        "success" => false,
        "message" => "فشل في تحديث الصلاحيات: " . $e->getMessage()
    ]);
}

// إغلاق الاتصال
$conn->close();
?>