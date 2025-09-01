<?php
// إعداد رأس الاستجابة ل JSON
header("Content-Type: application/json; charset=UTF-8");

// تضمين ملف الاتصال بقاعدة البيانات
require_once "db_connection.php";

// الحصول على معرف المستخدم من الطلب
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

    // جلب جميع الصلاحيات المتاحة
    $stmt = $conn->prepare("
        SELECT p.id, p.name, p.description, p.category
        FROM permissions p
        ORDER BY p.category, p.name
    ");
    $stmt->execute();
    $allPermissions = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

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
        'metadata' => [
            'generated_at' => date('Y-m-d H:i:s'),
            'user_id' => $userId,
            'total_permissions' => count($allPermissions)
        ],
        'user' => [
            'id' => $user['id'],
            'name' => $user['name'],
            'email' => $user['email'],
            'role' => $user['role'],
            'role_id' => $user['role_id']
        ],
        'summary' => [
            'total_permissions' => 0,
            'direct_permissions' => count($directPermissions),
            'role_permissions' => count($rolePermissions),
            'categories' => [],
            'permissions_by_category' => []
        ],
        'permissions' => [
            'direct' => [],
            'role' => [],
            'all' => []
        ],
        'comparison' => [
            'missing_permissions' => [],
            'has_all_permissions' => false
        ]
    ];

    // معالجة جميع الصلاحيات
    $permissionIds = [];
    $categories = [];
    $permissionsByCategory = [];

    // تنظيم الصلاحيات حسب الفئة
    foreach ($allPermissions as $perm) {
        $category = $perm['category'] ? $perm['category'] : 'غير مصنف';

        if (!isset($permissionsByCategory[$category])) {
            $permissionsByCategory[$category] = [];
            $categories[] = $category;
        }

        $permissionsByCategory[$category][] = [
            'id' => $perm['id'],
            'name' => $perm['name'],
            'description' => $perm['description']
        ];
    }

    // إضافة الصلاحيات المباشرة
    foreach ($directPermissions as $perm) {
        $permId = $perm['id'];
        if (!in_array($permId, $permissionIds)) {
            $permissionContainer['permissions']['direct'][] = [
                'id' => $permId,
                'name' => $perm['name'],
                'description' => $perm['description'],
                'category' => $perm['category'],
                'type' => 'direct',
                'source' => 'مباشر',
                'assigned_at' => date('Y-m-d H:i:s')
            ];
            $permissionIds[] = $permId;
        }
    }

    // إضافة صلاحيات الأدوار
    foreach ($rolePermissions as $perm) {
        $permId = $perm['id'];
        if (!in_array($permId, $permissionIds)) {
            $permissionContainer['permissions']['role'][] = [
                'id' => $permId,
                'name' => $perm['name'],
                'description' => $perm['description'],
                'category' => $perm['category'],
                'type' => 'role',
                'source' => $user['role'],
                'assigned_at' => date('Y-m-d H:i:s')
            ];
            $permissionIds[] = $permId;
        }
    }

    // دمج جميع الصلاحيات مع تحديد المصدر
    $allUserPermissions = [];
    $directIds = array_column($directPermissions, 'id');
    $roleIds = array_column($rolePermissions, 'id');

    foreach ($allPermissions as $perm) {
        $permId = $perm['id'];
        $source = [];

        if (in_array($permId, $directIds)) {
            $source[] = 'مباشر';
        }

        if (in_array($permId, $roleIds)) {
            $source[] = $user['role'];
        }

        $allUserPermissions[] = [
            'id' => $permId,
            'name' => $perm['name'],
            'description' => $perm['description'],
            'category' => $perm['category'],
            'sources' => $source,
            'has_permission' => !empty($source)
        ];
    }

    $permissionContainer['permissions']['all'] = $allUserPermissions;

    // تحديث ملخص الحاوية
    $permissionContainer['summary']['total_permissions'] = count($permissionIds);
    $permissionContainer['summary']['categories'] = $categories;
    $permissionContainer['summary']['permissions_by_category'] = $permissionsByCategory;

    // تحديد الصلاحيات المفقودة
    $allPermissionIds = array_column($allPermissions, 'id');
    $missingPermissions = array_diff($allPermissionIds, $permissionIds);

    if (!empty($missingPermissions)) {
        $stmt = $conn->prepare("
            SELECT id, name, description, category 
            FROM permissions 
            WHERE id IN (" . implode(',', $missingPermissions) . ")
        ");
        $stmt->execute();
        $missingDetails = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);

        $permissionContainer['comparison']['missing_permissions'] = $missingDetails;
    } else {
        $permissionContainer['comparison']['has_all_permissions'] = true;
    }

    // تسجيل الوصول إلى الصلاحيات
    $logMessage = "تم جلب تفاصيل صلاحيات المستخدم {$user['name']} (ID: {$userId}) في " . date('Y-m-d H:i:s');
    $stmt = $conn->prepare("INSERT INTO system_logs (action, details) VALUES (?, ?)");
    $stmt->bind_param("ss", $action, $logMessage);
    $stmt->execute();

    // إرجاع البيانات
    echo json_encode([
        "success" => true,
        "data" => $permissionContainer
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "message" => "فشل في جلب تفاصيل صلاحيات المستخدم: " . $e->getMessage()
    ]);
}

// إغلاق الاتصال
$conn->close();
?>