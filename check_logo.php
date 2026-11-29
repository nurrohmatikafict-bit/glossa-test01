<?php
function dump_ascii($path, $label) {
    if (!file_exists($path)) { echo "$label not found\n"; return; }
    $img = imagecreatefrompng($path);
    $w = imagesx($img);
    $h = imagesy($img);
    echo "=== $label: {$w}x{$h} ===\n";
    $stepY = max(1, (int)($h / 24));
    $stepX = max(1, (int)($w / 50));
    for ($y = 0; $y < $h; $y += $stepY) {
        $line = '';
        for ($x = 0; $x < $w; $x += $stepX) {
            $rgba = imagecolorsforindex($img, imagecolorat($img, $x, $y));
            if ($rgba['alpha'] > 90) {
                $line .= ' ';
            } else {
                $lum = 0.299 * $rgba['red'] + 0.587 * $rgba['green'] + 0.114 * $rgba['blue'];
                $line .= ($lum < 128) ? '#' : '.';
            }
        }
        echo $line . "\n";
    }
}
dump_ascii(__DIR__ . '/assets/images/logo.png', 'logo.png');
dump_ascii(__DIR__ . '/assets/images/logo-glossa.png', 'logo-glossa.png');
