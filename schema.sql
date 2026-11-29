CREATE DATABASE IF NOT EXISTS glossa;
USE glossa;

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(36) NOT NULL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    email_verified_at DATETIME NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    age INT NOT NULL DEFAULT 18,
    birth_date DATE NULL,
    gender VARCHAR(30) NOT NULL DEFAULT 'not_specified',
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    avatar VARCHAR(255) NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_resets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email_code (email, code)
);

CREATE TABLE IF NOT EXISTS email_verifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    email VARCHAR(255) NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_code (user_id, code)
);

CREATE TABLE IF NOT EXISTS scan_history (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL,
    undertone VARCHAR(50) NOT NULL,
    face_shape VARCHAR(50) NULL,
    skin_tone VARCHAR(50) NULL,
    accuracy INT NOT NULL DEFAULT 95,
    recommendations TEXT NULL,
    dominant_color VARCHAR(30) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_history (user_id, created_at DESC)
);

CREATE TABLE IF NOT EXISTS rate_limits (
    rate_key VARCHAR(100) PRIMARY KEY,
    attempts INT NOT NULL DEFAULT 1,
    last_attempt INT NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(50) NOT NULL PRIMARY KEY,
    brand VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    type ENUM('makeup', 'outfit') NOT NULL DEFAULT 'makeup',
    image VARCHAR(255) NOT NULL,
    description TEXT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_type (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_affiliates (
    id INT AUTO_INCREMENT PRIMARY KEY,
    product_id VARCHAR(50) NOT NULL,
    undertone ENUM('Cool', 'Neutral', 'Warm', 'All') NOT NULL,
    shade_name VARCHAR(255) NULL,
    swatch_hex VARCHAR(20) NULL,
    platform VARCHAR(50) NOT NULL DEFAULT 'Shopee',
    affiliate_url TEXT NOT NULL,
    clicks_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_product_undertone (product_id, undertone),
    INDEX idx_undertone (undertone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS affiliate_clicks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    affiliate_id INT NOT NULL,
    user_id VARCHAR(36) NULL,
    user_undertone VARCHAR(20) NULL,
    ip_address VARCHAR(45) NULL,
    user_agent VARCHAR(255) NULL,
    clicked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (affiliate_id) REFERENCES product_affiliates(id) ON DELETE CASCADE,
    INDEX idx_affiliate_clicked (affiliate_id, clicked_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS video_tutorials (
    id VARCHAR(50) NOT NULL PRIMARY KEY,
    target_undertone ENUM('Cool', 'Neutral', 'Warm', 'All') NOT NULL DEFAULT 'Neutral',
    platform VARCHAR(60) NOT NULL DEFAULT 'TikTok Tutorial',
    title VARCHAR(255) NOT NULL,
    tag VARCHAR(150) NOT NULL DEFAULT '',
    image VARCHAR(255) NULL,
    video_url TEXT NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_tutorial_undertone (target_undertone),
    INDEX idx_tutorial_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO video_tutorials (id, target_undertone, platform, title, tag, image, video_url, is_active) VALUES
('vid-cool-1', 'Cool', 'TikTok Tutorial', 'Clean Rose Makeup Look untuk Cool Undertone', 'Cool Undertone • Base & Berry Blush', 'assets/images/vid-cool-1-clean-rose.jpg', 'https://vt.tiktok.com/ZSs1L84GB/', 1),
('vid-cool-2', 'Cool', 'YouTube Tutorial', 'Cara Memilih Shade Foundation & Contour Cool Tone Anti Abu-abu', 'Cool Undertone • Shade Matching', 'assets/images/vid-cool-2-shade-foundation.jpg', 'https://youtu.be/hWZfn8cj_pA?si=Cp_Oze3dy9vxSDwK', 1),
('vid-cool-3', 'Cool', 'TikTok Tutorial', 'Soft Pink Highlighter & Mauve Lip Combo Sehari-hari', 'Cool Undertone • Daily Glam', 'assets/images/vid-cool-3-lip-combo.jpg', 'https://vt.tiktok.com/ZSs1exhXA/', 1),
('vid-warm-1', 'Warm', 'TikTok Tutorial', 'Sun-Kissed Peach & Terracotta Makeup untuk Warm Undertone', 'Warm Undertone • Peach & Bronze', 'assets/images/vid-warm-1-terracota.jpg', 'https://vt.tiktok.com/ZSs1eXAoJ/', 1),
('vid-warm-2', 'Warm', 'YouTube Tutorial', 'Teknik Warm Bronzer & Golden Highlighter Biar Wajah Glowing', 'Warm Undertone • Contour & Glow', 'assets/images/vid-warm-2-bronzer.jpg', 'https://youtube.com/shorts/uSkKgFkGuPw?si=rZxQaj9YvssU2zZ5', 1),
('vid-warm-3', 'Warm', 'TikTok Tutorial', 'Rekomendasi Ombre Lip Terracotta & Coral untuk Kulit Hangat', 'Warm Undertone • Lip Combo', 'assets/images/vid-warm-3-lip-ombre.jpg', 'https://vt.tiktok.com/ZSs1duVtX/', 1),
('vid-neutral-1', 'Neutral', 'TikTok Tutorial', 'Effortless Neutral Makeup: Rose Beige & Soft Mauve Look', 'Neutral Undertone • Balanced Tone', 'assets/images/vid-neutral-1-effortless.jpg', 'https://vt.tiktok.com/ZSs1JrKWc/', 1),
('vid-neutral-2', 'Neutral', 'YouTube Tutorial', 'Panduan Base Makeup Neutral Undertone Agar Tidak Terlalu Kuning/Pink', 'Neutral Undertone • Base Guide', 'assets/images/vid-neutral-2-basemakeup.jpg', 'https://youtu.be/7ltvtqok-3g?si=FI1AedqTbqxgWs3g', 1),
('vid-neutral-3', 'Neutral', 'TikTok Tutorial', '5 Menit Natural Campus & Office Makeup untuk Neutral Tone', 'Neutral Undertone • Quick Routine', 'assets/images/vid-neutral-3-campus-office.jpg', 'https://vt.tiktok.com/ZSs1RDScE/', 1);
