<?php
// إعداد رأس الاستجابة ل JSON
header("Content-Type: application/json; charset=UTF-8");

// تضمين ملف الاتصال بقاعدة البيانات
require_once "db_connection.php";

// الحصول على معرف المستخدم من الجلسة أو من الطلب
$userId = isset($_GET['user_id']) ? $_GET['user_id'] : null;

if (!$userId) {
    echo json_encode([
        "success" => false,
        "message" => "معرّف المستخدم مطلوب"
    ]);
    exit;
}

try {
    // جلب بيانات المستخدم
    $stmt = $conn->prepare("
        SELECT u.id, u.name, u.email, u.role, r.id as role_id 
        FROM users u
        JOIN roles r ON u.role = r.name
        WHERE u.id = ?
    ");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();

    if (!$user) {
        echo json_encode([
            "success" => false,
            "message" => "المستخدم غير موجود"
        ]);
        exit;
    }

    // جلب الصلاحيات المباشرة للمستخدم
    $stmt = $conn->prepare("
        SELECT p.id, p.name, p.description, p.category
        FROM permissions p
        JOIN permission_users pu ON p.id = pu.permission_id
        WHERE pu.user_id = ?
    ");
    $stmt->bind_param("i", $userId);
    $stmt->execute();
    $directPermissions = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

    // جلب الصلاحيات من خلال الأدوار
    $stmt = $conn->prepare("
        SELECT p.id, p.name, p.description, p.category
        FROM permissions p
        JOIN permission_roles pr ON p.id = pr.permission_id
        JOIN roles r ON pr.role_id = r.id
        WHERE r.id = ?
    ");
    $stmt->bind_param("i", $user['role_id']);
    $stmt->execute();
    $rolePermissions = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

    // إنشاء حاوية تفاصيل الصلاحيات
    $permissionContainer = [
        'user' => [
            'id' => $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'role' => $user['role'],
            'role_id' => $user['role_id']
        ],
        'permissions' => [],
        'summary' => [
            'total_permissions' => 0,
            'direct_permissions' => count($directPermissions),
            'role_permissions' => count($rolePermissions),
            'categories' => []
        ]
    ];

    // معالجة الصلاحيات وإضافتها إلى الحاوية
    $permissionIds = [];
    $categories = [];

    // إضافة الصلاحيات المباشرة
    foreach ($directPermissions as $perm) {
        $permId = $perm['id'];
        if (!in_array($permId, $permissionIds)) {
            $permissionContainer['permissions'][] = [
                'id' => $permId,
                'name' => $perm['name'],
                'description' => $perm['description'],
                'category' => $perm['category'],
                'type' => 'direct',
                'source' => 'مباشر',
                'assigned_at' => date('Y-m-d H:i:s')
            ];
            $permissionIds[] = $permId;

            // تتبع الفئات
            if (!in_array($perm['category'], $categories)) {
                $categories[] = $perm['category'];
            }
        }
    }

    // إضافة صلاحيات الأدوار
    foreach ($rolePermissions as $perm) {
        $permId = $perm['id'];
        if (!in_array($permId, $permissionIds)) {
            $permissionContainer['permissions'][] = [
                'id' => $permId,
                'name' => $perm['name'],
                'description' => $perm['description'],
                'category' => $perm['category'],
                'type' => 'role',
                'source' => $user['role'],
                'assigned_at' => date('Y-m-d H:i:s')
            ];
            $permissionIds[] = $permId;

            // تتبع الفئات
            if (!in_array($perm['category'], $categories)) {
                $categories[] = $perm['category'];
            }
        }
    }

    // تحديث ملخص الحاوية
    $permissionContainer['summary']['total_permissions'] = count($permissionContainer['permissions']);
    $permissionContainer['summary']['categories'] = $categories;

    // تسجيل الوصول إلى الصلاحيات
    $logMessage = "تم جلب صلاحيات المستخدم {$user['name']} (ID: {$userId}) في " . date('Y-m-d H:i:s');
    $stmt = $conn->prepare("INSERT INTO system_logs (action, details) VALUES (?, ?)");
    $stmt->bind_param("ss", $action, $logMessage);
    $stmt->execute();

    // إرجاع البيانات
    echo json_encode([
        "success" => true,
        "data" => $permissionContainer
    ]);

} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "message" => "فشل في جلب صلاحيات المستخدم: " . $e->getMessage()
    ]);
}

// إغلاق الاتصال
$conn->close();
?>