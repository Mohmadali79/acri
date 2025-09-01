<?php
// إعداد رأس الاستجابة ل JSON
header("Content-Type: application/json; charset=UTF-8");

// تضمين ملف الاتصال بقاعدة البيانات
require_once "db_connection.php";

// استعلام لجلب جميع الصلاحيات مع تحميل المستخدمين والأدوار المرتبطة بها
$query = "
    SELECT 
        p.id,
        p.name,
        p.description,
        p.created_at,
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
    GROUP BY p.id, p.name, p.description, p.created_at
";

try {
    $stmt = $conn->prepare($query);
    $stmt->execute();
    $result = $stmt->get_result();

    $permissions = [];

    while ($row = $result->fetch_assoc()) {
        // تحويل JSON strings إلى arrays
        $row['roles'] = $row['roles'] ? json_decode($row['roles'], true) : [];
        $row['users'] = $row['users'] ? json_decode($row['users'], true) : [];

        $permissions[] = $row;
    }

    // إرجاع البيانات بنجاح
    echo json_encode([
        "success" => true,
        "data" => $permissions
    ]);

} catch (Exception $e) {
    // في حالة حدوث خطأ
    echo json_encode([
        "success" => false,
        "message" => "فشل في جلب الصلاحيات: " . $e->getMessage()
    ]);
}

// إغلاق الاتصال
$conn->close();
?>