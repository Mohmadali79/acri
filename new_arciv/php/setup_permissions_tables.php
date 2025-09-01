<?php
// نظام الأرشفة الإلكترونية - إعداد جداول الصلاحيات

require_once 'config.php';

try {
    $pdo = connectDB();

    // إنشاء جدول الصلاحيات المتاحة
    $permissionsSql = "
    CREATE TABLE IF NOT EXISTS permissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        category VARCHAR(50) DEFAULT 'general',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_name (name),
        INDEX idx_category (category)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";

    $pdo->exec($permissionsSql);
    echo "تم إنشاء جدول الصلاحيات بنجاح!<br>";

    // إنشاء جدول الأدوار
    $rolesSql = "
    CREATE TABLE IF NOT EXISTS roles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL UNIQUE,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";

    $pdo->exec($rolesSql);
    echo "تم إنشاء جدول الأدوار بنجاح!<br>";

    // إنشاء جدول صلاحيات المستخدمين
    $userPermissionsSql = "
    CREATE TABLE IF NOT EXISTS user_permissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        permission_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
        UNIQUE KEY unique_user_permission (user_id, permission_id),
        INDEX idx_user_id (user_id),
        INDEX idx_permission_id (permission_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";

    $pdo->exec($userPermissionsSql);
    echo "تم إنشاء جدول صلاحيات المستخدمين بنجاح!<br>";

    // إنشاء جدول صلاحيات الأدوار
    $rolePermissionsSql = "
    CREATE TABLE IF NOT EXISTS role_permissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        role_id INT NOT NULL,
        permission_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
        FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,
        UNIQUE KEY unique_role_permission (role_id, permission_id),
        INDEX idx_role_id (role_id),
        INDEX idx_permission_id (permission_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";

    $pdo->exec($rolePermissionsSql);
    echo "تم إنشاء جدول صلاحيات الأدوار بنجاح!<br>";

    // إدراج الصلاحيات الافتراضية
    $defaultPermissions = [
        // صلاحيات المستندات
        ['name' => 'view_documents', 'description' => 'عرض المستندات', 'category' => 'documents'],
        ['name' => 'upload_documents', 'description' => 'رفع المستندات', 'category' => 'documents'],
        ['name' => 'edit_documents', 'description' => 'تعديل المستندات', 'category' => 'documents'],
        ['name' => 'delete_documents', 'description' => 'حذف المستندات', 'category' => 'documents'],
        ['name' => 'print_documents', 'description' => 'طباعة المستندات', 'category' => 'documents'],
        ['name' => 'download_documents', 'description' => 'تحميل المستندات', 'category' => 'documents'],
        
        // صلاحيات المستخدمين
        ['name' => 'manage_users', 'description' => 'إدارة المستخدمين', 'category' => 'users'],
        ['name' => 'view_users', 'description' => 'عرض المستخدمين', 'category' => 'users'],
        ['name' => 'add_users', 'description' => 'إضافة مستخدمين', 'category' => 'users'],
        ['name' => 'edit_users', 'description' => 'تعديل المستخدمين', 'category' => 'users'],
        ['name' => 'delete_users', 'description' => 'حذف المستخدمين', 'category' => 'users'],
        
        // صلاحيات الصلاحيات
        ['name' => 'manage_permissions', 'description' => 'إدارة الصلاحيات', 'category' => 'permissions'],
        ['name' => 'view_permissions', 'description' => 'عرض الصلاحيات', 'category' => 'permissions'],
        ['name' => 'assign_permissions', 'description' => 'تعيين الصلاحيات', 'category' => 'permissions'],
        
        // صلاحيات النظام
        ['name' => 'view_statistics', 'description' => 'عرض الإحصائيات', 'category' => 'system'],
        ['name' => 'export_data', 'description' => 'تصدير البيانات', 'category' => 'system'],
        ['name' => 'system_settings', 'description' => 'إعدادات النظام', 'category' => 'system'],
        ['name' => 'backup_system', 'description' => 'نسخ احتياطي للنظام', 'category' => 'system']
    ];

    $stmt = $pdo->query("SELECT COUNT(*) FROM permissions");
    $permissionCount = $stmt->fetchColumn();

    if ($permissionCount == 0) {
        $stmt = $pdo->prepare("INSERT INTO permissions (name, description, category) VALUES (?, ?, ?)");
        foreach ($defaultPermissions as $permission) {
            $stmt->execute([$permission['name'], $permission['description'], $permission['category']]);
        }
        echo "تم إدراج الصلاحيات الافتراضية بنجاح!<br>";
    }

    // إدراج أدوار افتراضية
    $defaultRoles = [
        ['name' => 'مدير', 'description' => 'مدير النظام - صلاحيات كاملة'],
        ['name' => 'محرر', 'description' => 'محرر المحتوى - يمكنه تعديل المستندات'],
        ['name' => 'مراقب', 'description' => 'مراقب - يمكنه عرض المستندات فقط'],
        ['name' => 'مستخدم', 'description' => 'مستخدم عادي - صلاحيات محدودة']
    ];

    $stmt = $pdo->query("SELECT COUNT(*) FROM roles");
    $roleCount = $stmt->fetchColumn();

    if ($roleCount == 0) {
        $stmt = $pdo->prepare("INSERT INTO roles (name, description) VALUES (?, ?)");
        foreach ($defaultRoles as $role) {
            $stmt->execute([$role['name'], $role['description']]);
        }
        echo "تم إدراج الأدوار الافتراضية بنجاح!<br>";
    }

    // إعطاء صلاحيات افتراضية للأدوار
    $rolePermissions = [
        'مدير' => ['view_documents', 'upload_documents', 'edit_documents', 'delete_documents', 'print_documents', 'download_documents', 'manage_users', 'view_users', 'add_users', 'edit_users', 'delete_users', 'manage_permissions', 'view_permissions', 'assign_permissions', 'view_statistics', 'export_data', 'system_settings', 'backup_system'],
        'محرر' => ['view_documents', 'upload_documents', 'edit_documents', 'print_documents', 'download_documents', 'view_users', 'view_statistics'],
        'مراقب' => ['view_documents', 'print_documents', 'download_documents', 'view_users', 'view_statistics'],
        'مستخدم' => ['view_documents', 'print_documents', 'download_documents']
    ];

    foreach ($rolePermissions as $roleName => $permissions) {
        // الحصول على معرف الدور
        $stmt = $pdo->prepare("SELECT id FROM roles WHERE name = ?");
        $stmt->execute([$roleName]);
        $role = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($role) {
            $roleId = $role['id'];

            // التحقق من وجود صلاحيات لهذا الدور
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM role_permissions WHERE role_id = ?");
            $stmt->execute([$roleId]);
            $existingPermissions = $stmt->fetchColumn();

            if ($existingPermissions == 0) {
                // إدراج الصلاحيات
                $stmt = $pdo->prepare("
                    INSERT INTO role_permissions (role_id, permission_id) 
                    SELECT ?, p.id FROM permissions p WHERE p.name = ?
                ");
                foreach ($permissions as $permission) {
                    $stmt->execute([$roleId, $permission]);
                }
                echo "تم إعطاء الصلاحيات للدور: $roleName<br>";
            }
        }
    }

    echo "<br><strong>تم إعداد جداول الصلاحيات بنجاح!</strong><br>";
    echo "يمكنك الآن استخدام نظام إدارة الصلاحيات.<br>";

} catch (PDOException $e) {
    echo "خطأ في إعداد جداول الصلاحيات: " . $e->getMessage();
    echo "<br><br>تفاصيل الخطأ: <pre>" . $e->getTraceAsString() . "</pre>";
}
?>
