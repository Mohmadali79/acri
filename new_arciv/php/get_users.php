<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'config.php';

try {
    $pdo = connectDB();

    // Get all users
    $stmt = $pdo->query("SELECT id, username as name, email, full_name, role, created_at FROM users ORDER BY created_at DESC");
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Format the data to match expected structure
    $formattedUsers = array_map(function($user) {
        return [
            'id' => $user['id'],
            'name' => $user['full_name'] ?: $user['name'],
            'email' => $user['email'],
            'role' => $user['role'],
            'created_at' => $user['created_at']
        ];
    }, $users);

    echo json_encode([
        'success' => true,
        'data' => $formattedUsers
    ]);

} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Database error: ' . $e->getMessage()
    ]);
}
?>
