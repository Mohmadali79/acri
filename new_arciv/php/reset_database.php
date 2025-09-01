<?php
// إعادة تعيين قاعدة البيانات بالكامل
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

    // حذف قاعدة البيانات إذا كانت موجودة
    $pdo->exec("DROP DATABASE IF EXISTS " . DB_NAME);
    echo "تم حذف قاعدة البيانات القديمة<br>";

    // إنشاء قاعدة البيانات الجديدة
    $pdo->exec("CREATE DATABASE " . DB_NAME . " CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    echo "تم إنشاء قاعدة البيانات الجديدة<br>";

    // الاتصال بقاعدة البيانات
    $pdo->exec("USE " . DB_NAME);

    // إنشاء جدول المستخدمين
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
    echo "تم إنشاء جدول المستخدمين<br>";

    // إنشاء جدول المستندات
    $docSql = "
    CREATE TABLE documents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(50) NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        file_path VARCHAR(500) NOT NULL,
        file_size BIGINT NOT NULL,
        file_type VARCHAR(10) NOT NULL,
        upload_date DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_title (title),
        INDEX idx_category (category),
        INDEX idx_upload_date (upload_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";

    $pdo->exec($docSql);
    echo "تم إنشاء جدول المستندات<br>";

    // إدخال مستخدم تجريبي
    $adminPassword = md5('admin123');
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
    echo "تم إنشاء مستخدم تجريبي<br>";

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
        ]
    ];

    $stmt = $pdo->prepare("
        INSERT INTO documents (title, description, category, file_name, file_path, file_size, file_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ");

    foreach ($sampleData as $data) {
        $stmt->execute([
            $data['title'],
            $data['description'],
            $data['category'],
            $data['file_name'],
            $data['file_path'],
            $data['file_size'],
            $data['file_type']
        ]);
    }
    echo "تم إدخال بيانات تجريبية<br>";

    echo "<br><strong>تم إعادة تعيين قاعدة البيانات بنجاح!</strong><br>";
    echo "اسم المستخدم: admin<br>";
    echo "كلمة المرور: admin123<br>";

} catch (PDOException $e) {
    echo "خطأ في إعادة تعيين قاعدة البيانات: " . $e->getMessage();
}
?>
