<?php
// إصلاح قاعدة البيانات - Fix Database Issues

require_once 'config.php';

try {
    // الاتصال بقاعدة البيانات بدون تحديد قاعدة بيانات محددة
    $pdo = new PDO(
        "mysql:host=" . DB_HOST . ";charset=utf8mb4",
        DB_USER,
        DB_PASS,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION
        ]
    );

    echo "تم الاتصال بخادم MySQL بنجاح!<br>";

    // إنشاء قاعدة البيانات إذا لم تكن موجودة
    $pdo->exec("CREATE DATABASE IF NOT EXISTS " . DB_NAME . " CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    echo "تم التأكد من وجود قاعدة البيانات!<br>";

    // الاتصال بقاعدة البيانات المحددة
    $pdo->exec("USE " . DB_NAME);

    // تعطيل فحص المفاتيح الخارجية مؤقتاً
    $pdo->exec("SET FOREIGN_KEY_CHECKS = 0");

    // حذف الجداول بالترتيب الصحيح
    $tables = ['downloads', 'user_permissions', 'role_permissions', 'permissions', 'roles', 'documents', 'users'];
    
    foreach ($tables as $table) {
        try {
            $pdo->exec("DROP TABLE IF EXISTS $table");
            echo "تم حذف جدول $table<br>";
        } catch (PDOException $e) {
            echo "تحذير: لا يمكن حذف جدول $table: " . $e->getMessage() . "<br>";
        }
    }

    // إعادة تفعيل فحص المفاتيح الخارجية
    $pdo->exec("SET FOREIGN_KEY_CHECKS = 1");

    // إنشاء جدول المستخدمين أولاً
    $userSql = "
    CREATE TABLE users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(100),
        full_name VARCHAR(100),
        role ENUM('admin', 'user') DEFAULT 'user',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_username (username),
        INDEX idx_email (email)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";

    $pdo->exec($userSql);
    echo "تم إنشاء جدول المستخدمين بنجاح!<br>";

    // إدخال مستخدم المدير
    $adminPassword = password_hash('admin123', PASSWORD_DEFAULT);
    $stmt = $pdo->prepare("
        INSERT INTO users (username, password, email, full_name, role)
        VALUES (?, ?, ?, ?, ?)
    ");

    $stmt->execute([
        'admin',
        $adminPassword,
        'admin@archive.com',
        'مدير النظام',
        'admin'
    ]);
    echo "تم إنشاء مستخدم المدير بنجاح!<br>";

    // إنشاء جدول المستندات
    $documentsSql = "
    CREATE TABLE documents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(50) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        file_path VARCHAR(500) NOT NULL,
        file_size BIGINT NOT NULL,
        file_type VARCHAR(10) NOT NULL,
        uploaded_by INT NULL,
        upload_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_title (title),
        INDEX idx_category (category),
        INDEX idx_upload_date (upload_date),
        INDEX idx_uploaded_by (uploaded_by),
        FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";

    $pdo->exec($documentsSql);
    echo "تم إنشاء جدول المستندات بنجاح!<br>";

    // إنشاء جدول التحميلات
    $downloadsSql = "
    CREATE TABLE downloads (
        id INT AUTO_INCREMENT PRIMARY KEY,
        document_id INT NOT NULL,
        user_id INT,
        download_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        ip_address VARCHAR(45),
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
        INDEX idx_document_id (document_id),
        INDEX idx_download_date (download_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";

    $pdo->exec($downloadsSql);
    echo "تم إنشاء جدول التحميلات بنجاح!<br>";

    // إدخال بيانات تجريبية للمستندات
    $sampleData = [
        [
            'title' => 'تقرير المبيعات الشهري',
            'description' => 'تقرير شامل عن أداء المبيعات للشهر الماضي',
            'category' => 'مالي',
            'file_name' => 'sales_report.pdf',
            'file_path' => 'uploads/sales_report.pdf',
            'file_size' => 1024000,
            'file_type' => 'pdf'
        ],
        [
            'title' => 'العقد الإداري',
            'description' => 'عقد التوظيف الإداري المحدث',
            'category' => 'إداري',
            'file_name' => 'admin_contract.docx',
            'file_path' => 'uploads/admin_contract.docx',
            'file_size' => 204800,
            'file_type' => 'docx'
        ],
        [
            'title' => 'دليل المستخدم التقني',
            'description' => 'دليل شامل لاستخدام النظام التقني',
            'category' => 'تقني',
            'file_name' => 'technical_guide.pdf',
            'file_path' => 'uploads/technical_guide.pdf',
            'file_size' => 3072000,
            'file_type' => 'pdf'
        ]
    ];

    // الحصول على معرف المستخدم المدير
    $stmt = $pdo->query("SELECT id FROM users WHERE username = 'admin'");
    $adminUser = $stmt->fetch(PDO::FETCH_ASSOC);
    $adminId = $adminUser['id'];

    $stmt = $pdo->prepare("
        INSERT INTO documents (title, description, category, file_name, file_path, file_size, file_type, uploaded_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");

    foreach ($sampleData as $data) {
        $stmt->execute([
            $data['title'],
            $data['description'],
            $data['category'],
            $data['file_name'],
            $data['file_path'],
            $data['file_size'],
            $data['file_type'],
            $adminId
        ]);
    }
    echo "تم إدخال البيانات التجريبية بنجاح!<br>";

    echo "<br><strong>تم إصلاح قاعدة البيانات بنجاح!</strong><br>";
    echo "بيانات تسجيل الدخول:<br>";
    echo "اسم المستخدم: <strong>admin</strong><br>";
    echo "كلمة المرور: <strong>admin123</strong><br>";
    echo "<br><a href='../login.html'>تسجيل الدخول</a> | <a href='../index.html'>الصفحة الرئيسية</a>";

} catch (PDOException $e) {
    echo "خطأ في إصلاح قاعدة البيانات: " . $e->getMessage();
    echo "<br><br>تفاصيل الخطأ: <pre>" . $e->getTraceAsString() . "</pre>";
}
?>