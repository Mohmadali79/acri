<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

if (!isset($_GET['id'])) {
    echo json_encode(['success' => false, 'message' => 'User ID is required']);
    exit;
}

$userId = (int)$_GET['id'];

try {
    $pdo = connectDB();

    // Get user details
    $stmt = $pdo->prepare("
        SELECT id, username, email, full_name, role, created_at 
        FROM users 
        WHERE id = ?
    ");
    $stmt->execute([$userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$user) {
        echo json_encode(['success' => false, 'message' => 'المستخدم غير موجود']);
        exit;
    }

    // Format the data
    $userData = [
        'id' => $user['id'],
        'name' => $user['full_name'] ?: $user['username'],
        'email' => $user['email'],
        'role' => $user['role'],
        'created_at' => $user['created_at']
    ];

    echo json_encode([
        'success' => true,
        'data' => $userData
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>