<?php
/**
 * American School Dahod — Lightweight CMS & Theme API for GoDaddy PHP Hosting
 * Stores site content & theme settings in data/site-data.json and uploaded photos in uploads/.
 */

declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

$DATA_DIR = __DIR__ . '/data';
$UPLOAD_DIR = __DIR__ . '/uploads';
$SITE_FILE = $DATA_DIR . '/site-data.json';
$AUTH_FILE = $DATA_DIR . '/admin-auth.json';

if (!is_dir($DATA_DIR)) {
    @mkdir($DATA_DIR, 0755, true);
}
if (!is_dir($UPLOAD_DIR)) {
    @mkdir($UPLOAD_DIR, 0755, true);
}

// Configure secure session cookies
if (session_status() === PHP_SESSION_NONE) {
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['SERVER_PORT'] ?? '') === '443');
    session_set_cookie_params([
        'lifetime' => 86400 * 7,
        'path' => '/',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function respond(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readJsonFile(string $path): ?array {
    if (!is_file($path)) {
        return null;
    }
    $raw = file_get_contents($path);
    if ($raw === false || $raw === '') {
        return null;
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : null;
}

function writeJsonFile(string $path, array $data): bool {
    $encoded = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($encoded === false) {
        return false;
    }
    $tmp = $path . '.tmp';
    if (file_put_contents($tmp, $encoded, LOCK_EX) === false) {
        return false;
    }
    return rename($tmp, $path);
}

function getRequestJson(): array {
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function isAuthenticated(): bool {
    return !empty($_SESSION['asd_admin_logged_in']) && !empty($_SESSION['asd_admin_user']);
}

function ensureCsrfToken(): string {
    if (empty($_SESSION['asd_csrf'])) {
        $_SESSION['asd_csrf'] = bin2hex(random_bytes(24));
    }
    return $_SESSION['asd_csrf'];
}

function requireAdmin(): void {
    if (!isAuthenticated()) {
        respond(401, ['ok' => false, 'error' => 'Authentication required.']);
    }
    $headerToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $sessionToken = $_SESSION['asd_csrf'] ?? '';
    if ($sessionToken === '' || !hash_equals($sessionToken, $headerToken)) {
        respond(403, ['ok' => false, 'error' => 'Invalid security token. Please refresh and try again.']);
    }
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// 1. Public endpoint: return current site data (no secrets)
if ($action === 'public' && $method === 'GET') {
    $siteData = readJsonFile($SITE_FILE);
    if ($siteData === null) {
        respond(404, ['ok' => false, 'error' => 'Site data not found.']);
    }
    respond(200, ['ok' => true, 'data' => $siteData]);
}

// 2. Auth status check (also reveals whether initial setup is needed)
if ($action === 'status' && $method === 'GET') {
    $auth = readJsonFile($AUTH_FILE);
    $needsSetup = ($auth === null || empty($auth['username']) || empty($auth['passwordHash']));
    respond(200, [
        'ok' => true,
        'phpBackend' => true,
        'needsSetup' => $needsSetup,
        'authenticated' => isAuthenticated(),
        'username' => isAuthenticated() ? $_SESSION['asd_admin_user'] : null,
        'csrfToken' => ensureCsrfToken(),
    ]);
}

// 3. First-time admin setup (only allowed when admin-auth.json doesn't exist yet)
if ($action === 'setup' && $method === 'POST') {
    $existing = readJsonFile($AUTH_FILE);
    if ($existing !== null && !empty($existing['passwordHash'])) {
        respond(403, ['ok' => false, 'error' => 'Admin account is already configured. Please log in.']);
    }
    $body = getRequestJson();
    $username = trim((string)($body['username'] ?? 'admin'));
    $password = (string)($body['password'] ?? '');
    if ($username === '' || strlen($username) < 3) {
        respond(400, ['ok' => false, 'error' => 'Username must be at least 3 characters.']);
    }
    if (strlen($password) < 6) {
        respond(400, ['ok' => false, 'error' => 'Password must be at least 6 characters.']);
    }
    $saved = writeJsonFile($AUTH_FILE, [
        'username' => $username,
        'passwordHash' => password_hash($password, PASSWORD_DEFAULT),
        'updatedAt' => gmdate('c'),
    ]);
    if (!$saved) {
        respond(500, ['ok' => false, 'error' => 'Could not save admin credentials. Check folder permissions on data/.']);
    }
    session_regenerate_id(true);
    $_SESSION['asd_admin_logged_in'] = true;
    $_SESSION['asd_admin_user'] = $username;
    $token = ensureCsrfToken();
    respond(200, ['ok' => true, 'username' => $username, 'csrfToken' => $token]);
}

// 4. Login
if ($action === 'login' && $method === 'POST') {
    $auth = readJsonFile($AUTH_FILE);
    if ($auth === null || empty($auth['passwordHash'])) {
        respond(400, ['ok' => false, 'error' => 'Admin account not set up yet.']);
    }
    $body = getRequestJson();
    $username = trim((string)($body['username'] ?? ''));
    $password = (string)($body['password'] ?? '');
    if (!hash_equals((string)$auth['username'], $username) || !password_verify($password, (string)$auth['passwordHash'])) {
        respond(401, ['ok' => false, 'error' => 'Invalid username or password.']);
    }
    session_regenerate_id(true);
    $_SESSION['asd_admin_logged_in'] = true;
    $_SESSION['asd_admin_user'] = $username;
    $token = ensureCsrfToken();
    respond(200, ['ok' => true, 'username' => $username, 'csrfToken' => $token]);
}

// 5. Logout
if ($action === 'logout' && $method === 'POST') {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', (bool)$params['secure'], (bool)$params['httponly']);
    }
    session_destroy();
    respond(200, ['ok' => true]);
}

// 6. Save full site configuration (Theme + Content + Media metadata)
if ($action === 'save' && $method === 'POST') {
    requireAdmin();
    $body = getRequestJson();
    if (!isset($body['data']) || !is_array($body['data'])) {
        respond(400, ['ok' => false, 'error' => 'Missing site data payload.']);
    }
    if (!writeJsonFile($SITE_FILE, $body['data'])) {
        respond(500, ['ok' => false, 'error' => 'Failed to write data/site-data.json. Check folder write permissions.']);
    }
    respond(200, ['ok' => true, 'savedAt' => gmdate('c')]);
}

// 7. Upload image into uploads/
if ($action === 'upload' && $method === 'POST') {
    requireAdmin();
    if (empty($_FILES['file']) || !is_array($_FILES['file'])) {
        respond(400, ['ok' => false, 'error' => 'No image file uploaded.']);
    }
    $file = $_FILES['file'];
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        respond(400, ['ok' => false, 'error' => 'Upload failed with error code ' . (int)$file['error']]);
    }
    if (($file['size'] ?? 0) > 8 * 1024 * 1024) {
        respond(400, ['ok' => false, 'error' => 'Image must be smaller than 8 MB.']);
    }
    $tmpPath = (string)$file['tmp_name'];
    $info = @getimagesize($tmpPath);
    if ($info === false) {
        respond(400, ['ok' => false, 'error' => 'Uploaded file is not a valid image.']);
    }
    $mimeToExt = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'image/gif' => 'gif',
    ];
    $mime = $info['mime'] ?? '';
    if (!isset($mimeToExt[$mime])) {
        respond(400, ['ok' => false, 'error' => 'Only JPG, PNG, WebP, and GIF images are allowed.']);
    }
    $ext = $mimeToExt[$mime];
    $safeName = 'asd_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
    $destPath = $UPLOAD_DIR . '/' . $safeName;
    if (!move_uploaded_file($tmpPath, $destPath)) {
        respond(500, ['ok' => false, 'error' => 'Could not move uploaded file to uploads/.']);
    }
    respond(200, [
        'ok' => true,
        'url' => 'uploads/' . $safeName,
        'filename' => $safeName,
        'size' => (int)$file['size'],
    ]);
}

// 8. List uploaded media files
if ($action === 'media' && $method === 'GET') {
    if (!isAuthenticated()) {
        respond(401, ['ok' => false, 'error' => 'Authentication required.']);
    }
    $files = [];
    foreach (glob($UPLOAD_DIR . '/*.{jpg,jpeg,png,webp,gif}', GLOB_BRACE) ?: [] as $path) {
        $name = basename($path);
        $files[] = [
            'filename' => $name,
            'url' => 'uploads/' . $name,
            'size' => filesize($path) ?: 0,
            'modifiedAt' => date('c', filemtime($path) ?: time()),
        ];
    }
    usort($files, fn($a, $b) => strcmp($b['modifiedAt'], $a['modifiedAt']));
    respond(200, ['ok' => true, 'files' => $files]);
}

// 9. Delete an uploaded file inside uploads/
if ($action === 'delete_media' && $method === 'POST') {
    requireAdmin();
    $body = getRequestJson();
    $filename = basename((string)($body['filename'] ?? ''));
    if ($filename === '' || strpos($filename, '..') !== false) {
        respond(400, ['ok' => false, 'error' => 'Invalid filename.']);
    }
    $target = $UPLOAD_DIR . '/' . $filename;
    if (is_file($target)) {
        @unlink($target);
    }
    respond(200, ['ok' => true]);
}

// 10. Change admin username / password
if ($action === 'change_credentials' && $method === 'POST') {
    requireAdmin();
    $auth = readJsonFile($AUTH_FILE);
    $body = getRequestJson();
    $currentPassword = (string)($body['currentPassword'] ?? '');
    $newUsername = trim((string)($body['newUsername'] ?? ''));
    $newPassword = (string)($body['newPassword'] ?? '');

    if ($auth === null || !password_verify($currentPassword, (string)$auth['passwordHash'])) {
        respond(401, ['ok' => false, 'error' => 'Current password is incorrect.']);
    }
    if (strlen($newUsername) < 3) {
        respond(400, ['ok' => false, 'error' => 'New username must be at least 3 characters.']);
    }
    $hashToSave = $newPassword !== '' ? password_hash($newPassword, PASSWORD_DEFAULT) : (string)$auth['passwordHash'];
    if ($newPassword !== '' && strlen($newPassword) < 6) {
        respond(400, ['ok' => false, 'error' => 'New password must be at least 6 characters.']);
    }
    if (!writeJsonFile($AUTH_FILE, [
        'username' => $newUsername,
        'passwordHash' => $hashToSave,
        'updatedAt' => gmdate('c'),
    ])) {
        respond(500, ['ok' => false, 'error' => 'Could not update credentials.']);
    }
    $_SESSION['asd_admin_user'] = $newUsername;
    respond(200, ['ok' => true, 'username' => $newUsername]);
}

respond(400, ['ok' => false, 'error' => 'Unknown API action.']);
