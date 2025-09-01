<?php
require_once 'php/config.php';

try {
    $pdo = connectDB();

    // Check users table
    $stmt = $pdo->query('SELECT COUNT(*) as count FROM users');
    $users = $stmt->fetch(PDO::FETCH_ASSOC);
    echo 'Users count: ' . $users['count'] . PHP_EOL;

    // Check roles table
    $stmt = $pdo->query('SELECT COUNT(*) as count FROM roles');
    $roles = $stmt->fetch(PDO::FETCH_ASSOC);
    echo 'Roles count: ' . $roles['count'] . PHP_EOL;

    // List users
    if ($users['count'] > 0) {
        echo 'Users:' . PHP_EOL;
        $stmt = $pdo->query('SELECT id, username, full_name, role FROM users');
        while ($user = $stmt->fetch(PDO::FETCH_ASSOC)) {
            echo '  - ' . $user['username'] . ' (' . $user['full_name'] . ') - ' . $user['role'] . PHP_EOL;
        }
    }

    // List roles
    if ($roles['count'] > 0) {
        echo 'Roles:' . PHP_EOL;
        $stmt = $pdo->query('SELECT id, name, description FROM roles');
        while ($role = $stmt->fetch(PDO::FETCH_ASSOC)) {
            echo '  - ' . $role['name'] . ' (' . $role['description'] . ')' . PHP_EOL;
        }
    }

} catch (Exception $e) {
    echo 'Error: ' . $e->getMessage() . PHP_EOL;
}
?>