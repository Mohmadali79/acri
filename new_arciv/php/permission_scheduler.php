<?php
// إعداد رأس الاستجابة ل JSON
header("Content-Type: application/json; charset=UTF-8");

// تضمين ملف الاتصال بقاعدة البيانات
require_once "db_connection.php";

try {
    // 1. التحقق من وجود الصلاحيات الأساسية الضرورية
    $requiredPermissions = [
        ['name' => 'view_documents', 'description' => 'عرض المستندات'],
        ['name' => 'add_document', 'description' => 'إضافة مستند'],
        ['name' => 'edit_document', 'description' => 'تعديل مستند'],
        ['name' => 'delete_document', 'description' => 'حذف مستند'],
        ['name' => 'manage_users', 'description' => 'إدارة المستخدمين'],
        ['name' => 'manage_roles', 'description' => 'إدارة الأدوار'],
        ['name' => 'manage_permissions', 'description' => 'إدارة الصلاحيات'],
        ['name' => 'view_statistics', 'description' => 'عرض الإحصائيات'],
        ['name' => 'manage_categories', 'description' => 'إدارة الفئات'],
        ['name' => 'manage_storage', 'description' => 'إدارة التخزين']
    ];

    $addedPermissions = [];

    // التحقق من وجود الصلاحيات الأساسية وإضافتها إذا لم تكن موجودة
    foreach ($requiredPermissions as $perm) {
        $stmt = $conn->prepare("SELECT id FROM permissions WHERE name = ?");
        $stmt->bind_param("s", $perm['name']);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows === 0) {
            // إضافة الصلاحية الجديدة
            $stmt = $conn->prepare("INSERT INTO permissions (name, description) VALUES (?, ?)");
            $stmt->bind_param("ss", $perm['name'], $perm['description']);
            $stmt->execute();
            $addedPermissions[] = $perm['name'];
            echo "تمت إضافة الصلاحية: " . $perm['name'] . "
";
        }
    }

    // 2. التحقق من وجود الأدوار الأساسية وإضافتها إذا لم تكن موجودة
    $requiredRoles = [
        ['name' => 'مدير النظام', 'description' => 'صلاحيات كاملة في النظام'],
        ['name' => 'موظف', 'description' => 'صلاحيات أساسية للاستخدام اليومي'],
        ['name' => 'مراجع', 'description' => 'صلاحيات للمراجعة والفحص'],
        ['name' => 'قارئ', 'description' => 'صلاحيات للعرض فقط']
    ];

    $addedRoles = [];

    foreach ($requiredRoles as $role) {
        $stmt = $conn->prepare("SELECT id FROM roles WHERE name = ?");
        $stmt->bind_param("s", $role['name']);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows === 0) {
            // إضافة الدور الجديد
            $stmt = $conn->prepare("INSERT INTO roles (name, description) VALUES (?, ?)");
            $stmt->bind_param("ss", $role['name'], $role['description']);
            $stmt->execute();
            $roleId = $conn->insert_id;
            $addedRoles[] = $role['name'];
            echo "تمت إضافة الدور: " . $role['name'] . "
";

            // إعطاء جميع الصلاحيات للمدير
            if ($role['name'] === 'مدير النظام') {
                $stmt = $conn->prepare("SELECT id FROM permissions");
                $stmt->execute();
                $permissions = $stmt->get_result();

                while ($perm = $permissions->fetch_assoc()) {
                    $stmt = $conn->prepare("INSERT INTO permission_roles (permission_id, role_id) VALUES (?, ?)");
                    $stmt->bind_param("ii", $perm['id'], $roleId);
                    $stmt->execute();
                }
                echo "تمت إضافة جميع الصلاحيات لدور: " . $role['name'] . "
";
            }
            // إعطاء صلاحيات محددة للقارئ
            elseif ($role['name'] === 'قارئ') {
                $readerPermissions = ['view_documents', 'view_statistics'];
                foreach ($readerPermissions as $permName) {
                    $stmt = $conn->prepare("SELECT id FROM permissions WHERE name = ?");
                    $stmt->bind_param("s", $permName);
                    $stmt->execute();
                    $perm = $stmt->get_result()->fetch_assoc();

                    if ($perm) {
                        $stmt = $conn->prepare("INSERT INTO permission_roles (permission_id, role_id) VALUES (?, ?)");
                        $stmt->bind_param("ii", $perm['id'], $roleId);
                        $stmt->execute();
                    }
                }
                echo "تمت إضافة صلاحيات العرض لدور: " . $role['name'] . "
";
            }
            // إعطاء صلاحيات محددة للمراجع
            elseif ($role['name'] === 'مراجع') {
                $reviewerPermissions = ['view_documents', 'view_statistics', 'manage_categories'];
                foreach ($reviewerPermissions as $permName) {
                    $stmt = $conn->prepare("SELECT id FROM permissions WHERE name = ?");
                    $stmt->bind_param("s", $permName);
                    $stmt->execute();
                    $perm = $stmt->get_result()->fetch_assoc();

                    if ($perm) {
                        $stmt = $conn->prepare("INSERT INTO permission_roles (permission_id, role_id) VALUES (?, ?)");
                        $stmt->bind_param("ii", $perm['id'], $roleId);
                        $stmt->execute();
                    }
                }
                echo "تمت إضافة صلاحيات المراجعة لدور: " . $role['name'] . "
";
            }
            // إعطاء صلاحيات محددة للموظف
            elseif ($role['name'] === 'موظف') {
                $employeePermissions = ['view_documents', 'add_document', 'edit_document', 'manage_categories'];
                foreach ($employeePermissions as $permName) {
                    $stmt = $conn->prepare("SELECT id FROM permissions WHERE name = ?");
                    $stmt->bind_param("s", $permName);
                    $stmt->execute();
                    $perm = $stmt->get_result()->fetch_assoc();

                    if ($perm) {
                        $stmt = $conn->prepare("INSERT INTO permission_roles (permission_id, role_id) VALUES (?, ?)");
                        $stmt->bind_param("ii", $perm['id'], $roleId);
                        $stmt->execute();
                    }
                }
                echo "تمت إضافة صلاحيات الموظف لدور: " . $role['name'] . "
";
            }
        }
    }

    // 3. التحقق من وجود المستخدمين الافتراضيين وإضافتهم إذا لم تكن موجودة
    $defaultUsers = [
        ['name' => 'admin', 'email' => 'admin@system.com', 'password' => password_hash('admin123', PASSWORD_DEFAULT), 'role' => 'مدير النظام'],
        ['name' => 'user', 'email' => 'user@system.com', 'password' => password_hash('user123', PASSWORD_DEFAULT), 'role' => 'موظف'],
        ['name' => 'viewer', 'email' => 'viewer@system.com', 'password' => password_hash('viewer123', PASSWORD_DEFAULT), 'role' => 'قارئ']
    ];

    $addedUsers = [];

    foreach ($defaultUsers as $user) {
        $stmt = $conn->prepare("SELECT id FROM users WHERE email = ?");
        $stmt->bind_param("s", $user['email']);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows === 0) {
            // إضافة المستخدم الجديد
            $stmt = $conn->prepare("INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)");
            $stmt->bind_param("ssss", $user['name'], $user['email'], $user['password'], $user['role']);
            $stmt->execute();
            $addedUsers[] = $user['name'];
            echo "تمت إضافة المستخدم: " . $user['name'] . "
";
        }
    }

    // 4. تحديث الصلاحيات للمستخدمين الموجودين بناءً على أدوارهم
    $stmt = $conn->prepare("
        SELECT u.id as user_id, r.id as role_id 
        FROM users u
        JOIN roles r ON u.role = r.name
    ");
    $stmt->execute();
    $users = $stmt->get_result();

    $updatedUsers = [];

    while ($user = $users->fetch_assoc()) {
        // حذف الصلاحيات القديمة للمستخدم
        $stmt = $conn->prepare("DELETE FROM permission_users WHERE user_id = ?");
        $stmt->bind_param("i", $user['user_id']);
        $stmt->execute();

        // الحصول على جميع الصلاحيات الخاصة بالدور
        $stmt = $conn->prepare("
            SELECT p.id 
            FROM permissions p
            JOIN permission_roles pr ON p.id = pr.permission_id
            WHERE pr.role_id = ?
        ");
        $stmt->bind_param("i", $user['role_id']);
        $stmt->execute();
        $permissions = $stmt->get_result();

        // إضافة الصلاحيات للمستخدم
        while ($perm = $permissions->fetch_assoc()) {
            $stmt = $conn->prepare("INSERT INTO permission_users (permission_id, user_id) VALUES (?, ?)");
            $stmt->bind_param("ii", $perm['id'], $user['user_id']);
            $stmt->execute();
        }

        $updatedUsers[] = $user['user_id'];
    }

    // 5. تنظيف الصلاحيات الميتة (التي لم يعد مرتبطة بأي مستخدم أو دور)
    $stmt = $conn->prepare("
        DELETE p FROM permissions p
        LEFT JOIN permission_roles pr ON p.id = pr.permission_id
        LEFT JOIN permission_users pu ON p.id = pu.permission_id
        WHERE pr.permission_id IS NULL AND pu.permission_id IS NULL
    ");
    $stmt->execute();

    echo "تم تنظيف الصلاحيات الميتة بنجاح
";

    // 6. تسجيل نشاط النظام
    $logMessage = "تم إدارة الصلاحيات تلقائياً في " . date('Y-m-d H:i:s');
    if (!empty($addedPermissions)) {
        $logMessage .= ". الصلاحيات المضافة: " . implode(', ', $addedPermissions);
    }
    if (!empty($addedRoles)) {
        $logMessage .= ". الأدوار المضافة: " . implode(', ', $addedRoles);
    }
    if (!empty($addedUsers)) {
        $logMessage .= ". المستخدمون المضافون: " . implode(', ', $addedUsers);
    }
    if (!empty($updatedUsers)) {
        $logMessage .= ". المستخدمون المحدثون: " . count($updatedUsers) . " مستخدم";
    }

    // تسجيل النشاط في جدول النظام
    $stmt = $conn->prepare("INSERT INTO system_logs (action, details) VALUES (?, ?)");
    $stmt->bind_param("ss", $action, $logMessage);
    $stmt->execute();

    // إرجاع رسالة نجاح
    echo json_encode([
        "success" => true,
        "message" => "تمت إدارة الصلاحيات تلقائياً بنجاح",
        "added_permissions" => $addedPermissions,
        "added_roles" => $addedRoles,
        "added_users" => $addedUsers,
        "updated_users" => count($updatedUsers)
    ]);

} catch (Exception $e) {
    // تسجيل الخطأ في جدول النظام
    $errorMessage = "فشل في إدارة الصلاحيات التلقائية: " . $e->getMessage();
    $stmt = $conn->prepare("INSERT INTO system_logs (action, details) VALUES (?, ?)");
    $stmt->bind_param("ss", $action, $errorMessage);
    $stmt->execute();

    // في حالة حدوث خطأ
    echo json_encode([
        "success" => false,
        "message" => "فشل في إدارة الصلاحيات التلقائية: " . $e->getMessage()
    ]);
}

// إغلاق الاتصال
$conn->close();
?>