<?php
// اختبار إصلاح تشفير كلمات المرور

echo "<h2>اختبار إصلاح تشفير كلمات المرور</h2>";

// اختبار password_hash و password_verify
$testPassword = 'admin123';
$hashedPassword = password_hash($testPassword, PASSWORD_DEFAULT);

echo "<p>كلمة المرور الأصلية: $testPassword</p>";
echo "<p>كلمة المرور المشفرة: $hashedPassword</p>";

// اختبار التحقق من كلمة المرور
$verifyResult = password_verify($testPassword, $hashedPassword);
echo "<p>نتيجة التحقق: " . ($verifyResult ? 'صحيح' : 'خطأ') . "</p>";

// اختبار كلمة مرور خاطئة
$wrongPassword = 'wrong123';
$wrongVerify = password_verify($wrongPassword, $hashedPassword);
echo "<p>اختبار كلمة مرور خاطئة: " . ($wrongVerify ? 'صحيح (خطأ!)' : 'خطأ (صحيح)') . "</p>";

echo "<hr>";

// اختبار اتصال قاعدة البيانات
require_once 'config.php';

try {
    $pdo = connectDB();
    if ($pdo) {
        echo "<p>✅ اتصال قاعدة البيانات: نجح</p>";

        // اختبار استعلام بسيط
        $stmt = $pdo->query("SELECT 1");
        $result = $stmt->fetch();
        echo "<p>✅ اختبار الاستعلام: نجح</p>";
    } else {
        echo "<p>❌ اتصال قاعدة البيانات: فشل</p>";
    }
} catch (Exception $e) {
    echo "<p>❌ خطأ في قاعدة البيانات: " . $e->getMessage() . "</p>";
}

echo "<hr>";
echo "<p>تم الانتهاء من الاختبار</p>";
