<?php
// اختبار تسجيل الدخول
require_once 'php/config.php';

try {
    $conn = connectDB();

    // البحث عن المستخدم admin
    $stmt = $conn->prepare("SELECT id, username, email, password FROM users WHERE username = ?");
    $stmt->execute(['admin']);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user) {
        echo "<h2>تم العثور على المستخدم:</h2>";
        echo "ID: " . $user['id'] . "<br>";
        echo "Username: " . $user['username'] . "<br>";
        echo "Email: " . $user['email'] . "<br>";
        echo "Password Hash: " . substr($user['password'], 0, 20) . "...<br><br>";

        // اختبار كلمة المرور
        $testPassword = 'admin123';
        if (password_verify($testPassword, $user['password'])) {
            echo "<strong style='color: green;'>✅ كلمة المرور صحيحة!</strong><br>";
        } else {
            echo "<strong style='color: red;'>❌ كلمة المرور غير صحيحة!</strong><br>";
        }

        echo "<br><strong>بيانات تسجيل الدخول:</strong><br>";
        echo "اسم المستخدم: admin<br>";
        echo "كلمة المرور: admin123<br><br>";
    } else {
        echo "<strong style='color: red;'>❌ لم يتم العثور على المستخدم admin!</strong><br>";
    }

    // إنشاء مستخدم جديد إذا لم يكن موجوداً
    if (!$user) {
        echo "<h2>إنشاء مستخدم جديد...</h2>";
        $hashedPassword = password_hash('admin123', PASSWORD_DEFAULT);
        $stmt = $conn->prepare("INSERT INTO users (username, password, email, full_name, role) VALUES (?, ?, ?, ?, ?)");
        $stmt->execute(['admin', $hashedPassword, 'admin@archive.com', 'مدير النظام', 'admin']);

        if ($stmt->rowCount() > 0) {
            echo "<strong style='color: green;'>✅ تم إنشاء المستخدم بنجاح!</strong><br>";
        }
    }

} catch (PDOException $e) {
    echo "<strong style='color: red;'>خطأ في قاعدة البيانات: " . $e->getMessage() . "</strong><br>";
}

echo "<br><a href='login.html'>العودة لصفحة تسجيل الدخول</a>";
?>
