<?php
header('Content-Type: application/json; charset=UTF-8');
require_once __DIR__ . '/../includes/auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? $_POST['action'] ?? 'list';

if ($action === 'track_click' && $method === 'POST') {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        $data = $_POST;
    }

    $affiliateId = intval($data['affiliate_id'] ?? 0);
    $productId = trim($data['product_id'] ?? '');
    $undertoneRaw = trim($data['undertone'] ?? '');
    $undertone = substr($undertoneRaw, 0, 20);

    // Fallback: resolve affiliate_id via product_id + undertone if card came from static catalog
    if ($affiliateId <= 0 && $productId !== '') {
        $utLookup = ucfirst(strtolower($undertoneRaw));
        if (!in_array($utLookup, ['Cool', 'Neutral', 'Warm'], true)) {
            $utLookup = 'Neutral';
        }
        $findStmt = $pdo->prepare("SELECT id FROM product_affiliates WHERE product_id = ? AND (undertone = ? OR undertone = 'All') ORDER BY FIELD(undertone, ?, 'All') LIMIT 1");
        $findStmt->execute([$productId, $utLookup, $utLookup]);
        $affiliateId = (int)($findStmt->fetchColumn() ?: 0);
    }

    if ($affiliateId > 0) {
        $existsStmt = $pdo->prepare('SELECT id FROM product_affiliates WHERE id = ? LIMIT 1');
        $existsStmt->execute([$affiliateId]);
        if (!$existsStmt->fetchColumn()) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Affiliate variant not found.']);
            exit;
        }

        $user = current_user();
        $userId = $user['id'] ?? null;
        $rawIp = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? ($_SERVER['HTTP_X_FORWARDED_FOR'] ?? ($_SERVER['REMOTE_ADDR'] ?? ''));
        $ip = substr(trim(explode(',', $rawIp)[0]), 0, 45);
        $ua = substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 255);

        try {
            $pdo->beginTransaction();

            // 1. Increment total click counter
            $stmt = $pdo->prepare('UPDATE product_affiliates SET clicks_count = clicks_count + 1 WHERE id = ?');
            $stmt->execute([$affiliateId]);

            // 2. Insert detailed log
            $logStmt = $pdo->prepare('INSERT INTO affiliate_clicks (affiliate_id, user_id, user_undertone, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)');
            $logStmt->execute([$affiliateId, $userId, $undertone, $ip, $ua]);

            $pdo->commit();
            echo json_encode(['success' => true, 'affiliate_id' => $affiliateId, 'message' => 'Click tracked successfully.']);
        } catch (PDOException $e) {
            if ($pdo->inTransaction()) $pdo->rollBack();
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => 'Gagal mencatat klik affiliate.']);
        }
        exit;
    }

    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid affiliate_id.']);
    exit;
}

function fetch_active_tutorials(PDO $pdo): array {
    try {
        $stmt = $pdo->query("SELECT id, target_undertone AS targetUndertone, platform, title, tag, COALESCE(image, '') AS image, video_url AS videoUrl FROM video_tutorials WHERE is_active = 1 ORDER BY created_at DESC, id ASC");
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    } catch (PDOException $e) {
        return [];
    }
}

if ($action === 'tutorials') {
    $tutorials = fetch_active_tutorials($pdo);
    echo json_encode(['success' => true, 'count' => count($tutorials), 'tutorials' => $tutorials]);
    exit;
}

// Action: Return all active products with full undertone variants (for frontend catalogs)
if ($action === 'all') {
    try {
        $stmt = $pdo->query("SELECT id, brand, name, category, type, image FROM products WHERE is_active = 1 ORDER BY id ASC");
        $raw = $stmt->fetchAll(PDO::FETCH_ASSOC);
        $products = [];
        foreach ($raw as $p) {
            $vStmt = $pdo->prepare("SELECT id, undertone, shade_name AS shade, swatch_hex AS swatchHex, affiliate_url AS shopeeUrl, image FROM product_affiliates WHERE product_id = ? ORDER BY FIELD(undertone, 'Cool', 'Neutral', 'Warm', 'All')");
            $vStmt->execute([$p['id']]);
            $variants = $vStmt->fetchAll(PDO::FETCH_ASSOC);
            $p['variants'] = [];
            foreach ($variants as $v) {
                $p['variants'][$v['undertone']] = $v;
            }
            $products[] = $p;
        }
        $tutorials = fetch_active_tutorials($pdo);
        echo json_encode(['success' => true, 'count' => count($products), 'products' => $products, 'tutorials' => $tutorials]);
        exit;
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'error' => 'Gagal mengambil data produk: ' . $e->getMessage()]);
        exit;
    }
}

// Default action: List products by undertone & category
$undertone = ucfirst(strtolower(trim($_GET['undertone'] ?? 'Warm')));
$validUndertones = ['Cool', 'Neutral', 'Warm'];
if (!in_array($undertone, $validUndertones, true)) {
    $undertone = 'Warm';
}

$category = trim($_GET['category'] ?? 'all');
$params = [$undertone];

$sql = "
    SELECT 
        p.id,
        p.brand,
        p.name,
        p.category,
        p.type,
        COALESCE(NULLIF(pa.image, ''), p.image) AS image,
        p.image AS default_image,
        pa.image AS variant_image,
        pa.id AS affiliate_id,
        pa.undertone,
        pa.shade_name,
        pa.swatch_hex,
        pa.platform,
        pa.affiliate_url,
        pa.clicks_count
    FROM products p
    JOIN product_affiliates pa ON p.id = pa.product_id
    WHERE p.is_active = 1 AND (pa.undertone = ? OR pa.undertone = 'All')
";

if ($category !== 'all' && $category !== '') {
    $sql .= " AND LOWER(p.category) = LOWER(?)";
    $params[] = $category;
}

$sql .= " ORDER BY p.id ASC";

try {
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'undertone' => $undertone,
        'count' => count($products),
        'products' => $products
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Gagal mengambil data produk: ' . $e->getMessage()
    ]);
}
