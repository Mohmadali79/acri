<?php
// إعداد نظام الصلاحيات والأدوار
require_once 'config.php';

try {
    $pdo = connectDB();
    
    echo "<h2>إعداد نظام الصلاحيات والأدوار</h2>";
    
    // إنشاء جدول الأدوار
    $rolesSql = "
    CREATE TABLE IF NOT EXISTS roles (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        description TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_name (name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";
    
    $pdo->exec($rolesSql);
    echo "✅ تم إنشاء جدول الأدوار<br>";
    
    // إنشاء جدول الصلاحيات
    $permissionsSql = "
    CREATE TABLE IF NOT EXISTS permissions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        description TEXT,
        category VARCHAR(50) DEFAULT 'general',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_name (name),
        INDEX idx_category (category)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";
    
    $pdo->exec($permissionsSql);
    echo "✅ تم إنشاء جدول الصلاحيات<br>";
    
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
    echo "✅ تم إنشاء جدول صلاحيات الأدوار<br>";
    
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
    echo "✅ تم إنشاء جدول صلاحيات المستخدمين<br>";
    
    // إدخال الأدوار الافتراضية
    $defaultRoles = [
        ['name' => 'admin', 'description' => 'مدير النظام - صلاحيات كاملة'],
        ['name' => 'manager', 'description' => 'مدير - صلاحيات إدارية محدودة'],
        ['name' => 'user', 'description' => 'مستخدم عادي - صلاحيات أساسية'],
        ['name' => 'viewer', 'description' => 'مشاهد - صلاحيات القراءة فقط']
    ];
    
    $stmt = $pdo->prepare("INSERT IGNORE INTO roles (name, description) VALUES (?, ?)");
    foreach ($defaultRoles as $role) {
        $stmt->execute([$role['name'], $role['description']]);
    }
    echo "✅ تم إدخال الأدوار الافتراضية<br>";
    
    // إدخال الصلاحيات الافتراضية
    $defaultPermissions = [
        // صلاحيات المستندات
        ['name' => 'documents_view', 'description' => 'عرض المستندات', 'category' => 'documents'],
        ['name' => 'documents_create', 'description' => 'إنشاء مستندات جديدة', 'category' => 'documents'],
        ['name' => 'documents_edit', 'description' => 'تعديل المستندات', 'category' => 'documents'],
        ['name' => 'documents_delete', 'description' => 'حذف المستندات', 'category' => 'documents'],
        ['name' => 'documents_download', 'description' => 'تحميل المستندات', 'category' => 'documents'],
        
        // صلاحيات المستخدمين
        ['name' => 'users_view', 'description' => 'عرض المستخدمين', 'category' => 'users'],
        ['name' => 'users_create', 'description' => 'إنشاء مستخدمين جدد', 'category' => 'users'],
        ['name' => 'users_edit', 'description' => 'تعديل المستخدمين', 'category' => 'users'],
        ['name' => 'users_delete', 'description' => 'حذف المستخدمين', 'category' => 'users'],
        
        // صلاحيات النظام
        ['name' => 'system_settings', 'description' => 'إعدادات النظام', 'category' => 'system'],
        ['name' => 'system_backup', 'description' => 'نسخ احتياطي للنظام', 'category' => 'system'],
        ['name' => 'system_statistics', 'description' => 'عرض الإحصائيات', 'category' => 'system'],
        
        // صلاحيات الأدوار والصلاحيات
        ['name' => 'roles_view', 'description' => 'عرض الأدوار', 'category' => 'permissions'],
        ['name' => 'roles_manage', 'description' => 'إدارة الأدوار', 'category' => 'permissions'],
        ['name' => 'permissions_manage', 'description' => 'إدارة الصلاحيات', 'category' => 'permissions']
    ];
    
    $stmt = $pdo->prepare("INSERT IGNORE INTO permissions (name, description, category) VALUES (?, ?, ?)");
    foreach ($defaultPermissions as $permission) {
        $stmt->execute([$permission['name'], $permission['description'], $permission['category']]);
    }
    echo "✅ تم إدخال الصلاحيات الافتراضية<br>";
    
    // إعطاء صلاحيات كاملة لدور المدير
    $adminRoleStmt = $pdo->query("SELECT id FROM roles WHERE name = 'admin'");
    $adminRole = $adminRoleStmt->fetch(PDO::FETCH_ASSOC);
    
    if ($adminRole) {
        $permissionsStmt = $pdo->query("SELECT id FROM permissions");
        $permissions = $permissionsStmt->fetchAll(PDO::FETCH_ASSOC);
        
        $stmt = $pdo->prepare("INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)");
        foreach ($permissions as $permission) {
            $stmt->execute([$adminRole['id'], $permission['id']]);
        }
        echo "✅ تم إعطاء صلاحيات كاملة لدور المدير<br>";
    }
    
    // إعطاء صلاحيات أساسية لدور المستخدم العادي
    $userRoleStmt = $pdo->query("SELECT id FROM roles WHERE name = 'user'");
    $userRole = $userRoleStmt->fetch(PDO::FETCH_ASSOC);
    
    if ($userRole) {
        $basicPermissions = ['documents_view', 'documents_download', 'system_statistics'];
        $stmt = $pdo->prepare("
            INSERT IGNORE INTO role_permissions (role_id, permission_id) 
            SELECT ?, id FROM permissions WHERE name = ?
        ");
        
        foreach ($basicPermissions as $permName) {
            $stmt->execute([$userRole['id'], $permName]);
        }
        echo "✅ تم إعطاء صلاحيات أساسية لدور المستخدم العادي<br>";
    }
    
    echo "<br><strong>✅ تم إعداد نظام الصلاحيات والأدوار بنجاح!</strong><br>";
    echo "<a href='../test.html'>العودة للاختبار</a> | <a href='../login.html'>تسجيل الدخول</a>";
    
} catch (PDOException $e) {
    echo "❌ خطأ في إعداد نظام الصلاحيات: " . $e->getMessage();
    echo "<br><br>تفاصيل الخطأ: <pre>" . $e->getTraceAsString() . "</pre>";
}
?>