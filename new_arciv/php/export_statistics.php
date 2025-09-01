<?php
// نظام الأرشفة الإلكترونية - تصدير الإحصائيات

require_once 'config.php';

try {
    $format = $_GET['format'] ?? 'pdf';

    // الحصول على البيانات من get_statistics.php
    $statisticsData = file_get_contents('http://' . $_SERVER['HTTP_HOST'] . dirname($_SERVER['PHP_SELF']) . '/get_statistics.php');
    $statistics = json_decode($statisticsData, true);

    if (!$statistics || !$statistics['success']) {
        echo generateResponse(false, 'فشل في الحصول على بيانات الإحصائيات');
        exit;
    }

    $data = $statistics['data'];

    // إنشاء محتوى التقرير
    $reportContent = createReportContent($data, $format);

    switch ($format) {
        case 'pdf':
            exportAsPDF($reportContent);
            break;
        case 'excel':
            exportAsExcel($reportContent);
            break;
        case 'csv':
            exportAsCSV($data);
            break;
        default:
            echo generateResponse(false, 'تنسيق غير مدعوم');
    }

} catch (Exception $e) {
    error_log('Export Statistics Error: ' . $e->getMessage());
    echo generateResponse(false, 'خطأ في تصدير التقرير: ' . $e->getMessage());
}

function createReportContent($data, $format) {
    $content = "تقرير الإحصائيات - نظام الأرشفة الإلكترونية\n";
    $content .= "تاريخ التقرير: " . date('Y-m-d H:i:s') . "\n\n";

    $content .= "البيانات الرئيسية:\n";
    $content .= "- إجمالي المستندات: " . $data['totalDocuments'] . "\n";
    $content .= "- عدد الفئات: " . $data['totalCategories'] . "\n";
    $content .= "- المستخدمون النشطون: " . $data['activeUsers'] . "\n";
    $content .= "- حجم التخزين: " . $data['storageUsed'] . " MB\n\n";

    $content .= "نشاط اليوم:\n";
    $content .= "- عدد الرفع: " . $data['uploadsToday'] . "\n";
    $content .= "- عدد التحميل: " . $data['downloadsToday'] . "\n";
    $content .= "- حجم التخزين اليوم: " . $data['todayStorage'] . " MB\n\n";

    $content .= "نشاط الأسبوع:\n";
    $content .= "- عدد الرفع: " . $data['weekUploads'] . "\n";
    $content .= "- عدد التحميل: " . $data['weekDownloads'] . "\n";
    $content .= "- حجم التخزين الأسبوعي: " . $data['weekStorage'] . " MB\n\n";

    $content .= "نشاط الشهر:\n";
    $content .= "- عدد الرفع: " . $data['monthUploads'] . "\n";
    $content .= "- عدد التحميل: " . $data['monthDownloads'] . "\n";
    $content .= "- حجم التخزين الشهري: " . $data['monthStorage'] . " MB\n";

    return $content;
}

function exportAsPDF($content) {
    header('Content-Type: application/pdf');
    header('Content-Disposition: attachment; filename="statistics_report_' . date('Y-m-d') . '.pdf"');

    // إنشاء PDF بسيط (يمكن تحسينه لاحقاً)
    echo $content;
}

function exportAsExcel($content) {
    header('Content-Type: application/vnd.ms-excel');
    header('Content-Disposition: attachment; filename="statistics_report_' . date('Y-m-d') . '.xls"');

    echo $content;
}

function exportAsCSV($data) {
    header('Content-Type: text/csv');
    header('Content-Disposition: attachment; filename="statistics_report_' . date('Y-m-d') . '.csv"');

    $output = fopen('php://output', 'w');

    // كتابة رؤوس الأعمدة
    fputcsv($output, ['الفترة', 'الرفع', 'التحميل', 'الحجم (MB)']);

    // كتابة البيانات
    fputcsv($output, ['اليوم', $data['todayUploads'], $data['todayDownloads'], $data['todayStorage']]);
    fputcsv($output, ['الأسبوع', $data['weekUploads'], $data['weekDownloads'], $data['weekStorage']]);
    fputcsv($output, ['الشهر', $data['monthUploads'], $data['monthDownloads'], $data['monthStorage']]);
    fputcsv($output, ['الإجمالي', $data['totalUploads'], $data['totalDownloads'], $data['totalStorage']]);

    fclose($output);
}
?>
