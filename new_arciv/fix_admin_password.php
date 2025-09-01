<?php
// إصلاح كلمة مرور المستخدم admin
require_once 'php/config.php';

try {
    $conn = connectDB();

    // إنشاء كلمة مرور جديدة
    $newPassword = 'admin123';
    $hashedPassword = password_hash($newPassword, PASSWORD_DEFAULT);

    // تحديث كلمة مرور المستخدم admin
    $stmt = $conn->prepare("UPDATE users SET password = ? WHERE username = ?");
    $stmt->execute([$hashedPassword, 'admin']);

    if ($stmt->rowCount() > 0) {
        echo "<h2 style='color: green;'>✅ تم إصلاح كلمة مرور المستخدم بنجاح!</h2>";
        echo "<strong>بيانات تسجيل الدخول الجديدة:</strong><br>";
        echo "اسم المستخدم: admin<br>";
        echo "كلمة المرور: admin123<br><br>";
    } else {
        echo "<h2 style='color: red;'>❌ لم يتم العثور على المستخدم admin</h2>";
    }

    // التحقق من كلمة المرور الجديدة
    $stmt = $conn->prepare("SELECT password FROM users WHERE username = ?");
    $stmt->execute(['admin']);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($user && password_verify($newPassword, $user['password'])) {
        echo "<strong style='color: green;'>✅ تم التحقق من كلمة المرور الجديدة بنجاح!</strong><br>";
    } else {
        echo "<strong style='color: red;'>❌ فشل في التحقق من كلمة المرور الجديدة</strong><br>";
    }

} catch (PDOException $e) {
    echo "<h2 style='color: red;'>خطأ في قاعدة البيانات: " . $e->getMessage() . "</h2>";
}

echo "<br><a href='login.html'>العودة لصفحة تسجيل الدخول</a>";
?>
