<?php
header('Content-Type: application/json; charset=UTF-8');
require_once __DIR__ . '/../includes/auth.php';

function get_api_payload(): array {
    $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
    if (stripos($contentType, 'application/json') !== false) {
        $raw = file_get_contents('php://input');
        $data = json_decode($raw, true);
        return is_array($data) ? $data : [];
    }
    return $_POST;
}

$action = $_GET['action'] ?? $_POST['action'] ?? 'me';
$payload = get_api_payload();

// Public actions: admin login, session check, logout
if ($action === 'login') {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        http_response_code(405);
        echo json_encode(['success' => false, 'error' => 'Metode request tidak diizinkan.']);
        exit;
    }

    $username = trim($payload['username'] ?? $payload['email'] ?? '');
    $password = $payload['password'] ?? '';

    $error = login_user($pdo, $username, $password);
    if ($error) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => $error]);
        exit;
    }

    if (!is_admin()) {
        logout_user();
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Akses ditolak: Akun Anda tidak memiliki hak administrator.']);
        exit;
    }

    echo json_encode([
        'success' => true,
        'message' => 'Login admin berhasil.',
        'user' => current_user()
    ]);
    exit;
}

if ($action === 'logout') {
    logout_user();
    echo json_encode(['success' => true, 'message' => 'Logout berhasil.']);
    exit;
}

if ($action === 'me') {
    $admin = is_admin();
    echo json_encode([
        'success' => true,
        'is_admin' => $admin,
        'user' => $admin ? current_user() : null
    ]);
    exit;
}

// All subsequent actions require active admin authentication
require_admin();

switch ($action) {
    case 'upload_image':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode POST dibutuhkan.']);
            exit;
        }

        if (empty($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Tidak ada file yang diunggah atau terjadi kesalahan upload.']);
            exit;
        }

        $file = $_FILES['image'];
        $maxSize = 5 * 1024 * 1024; // 5 MB
        if ($file['size'] > $maxSize) {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => 'Ukuran file terlalu besar. Maksimal 5 MB.']);
            exit;
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($file['tmp_name']);
        $allowed = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
            'image/gif'  => 'gif',
        ];

        if (!isset($allowed[$mime])) {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => 'Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.']);
            exit;
        }

        $ext = $allowed[$mime];
        $uploadDir = __DIR__ . '/../assets/images/uploads/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0777, true);
        }

        $fileName = 'prod_' . bin2hex(random_bytes(8)) . '_' . time() . '.' . $ext;
        $targetPath = $uploadDir . $fileName;

        if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal menyimpan file ke direktori server.']);
            exit;
        }

        $relativePath = 'assets/images/uploads/' . $fileName;
        echo json_encode([
            'success' => true,
            'message' => 'Foto produk berhasil diunggah.',
            'image_url' => $relativePath
        ]);
        break;

    case 'stats':
        try {
            $totalProducts = (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
            $totalClicks = (int)$pdo->query('SELECT COALESCE(SUM(clicks_count), 0) FROM product_affiliates')->fetchColumn();
            $totalUsers = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role != 'admin'")->fetchColumn();
            $totalScans = (int)$pdo->query('SELECT COUNT(*) FROM scan_history')->fetchColumn();
            $totalTutorials = (int)$pdo->query('SELECT COUNT(*) FROM video_tutorials')->fetchColumn();

            // Top clicked products
            $stmt = $pdo->query('
                SELECT p.name, p.brand, pa.undertone, pa.shade_name, pa.clicks_count
                FROM product_affiliates pa
                JOIN products p ON pa.product_id = p.id
                WHERE pa.clicks_count > 0
                ORDER BY pa.clicks_count DESC
                LIMIT 5
            ');
            $topClicks = $stmt->fetchAll();

            echo json_encode([
                'success' => true,
                'stats' => [
                    'total_products' => $totalProducts,
                    'total_clicks' => $totalClicks,
                    'total_users' => $totalUsers,
                    'total_scans' => $totalScans,
                    'total_tutorials' => $totalTutorials,
                    'top_clicks' => $topClicks
                ]
            ]);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal mengambil statistik: ' . $e->getMessage()]);
        }
        break;

    case 'products':
        try {
            $stmt = $pdo->query('SELECT * FROM products ORDER BY created_at DESC');
            $rawProducts = $stmt->fetchAll();

            $products = [];
            foreach ($rawProducts as $p) {
                $pid = $p['id'];
                $varStmt = $pdo->prepare('SELECT id, undertone, shade_name, swatch_hex, image, platform, affiliate_url, clicks_count FROM product_affiliates WHERE product_id = ? ORDER BY FIELD(undertone, "Cool", "Neutral", "Warm", "All")');
                $varStmt->execute([$pid]);
                $variants = $varStmt->fetchAll();

                $p['variants'] = [];
                foreach ($variants as $v) {
                    $p['variants'][$v['undertone']] = $v;
                }
                $products[] = $p;
            }

            echo json_encode([
                'success' => true,
                'count' => count($products),
                'products' => $products
            ]);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal mengambil data produk: ' . $e->getMessage()]);
        }
        break;

    case 'update_affiliate':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode POST dibutuhkan.']);
            exit;
        }

        $affiliateId = intval($payload['affiliate_id'] ?? 0);
        $affiliateUrl = trim($payload['affiliate_url'] ?? '');
        $shadeName = trim($payload['shade_name'] ?? '');
        $swatchHex = trim($payload['swatch_hex'] ?? '');
        $image = trim($payload['image'] ?? '');
        $imageVal = ($image !== '') ? $image : null;

        if ($affiliateId <= 0 || empty($affiliateUrl)) {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => 'ID varian dan URL affiliate wajib diisi.']);
            exit;
        }

        try {
            $stmt = $pdo->prepare('UPDATE product_affiliates SET affiliate_url = ?, shade_name = ?, swatch_hex = ?, image = ? WHERE id = ?');
            $stmt->execute([$affiliateUrl, $shadeName, $swatchHex, $imageVal, $affiliateId]);

            echo json_encode(['success' => true, 'message' => 'Link affiliate berhasil diperbarui.']);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal memperbarui: ' . $e->getMessage()]);
        }
        break;

    case 'update_product_all_variants':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode POST dibutuhkan.']);
            exit;
        }

        $productId = trim($payload['product_id'] ?? '');
        $name = trim($payload['name'] ?? '');
        $brand = trim($payload['brand'] ?? '');
        $category = trim($payload['category'] ?? '');
        $image = trim($payload['image'] ?? '');
        $variants = $payload['variants'] ?? [];

        if (empty($productId) || empty($name) || empty($brand)) {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => 'ID, Nama, dan Brand produk wajib diisi.']);
            exit;
        }

        try {
            $pdo->beginTransaction();

            $stmt = $pdo->prepare('UPDATE products SET name = ?, brand = ?, category = ?, image = ? WHERE id = ?');
            $stmt->execute([$name, $brand, $category, $image, $productId]);

            foreach (['Cool', 'Neutral', 'Warm'] as $ut) {
                if (isset($variants[$ut])) {
                    $v = $variants[$ut];
                    $vUrl = trim($v['affiliate_url'] ?? '');
                    if ($vUrl !== '' && !preg_match('#^https?://#i', $vUrl)) {
                        $vUrl = 'https://' . $vUrl;
                    }
                    $vShade = trim($v['shade_name'] ?? '');
                    $vHex = trim($v['swatch_hex'] ?? '#DFC4B2');
                    $vImage = trim($v['image'] ?? '');
                    $vImageVal = ($vImage !== '') ? $vImage : null;

                    // Check if row exists
                    $cStmt = $pdo->prepare('SELECT id FROM product_affiliates WHERE product_id = ? AND undertone = ? LIMIT 1');
                    $cStmt->execute([$productId, $ut]);
                    $existing = $cStmt->fetch();

                    if ($existing) {
                        $uStmt = $pdo->prepare('UPDATE product_affiliates SET affiliate_url = ?, shade_name = ?, swatch_hex = ?, image = ? WHERE id = ?');
                        $uStmt->execute([$vUrl, $vShade, $vHex, $vImageVal, $existing['id']]);
                    } else {
                        $iStmt = $pdo->prepare('INSERT INTO product_affiliates (product_id, undertone, shade_name, swatch_hex, image, affiliate_url) VALUES (?, ?, ?, ?, ?, ?)');
                        $iStmt->execute([$productId, $ut, $vShade, $vHex, $vImageVal, $vUrl]);
                    }
                }
            }

            $pdo->commit();
            echo json_encode(['success' => true, 'message' => 'Produk dan varian affiliate berhasil disimpan.']);
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal menyimpan: ' . $e->getMessage()]);
        }
        break;

    case 'toggle_active':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode POST dibutuhkan.']);
            exit;
        }

        $productId = trim($payload['product_id'] ?? '');
        $status = intval($payload['is_active'] ?? 1);

        try {
            $stmt = $pdo->prepare('UPDATE products SET is_active = ? WHERE id = ?');
            $stmt->execute([$status, $productId]);
            echo json_encode(['success' => true, 'message' => 'Status produk diperbarui.']);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal memperbarui status: ' . $e->getMessage()]);
        }
        break;

    case 'add_product':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode POST dibutuhkan.']);
            exit;
        }

        $brand = trim($payload['brand'] ?? '');
        $name = trim($payload['name'] ?? '');
        $category = trim($payload['category'] ?? 'Foundation');
        if ($category === '') $category = 'Foundation';
        $image = trim($payload['image'] ?? '');
        if ($image === '') $image = 'assets/images/logo-glossa.png';
        $variants = $payload['variants'] ?? [];

        if (empty($brand) || empty($name)) {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => 'Brand dan nama produk wajib diisi.']);
            exit;
        }

        // Generate clean unique ID within VARCHAR(50) limit (leave room for -N suffix)
        $slug = trim(strtolower(preg_replace('/[^a-zA-Z0-9]+/', '-', $brand . '-' . $name)), '-');
        if ($slug === '') $slug = 'product';
        $baseId = rtrim(substr('mk-' . $slug, 0, 42), '-');
        $cleanId = $baseId;
        $counter = 1;
        while (true) {
            $check = $pdo->prepare('SELECT COUNT(*) FROM products WHERE id = ?');
            $check->execute([$cleanId]);
            if ((int)$check->fetchColumn() === 0) break;
            $cleanId = $baseId . '-' . $counter;
            $counter++;
        }

        try {
            $pdo->beginTransaction();

            $stmt = $pdo->prepare('INSERT INTO products (id, brand, name, category, type, image, is_active) VALUES (?, ?, ?, ?, "makeup", ?, 1)');
            $stmt->execute([$cleanId, $brand, $name, $category, $image]);

            $defaultHex = ['Cool' => '#E9C4B4', 'Neutral' => '#DCB294', 'Warm' => '#D19A72'];

            foreach (['Cool', 'Neutral', 'Warm'] as $ut) {
                $v = $variants[$ut] ?? [];
                $vUrl = trim($v['affiliate_url'] ?? '');
                if ($vUrl === '') {
                    $vUrl = 'https://shopee.co.id';
                } elseif (!preg_match('#^https?://#i', $vUrl)) {
                    $vUrl = 'https://' . $vUrl;
                }
                $vShade = trim($v['shade_name'] ?? '');
                if ($vShade === '') {
                    $vShade = "Shade {$ut}";
                }
                $vHex = trim($v['swatch_hex'] ?? '');
                if ($vHex === '') {
                    $vHex = $defaultHex[$ut] ?? '#DDB396';
                }

                $vImage = trim($v['image'] ?? '');
                $vImageVal = ($vImage !== '') ? $vImage : null;

                $iStmt = $pdo->prepare('INSERT INTO product_affiliates (product_id, undertone, shade_name, swatch_hex, image, affiliate_url) VALUES (?, ?, ?, ?, ?, ?)');
                $iStmt->execute([$cleanId, $ut, $vShade, $vHex, $vImageVal, $vUrl]);
            }

            $pdo->commit();
            echo json_encode(['success' => true, 'message' => 'Produk baru berhasil ditambahkan.', 'product_id' => $cleanId]);
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal menambah produk: ' . $e->getMessage()]);
        }
        break;

    case 'delete_product':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode POST dibutuhkan.']);
            exit;
        }

        $productId = trim($payload['product_id'] ?? '');
        if (empty($productId)) {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => 'ID produk tidak boleh kosong.']);
            exit;
        }

        try {
            $pdo->beginTransaction();
            $stmt = $pdo->prepare('DELETE FROM products WHERE id = ?');
            $stmt->execute([$productId]);
            $pdo->commit();
            echo json_encode(['success' => true, 'message' => 'Produk berhasil dihapus.']);
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal menghapus produk: ' . $e->getMessage()]);
        }
        break;

    case 'tutorials':
        try {
            $stmt = $pdo->query('SELECT id, target_undertone, platform, title, tag, image, video_url, is_active, created_at, updated_at FROM video_tutorials ORDER BY created_at DESC, id ASC');
            $tutorials = $stmt->fetchAll();
            echo json_encode([
                'success' => true,
                'count' => count($tutorials),
                'tutorials' => $tutorials
            ]);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal mengambil data video tutorial: ' . $e->getMessage()]);
        }
        break;

    case 'save_tutorial':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode POST dibutuhkan.']);
            exit;
        }

        $tutorialId = trim($payload['id'] ?? '');
        $title = trim($payload['title'] ?? '');
        $platform = trim($payload['platform'] ?? 'TikTok Tutorial') ?: 'TikTok Tutorial';
        $targetUndertone = trim($payload['target_undertone'] ?? 'Neutral');
        if (!in_array($targetUndertone, ['Cool', 'Neutral', 'Warm', 'All'], true)) {
            $targetUndertone = 'Neutral';
        }
        $tag = trim($payload['tag'] ?? '');
        if ($tag === '') {
            $tag = ($targetUndertone === 'All' ? 'Semua Undertone' : $targetUndertone . ' Undertone') . ' • Tutorial Makeup';
        }
        $image = trim($payload['image'] ?? '');
        $videoUrl = trim($payload['video_url'] ?? '');

        if ($title === '' || $videoUrl === '') {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => 'Judul dan link video tutorial wajib diisi.']);
            exit;
        }

        if (!preg_match('#^https?://#i', $videoUrl)) {
            $videoUrl = 'https://' . $videoUrl;
        }
        if (!filter_var($videoUrl, FILTER_VALIDATE_URL)) {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => 'Format link video tidak valid.']);
            exit;
        }

        try {
            if ($tutorialId === '') {
                $slug = trim(strtolower(preg_replace('/[^a-zA-Z0-9]+/', '-', $title)), '-');
                if ($slug === '') $slug = 'tutorial';
                $baseId = rtrim(substr('vid-' . strtolower($targetUndertone) . '-' . $slug, 0, 42), '-');
                $cleanId = $baseId;
                $counter = 1;
                while (true) {
                    $chk = $pdo->prepare('SELECT COUNT(*) FROM video_tutorials WHERE id = ?');
                    $chk->execute([$cleanId]);
                    if ((int)$chk->fetchColumn() === 0) break;
                    $cleanId = $baseId . '-' . $counter++;
                }

                $stmt = $pdo->prepare('INSERT INTO video_tutorials (id, target_undertone, platform, title, tag, image, video_url, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)');
                $stmt->execute([$cleanId, $targetUndertone, $platform, $title, $tag, $image, $videoUrl]);
                echo json_encode(['success' => true, 'message' => 'Video tutorial berhasil ditambahkan.', 'tutorial_id' => $cleanId]);
            } else {
                $exists = $pdo->prepare('SELECT 1 FROM video_tutorials WHERE id = ? LIMIT 1');
                $exists->execute([$tutorialId]);
                if (!$exists->fetchColumn()) {
                    http_response_code(404);
                    echo json_encode(['success' => false, 'error' => 'Video tutorial tidak ditemukan.']);
                    exit;
                }

                $stmt = $pdo->prepare('UPDATE video_tutorials SET target_undertone = ?, platform = ?, title = ?, tag = ?, image = ?, video_url = ? WHERE id = ?');
                $stmt->execute([$targetUndertone, $platform, $title, $tag, $image, $videoUrl, $tutorialId]);
                echo json_encode(['success' => true, 'message' => 'Video tutorial berhasil diperbarui.', 'tutorial_id' => $tutorialId]);
            }
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal menyimpan video tutorial: ' . $e->getMessage()]);
        }
        break;

    case 'toggle_tutorial_active':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode POST dibutuhkan.']);
            exit;
        }

        $tutorialId = trim($payload['id'] ?? '');
        if ($tutorialId === '') {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => 'ID video tutorial wajib diisi.']);
            exit;
        }

        $status = intval($payload['is_active'] ?? 1) ? 1 : 0;
        try {
            $stmt = $pdo->prepare('UPDATE video_tutorials SET is_active = ? WHERE id = ?');
            $stmt->execute([$status, $tutorialId]);
            echo json_encode(['success' => true, 'message' => 'Status video tutorial diperbarui.']);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal memperbarui status tutorial: ' . $e->getMessage()]);
        }
        break;

    case 'delete_tutorial':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            http_response_code(405);
            echo json_encode(['success' => false, 'error' => 'Metode POST dibutuhkan.']);
            exit;
        }

        $tutorialId = trim($payload['id'] ?? '');
        if ($tutorialId === '') {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => 'ID video tutorial wajib diisi.']);
            exit;
        }

        try {
            $stmt = $pdo->prepare('DELETE FROM video_tutorials WHERE id = ?');
            $stmt->execute([$tutorialId]);
            echo json_encode(['success' => true, 'message' => 'Video tutorial berhasil dihapus.']);
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal menghapus video tutorial: ' . $e->getMessage()]);
        }
        break;

    default:
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Aksi admin tidak dikenal.']);
        break;
}
