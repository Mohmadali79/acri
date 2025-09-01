<?php
// إعداد رأس الاستجابة ل JSON
header("Content-Type: application/json; charset=UTF-8");

// تضمين ملف الاتصال بقاعدة البيانات
require_once "db_connection.php";

// إنشاء جدول cron_jobs إذا لم يكن موجوداً
$conn->query("
    CREATE TABLE IF NOT EXISTS cron_jobs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        job_name VARCHAR(255) NOT NULL,
        description TEXT,
        last_run DATETIME,
        next_run DATETIME,
        frequency VARCHAR(50),
        status VARCHAR(50),
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        output TEXT,
        UNIQUE KEY unique_job_name (job_name)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
");

try {
    // التحقق من جدولة المهام
    $stmt = $conn->prepare("SELECT * FROM cron_jobs WHERE job_name = 'permission_management' AND status = 'active'");
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        // إذا لم يوجد جدولة، قم بإنشائها
        $stmt = $conn->prepare("
            INSERT INTO cron_jobs 
            (job_name, description, last_run, next_run, frequency, status, created_at) 
            VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 1 HOUR), 'hourly', 'active', NOW())
        ");
        $jobName = "permission_management";
        $description = "إدارة الصلاحيات تلقائياً كل ساعة";
        $stmt->bind_param("ss", $jobName, $description);
        $stmt->execute();

        echo json_encode([
            "success" => true,
            "message" => "تم إنشاء جدولة المهام لإدارة الصلاحيات",
            "job_id" => $conn->insert_id
        ]);
    } else {
        // إذا كان هناك جدولة، تحقق من وقت التشغيل التالي
        $job = $result->fetch_assoc();
        $nextRun = new DateTime($job['next_run']);
        $now = new DateTime();

        if ($now >= $nextRun) {
            // قم بتشغيل مهمة إدارة الصلاحيات
            $output = [];
            $return_var = 0;

            // تنفيذ ملف إدارة الصلاحيات
            $command = 'php ' . __DIR__ . '/permission_scheduler.php';
            exec($command, $output, $return_var);

            // تحديث وقت آخر تشغيل
            $newNextRun = date('Y-m-d H:i:s', strtotime('+1 hour'));
            $stmt = $conn->prepare("UPDATE cron_jobs SET last_run = NOW(), next_run = ?, output = ? WHERE job_name = 'permission_management'");
            $outputText = implode("
", $output);
            $stmt->bind_param("ss", $newNextRun, $outputText);
            $stmt->execute();

            echo json_encode([
                "success" => true,
                "message" => "تم تشغيل مهمة إدارة الصلاحيات بنجاح",
                "output" => $outputText,
                "next_run" => $newNextRun
            ]);
        } else {
            echo json_encode([
                "success" => true,
                "message" => "المهمة مجدولة للتشغيل في: " . $job['next_run'],
                "next_run" => $job['next_run']
            ]);
        }
    }

} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "message" => "فشل في جدولة مهام إدارة الصلاحيات: " . $e->getMessage()
    ]);
}

// إغلاق الاتصال
$conn->close();
?>