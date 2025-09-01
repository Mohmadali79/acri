<?php
// فحص هيكل جدول المستندات
require_once 'config.php';

header('Content-Type: application/json; charset=utf-8');

try {
    $pdo = connectDB();

    // فحص هيكل الجدول
    $stmt = $pdo->query("DESCRIBE documents");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'message' => 'تم فحص هيكل الجدول',
        'columns' => $columns,
        'column_names' => array_column($columns, 'Field')
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'خطأ في فحص هيكل الجدول: ' . $e->getMessage()
    ], JSON_UNESCAPED_UNICODE);
}
?>
