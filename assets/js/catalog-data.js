/* =========================================================
   GLOSSA - CATALOG & BEAUTY DATA
   File: assets/js/catalog-data.js
   1 Produk = 1 Foto Tetap (Ganti Undertone -> Shade & Link Shopee Berubah)
   ========================================================= */

const GLOSSA_OFFICIAL_LINKS = {
  shopeeStore: 'https://shopee.co.id/glossa.beauty',
  tiktokProfile: 'https://www.tiktok.com/@glossa.beauty9',
  instagramProfile: 'https://www.instagram.com/yourglossa'
};

const GLOSSA_DATA = {
  undertoneCoreColors: {
    Cool: {
      label: 'Cool Undertone Palette',
      description:
        'Kulit dengan rona dasar pink, kemerahan, atau kebiruan tampak paling segar dan cerah dengan warna-warna bernuansa sejuk seperti Dusty Rose, Berry, Lavender, dan Soft Blue.',
      colors: [
        { name: 'Dusty Rose', hex: '#D895A3' },
        { name: 'Berry Plum', hex: '#8E3B5E' },
        { name: 'Lavender Mist', hex: '#B8A8D8' },
        { name: 'Powder Blue', hex: '#94B8DC' },
        { name: 'Cool Taupe', hex: '#9C8E92' }
      ]
    },
    Warm: {
      label: 'Warm Undertone Palette',
      description:
        'Kulit dengan rona dasar keemasan, kuning hangat, atau peach tampak bercahaya alami dengan palet warna hangat seperti Terracotta, Warm Coral, Olive, dan Creamy Beige.',
      colors: [
        { name: 'Terracotta', hex: '#C66B4E' },
        { name: 'Warm Peach', hex: '#E69B78' },
        { name: 'Olive Sage', hex: '#7E8C54' },
        { name: 'Warm Cream', hex: '#E6D2B5' },
        { name: 'Caramel Tan', hex: '#B57B4C' }
      ]
    },
    Neutral: {
      label: 'Neutral Undertone Palette',
      description:
        'Perpaduan seimbang antara rona hangat dan sejuk membuat kulit Neutral harmonis dengan warna-warna lembut teredam (muted) seperti Rose Beige, Muted Sage, Soft Mauve, dan Sand.',
      colors: [
        { name: 'Rose Beige', hex: '#CFA096' },
        { name: 'Muted Sage', hex: '#8FA696' },
        { name: 'Soft Mauve', hex: '#B48894' },
        { name: 'Warm Sand', hex: '#D7C4AE' },
        { name: 'Cocoa Taupe', hex: '#8B7269' }
      ]
    }
  },

  faceShapePlacementTips: {
    Oval: {
      title: 'Oval Face',
      summary: 'Bentuk wajah Oval memiliki proporsi seimbang sehingga fokus riasan bertujuan mempertahankan harmoni alami wajah.',
      contour: 'Baurkan tipis di bawah tulang pipi dari arah telinga menuju tengah pipi untuk dimensi lembut.',
      blush: 'Sapukan di bagian tengah tulang pipi (apple of cheeks) lalu tarik ringan ke arah pelipis.',
      highlighter: 'Sentuhkan di puncak tulang pipi, batang hidung, dan cupid’s bow agar kulit tampak dewy.'
    },
    Round: {
      title: 'Round Face',
      summary: 'Fokus placement untuk Round Face adalah memberi efek jenjang dan definisi sudut pada sisi luar pipi.',
      contour: 'Aplikasikan di sisi luar pelipis, bawah tulang pipi dengan sudut menanjak, serta garis rahang luar.',
      blush: 'Baurkan menyudut ke atas di sepanjang tulang pipi menuju pelipis agar wajah tampak lebih tirus.',
      highlighter: 'Fokuskan di bagian tengah dahi, batang hidung, dan ujung dagu untuk menarik perhatian ke tengah.'
    },
    Square: {
      title: 'Square Face',
      summary: 'Teknik placement bertujuan melembutkan sudut rahang dan dahi yang tegas agar siluet wajah lebih halus.',
      contour: 'Baurkan di sudut luar dahi (pelipis atas) dan sudut rahang bawah secara lembut.',
      blush: 'Sapukan membulat lembut di bagian tengah pipi untuk memberi kesan rona manis dan halus.',
      highlighter: 'Aplikasikan di atas tulang pipi bagian dalam, tengah dahi, dan dagu.'
    },
    Heart: {
      title: 'Heart Face',
      summary: 'Fokus riasan adalah menyeimbangkan area dahi yang lebar dengan bagian dagu yang meruncing.',
      contour: 'Baurkan di sisi kiri-kanan pelipis, garis rambut atas, dan sedikit di ujung bawah dagu.',
      blush: 'Aplikasikan sedikit lebih rendah di bagian bawah tulang pipi agar bagian tengah wajah tampak penuh.',
      highlighter: 'Sentuhkan di puncak tulang pipi dan pangkal hidung, hindari area dahi terlalu lebar.'
    },
    Diamond: {
      title: 'Diamond Face',
      summary: 'Tulang pipi yang menonjol dilembutkan sambil memberi kesan proporsional pada dahi dan dagu.',
      contour: 'Baurkan tipis tepat di bawah bagian paling lebar tulang pipi tanpa menariknya terlalu ke dalam.',
      blush: 'Sapukan horizontal lembut di bagian depan pipi agar tulang pipi samping tidak terlihat terlalu tajam.',
      highlighter: 'Berikan kilau di bagian tengah dahi dan dagu untuk menyeimbangkan area pipi.'
    },
    Oblong: {
      title: 'Oblong Face',
      summary: 'Placement riasan diarahkan secara horizontal untuk menciptakan ilusi wajah yang lebih pendek dan penuh.',
      contour: 'Baurkan di sepanjang garis rambut dahi atas serta bagian bawah dagu.',
      blush: 'Sapukan mendatar (horizontal) dari bagian tengah pipi ke arah telinga untuk menambah lebar visual.',
      highlighter: 'Fokuskan hanya pada puncak tulang pipi samping, kurangi highlighter di dahi dan dagu.'
    }
  },

  /* =========================================================
     DAFTAR PRODUK MAKEUP (1 PRODUK = 1 FOTO UNTUK SEMUA UNDERTONE)
     Tempel URL foto dari Shopee (Copy Image Address) atau path lokal ke `image`
     ========================================================= */
  makeupProducts: [
    {
      id: 'mk-maybelline-foundation',
      brand: 'MAYBELLINE',
      category: 'Foundation',
      name: 'Fit Me Matte + Poreless Liquid Foundation',
      image: 'assets/images/maybelline-fitme.jpg',
      variants: {
        Cool: {
          shade: '115 Ivory / 118 Light Beige',
          swatchHex: '#E9C4B4',
          shopeeUrl: 'https://s.shopee.co.id/1gKH1JEWRX'
        },
        Neutral: {
          shade: '120 Classic Ivory / 125 Nude Beige',
          swatchHex: '#DCB294',
          shopeeUrl: 'https://s.shopee.co.id/4VeSP5T7uF'
        },
        Warm: {
          shade: '128 Warm Nude / 220 Natural Beige / 228 Soft Tan',
          swatchHex: '#D19A72',
          shopeeUrl: 'https://s.shopee.co.id/9pfykurNXP'
        }
      }
    },
    {
      id: 'mk-wardah-foundation',
      brand: 'WARDAH',
      category: 'Foundation',
      name: 'Colorfit Matte Foundation',
      image: 'assets/images/wardah-matte.jpg',
      variants: {
        Cool: {
          shade: '11C Pink Fair / 22N Light Ivory',
          swatchHex: '#EBC7B7',
          shopeeUrl: 'https://s.shopee.co.id/5fqPmSRMy2'
        },
        Neutral: {
          shade: '22N Light Ivory / 32N Neutral Beige',
          swatchHex: '#E0B79B',
          shopeeUrl: 'https://s.shopee.co.id/1LhQcub917'
        },
        Warm: {
          shade: '23W Warm Ivory / 33W Olive Beige',
          swatchHex: '#D8A47F',
          shopeeUrl: 'https://s.shopee.co.id/5fqPmeQ1nr'
        }
      }
    },
    {
      id: 'mk-makeover-foundation',
      brand: 'MAKE OVER',
      category: 'Foundation',
      name: 'Powerstay Weightless Liquid Foundation',
      image: 'assets/images/makeover-powerstay.jpg',
      variants: {
        Cool: {
          shade: 'C21 Pink Ivory / C31 Rosy Sand',
          swatchHex: '#E8C0B0',
          shopeeUrl: 'https://s.shopee.co.id/3VlvCYT3pa'
        },
        Neutral: {
          shade: 'N10 Marble / N30 Natural Beige',
          swatchHex: '#DDB396',
          shopeeUrl: 'https://s.shopee.co.id/6q2NB7qy4V'
        },
        Warm: {
          shade: 'W22 Warm Ivory / W33 Honey Beige',
          swatchHex: '#D29B73',
          shopeeUrl: 'https://s.shopee.co.id/8KrAxeRPM2'
        }
      }
    },
    {
      id: 'mk-somethinc-foundation',
      brand: 'SOMETHINC',
      category: 'Foundation',
      name: 'Badass Breathable 12HR Serum Foundation',
      image: 'assets/images/somethinc-badass.jpg',
      variants: {
        Cool: {
          shade: 'Perle (Light Cool) / Bijoux (Med Cool)',
          swatchHex: '#ECC8B8',
          shopeeUrl: 'https://s.shopee.co.id/2gCoD4iUme'
        },
        Neutral: {
          shade: 'Nina (Light Neutral) / Serene (Med Neutral)',
          swatchHex: '#DFB698',
          shopeeUrl: 'https://s.shopee.co.id/8VAbAPK4Lc'
        },
        Warm: {
          shade: 'Charlotte (Light-Med Warm) / Coco',
          swatchHex: '#D59F76',
          shopeeUrl: 'https://s.shopee.co.id/LotRd8wIz'
        }
      }
    },
    {
      id: 'mk-wardah-blush',
      brand: 'WARDAH',
      category: 'Blush On',
      name: 'Colorfit Cream Blush',
      image: 'assets/images/wardah-blushon.jpg',
      variants: {
        Cool: {
          shade: '02 Merry Mauve (Cool Berry-Pink)',
          swatchHex: '#C96A88',
          shopeeUrl: 'https://s.shopee.co.id/7fbUDaPm1r'
        },
        Neutral: {
          shade: '01 Sand Coral (Neutral Rose-Peach)',
          swatchHex: '#D98684',
          shopeeUrl: 'https://s.shopee.co.id/40iBpqz454'
        },
        Warm: {
          shade: '03 Summer Peach (Warm Peach)',
          swatchHex: '#E58E6B',
          shopeeUrl: 'https://s.shopee.co.id/3qOlj7ukAr'
        }
      }
    },
    {
      id: 'mk-rarebeauty-blush',
      brand: 'RARE BEAUTY',
      category: 'Blush Liquid',
      name: 'Soft Pinch Liquid Blush',
      image: 'assets/images/rarebeauty-blush.jpg',
      variants: {
        Cool: {
          shade: 'Grace / Lucky (Cool Pink-Berry)',
          swatchHex: '#D65C82',
          shopeeUrl: 'https://s.shopee.co.id/8pnRcr6Bc7'
        },
        Neutral: {
          shade: 'Hope (Nude Mauve - Neutral)',
          swatchHex: '#C87D82',
          shopeeUrl: 'https://s.shopee.co.id/9KjiBydh7i'
        },
        Warm: {
          shade: 'Joy / Worth (Warm Peach-Coral)',
          swatchHex: '#E27A5B',
          shopeeUrl: 'https://s.shopee.co.id/7puuUqjDa0'
        }
      }
    },
    {
      id: 'mk-omg-lipcream',
      brand: 'OMG (OH MY GLAM)',
      category: 'Lip Cream',
      name: 'Mattelast Lip Cream & Matte Kiss Lipstick',
      image: 'assets/images/omg-lipcream.jpg',
      variants: {
        Cool: {
          shade: '06 Sparkle / 10 Shell (Cool Berry-Pink)',
          swatchHex: '#B64E6B',
          shopeeUrl: 'https://s.shopee.co.id/8KrB3FRClH'
        },
        Neutral: {
          shade: '12 Scarlett / 13 Latte (Neutral Rosy Nude)',
          swatchHex: '#C57678',
          shopeeUrl: 'https://s.shopee.co.id/6q2NRsH8qx'
        },
        Warm: {
          shade: '04 Sunset / 15 Espresso (Warm Terracotta)',
          swatchHex: '#C25B43',
          shopeeUrl: 'https://s.shopee.co.id/5VWzjQ6618'
        }
      }
    },
    {
      id: 'mk-maybelline-lip',
      brand: 'MAYBELLINE',
      category: 'Lipstick & Lip Cream',
      name: 'Superstay Matte Ink & Color Sensational',
      image: 'assets/images/maybelline-lipmatte.jpg',
      variants: {
        Cool: {
          shade: '115 Founder / 695 Divine Wine (Cool)',
          swatchHex: '#9E3856',
          shopeeUrl: 'https://s.shopee.co.id/7AfDf8ddZC'
        },
        Neutral: {
          shade: '65 Seductress / 660 Touch of Spice',
          swatchHex: '#B96F72',
          shopeeUrl: 'https://s.shopee.co.id/AUvfogwYc4'
        },
        Warm: {
          shade: '130 Self-Starter / 657 Nude Nuance',
          swatchHex: '#B85942',
          shopeeUrl: 'https://s.shopee.co.id/7KyduqflSZ'
        }
      }
    }
  ],

  outfitItems: [
    // COOL UNDERTONE
    {
      id: 'wd-cool-tshirt',
      category: 'T-Shirt',
      targetUndertone: 'Cool',
      title: 'Essential Cotton Crew-Neck T-Shirt',
      subtitle: 'Cool Undertone • Dusty Rose / Lavender / Powder Blue',
      description: 'Kaos katun harian dengan warna sejuk yang menetralkan rona kemerahan berlebih dan membuat kulit tampak lebih bersih.',
      image: 'assets/images/tshirt-rose-beige.jpg',
      colors: ['#D895A3', '#B8A8D8', '#94B8DC'],
      colorNames: ['Dusty Rose', 'Lavender Mist', 'Powder Blue']
    },
    {
      id: 'wd-cool-kemeja',
      category: 'Kemeja',
      targetUndertone: 'Cool',
      title: 'Tailored Linen Button-Up Kemeja',
      subtitle: 'Cool Undertone • Powder Blue / Berry Plum / Cool White',
      description: 'Kemeja berkerah dan berkancing penuh untuk tampilan rapi ke kantor maupun kampus tanpa membuat kulit terlihat pucat.',
      image: 'assets/images/shirt-muted-sage.jpg',
      colors: ['#94B8DC', '#8E3B5E', '#F3F6FA'],
      colorNames: ['Powder Blue', 'Berry Plum', 'Cool White']
    },
    {
      id: 'wd-cool-blouse',
      category: 'Blouse',
      targetUndertone: 'Cool',
      title: 'Soft Pleated Feminine Blouse',
      subtitle: 'Cool Undertone • Soft Mauve / Periwinkle / Dusty Rose',
      description: 'Blouse feminin dengan potongan lembut dan lipatan rapi yang memberi kesan cerah seketika pada Cool Undertone.',
      image: 'assets/images/blouse-soft-mauve.jpg',
      colors: ['#C48BA0', '#96A6D8', '#D895A3'],
      colorNames: ['Soft Mauve', 'Periwinkle', 'Dusty Rose']
    },

    // WARM UNDERTONE
    {
      id: 'wd-warm-tshirt',
      category: 'T-Shirt',
      targetUndertone: 'Warm',
      title: 'Essential Cotton Crew-Neck T-Shirt',
      subtitle: 'Warm Undertone • Terracotta / Warm Peach / Warm Cream',
      description: 'T-Shirt katun lembut dengan nuansa hangat keemasan yang membuat rona kulit Warm tampak sehat dan bercahaya.',
      image: 'assets/images/tshirt-warm-terracotta.jpg',
      colors: ['#C66B4E', '#E69B78', '#E6D2B5'],
      colorNames: ['Terracotta', 'Warm Peach', 'Warm Cream']
    },
    {
      id: 'wd-warm-kemeja',
      category: 'Kemeja',
      targetUndertone: 'Warm',
      title: 'Tailored Linen Button-Up Kemeja',
      subtitle: 'Warm Undertone • Olive Sage / Warm Beige / Caramel Tan',
      description: 'Kemeja berkerah berkancing dengan palet earthy hangat yang menyatu harmonis dengan undertone keemasan Anda.',
      image: 'assets/images/kemeja-warm-olive-sage.jpg',
      colors: ['#7E8C54', '#DFC9AA', '#B57B4C'],
      colorNames: ['Olive Sage', 'Warm Beige', 'Caramel Tan']
    },
    {
      id: 'wd-warm-blouse',
      category: 'Blouse',
      targetUndertone: 'Warm',
      title: 'Soft Pleated Feminine Blouse',
      subtitle: 'Warm Undertone • Warm Apricot / Soft Honey / Warm Ivory',
      description: 'Blouse berpotongan anggun dalam pilihan warna hangat yang menghindarkan wajah dari kesan kusam.',
      image: 'assets/images/blouse-warm-apricot.jpg',
      colors: ['#E29572', '#D4A857', '#EFE2CE'],
      colorNames: ['Warm Apricot', 'Soft Honey', 'Warm Ivory']
    },

    // NEUTRAL UNDERTONE
    {
      id: 'wd-neutral-tshirt',
      category: 'T-Shirt',
      targetUndertone: 'Neutral',
      title: 'Essential Cotton Crew-Neck T-Shirt',
      subtitle: 'Neutral Undertone • Rose Beige / Muted Sage / Warm Sand',
      description: 'T-Shirt harian dengan warna netral teredam (muted) yang menjaga keseimbangan rona hangat dan sejuk kulit Anda.',
      image: 'assets/images/tshirt-neutral-rose-beige.jpg',
      colors: ['#CFA096', '#8FA696', '#D7C4AE'],
      colorNames: ['Rose Beige', 'Muted Sage', 'Warm Sand']
    },
    {
      id: 'wd-neutral-kemeja',
      category: 'Kemeja',
      targetUndertone: 'Neutral',
      title: 'Tailored Linen Button-Up Kemeja',
      subtitle: 'Neutral Undertone • Muted Sage / Soft Taupe / Natural Ecru',
      description: 'Kemeja linen berkerah dan berkancing depan dengan warna seimbang yang elegan untuk aktivitas formal maupun kasual.',
      image: 'assets/images/kemeja-neutral-muted-sage.jpg',
      colors: ['#8FA696', '#9D867E', '#F2ECE4'],
      colorNames: ['Muted Sage', 'Soft Taupe', 'Natural Ecru']
    },
    {
      id: 'wd-neutral-blouse',
      category: 'Blouse',
      targetUndertone: 'Neutral',
      title: 'Soft Pleated Feminine Blouse',
      subtitle: 'Neutral Undertone • Soft Mauve / Rose Beige / Muted Sage',
      description: 'Blouse ringan dengan detail lipit lembut yang menonjolkan kilau alami kulit Neutral Undertone.',
      image: 'assets/images/blouse-soft-mauve.jpg',
      colors: ['#B48894', '#CFA096', '#8FA696'],
      colorNames: ['Soft Mauve', 'Rose Beige', 'Muted Sage']
    }
  ],

  tutorials: [
    {
      id: 'vid-cool-1',
      targetUndertone: 'Cool',
      platform: 'TikTok Tutorial',
      title: 'Clean Rose Makeup Look untuk Cool Undertone',
      tag: 'Cool Undertone • Base & Berry Blush',
      image: 'assets/images/vid-cool-1-clean-rose.jpg',
      videoUrl: 'https://vt.tiktok.com/ZSs1L84GB/'
    },
    {
      id: 'vid-cool-2',
      targetUndertone: 'Cool',
      platform: 'YouTube Tutorial',
      title: 'Cara Memilih Shade Foundation & Contour Cool Tone Anti Abu-abu',
      tag: 'Cool Undertone • Shade Matching',
      image: 'assets/images/vid-cool-2-shade-foundation.jpg',
      videoUrl: 'https://youtu.be/hWZfn8cj_pA?si=Cp_Oze3dy9vxSDwK'
    },
    {
      id: 'vid-cool-3',
      targetUndertone: 'Cool',
      platform: 'TikTok Tutorial',
      title: 'Soft Pink Highlighter & Mauve Lip Combo Sehari-hari',
      tag: 'Cool Undertone • Daily Glam',
      image: 'assets/images/vid-cool-3-lip-combo.jpg',
      videoUrl: 'https://vt.tiktok.com/ZSs1exhXA/'
    },
    {
      id: 'vid-warm-1',
      targetUndertone: 'Warm',
      platform: 'TikTok Tutorial',
      title: 'Sun-Kissed Peach & Terracotta Makeup untuk Warm Undertone',
      tag: 'Warm Undertone • Peach & Bronze',
      image: 'assets/images/vid-warm-1-terracota.jpg',
      videoUrl: 'https://vt.tiktok.com/ZSs1eXAoJ/'
    },
    {
      id: 'vid-warm-2',
      targetUndertone: 'Warm',
      platform: 'YouTube Tutorial',
      title: 'Teknik Warm Bronzer & Golden Highlighter Biar Wajah Glowing',
      tag: 'Warm Undertone • Contour & Glow',
      image: 'assets/images/vid-warm-2-bronzer.jpg',
      videoUrl: 'https://youtube.com/shorts/uSkKgFkGuPw?si=rZxQaj9YvssU2zZ5'
    },
    {
      id: 'vid-warm-3',
      targetUndertone: 'Warm',
      platform: 'TikTok Tutorial',
      title: 'Rekomendasi Ombre Lip Terracotta & Coral untuk Kulit Hangat',
      tag: 'Warm Undertone • Lip Combo',
      image: 'assets/images/vid-warm-3-lip-ombre.jpg',
      videoUrl: 'https://vt.tiktok.com/ZSs1duVtX/'
    },
    {
      id: 'vid-neutral-1',
      targetUndertone: 'Neutral',
      platform: 'TikTok Tutorial',
      title: 'Effortless Neutral Makeup: Rose Beige & Soft Mauve Look',
      tag: 'Neutral Undertone • Balanced Tone',
      image: 'assets/images/vid-neutral-1-effortless.jpg',
      videoUrl: 'https://vt.tiktok.com/ZSs1JrKWc/'
    },
    {
      id: 'vid-neutral-2',
      targetUndertone: 'Neutral',
      platform: 'YouTube Tutorial',
      title: 'Panduan Base Makeup Neutral Undertone Agar Tidak Terlalu Kuning/Pink',
      tag: 'Neutral Undertone • Base Guide',
      image: 'assets/images/vid-neutral-2-basemakeup.jpg',
      videoUrl: 'https://youtu.be/7ltvtqok-3g?si=FI1AedqTbqxgWs3g'
    },
    {
      id: 'vid-neutral-3',
      targetUndertone: 'Neutral',
      platform: 'TikTok Tutorial',
      title: '5 Menit Natural Campus & Office Makeup untuk Neutral Tone',
      tag: 'Neutral Undertone • Quick Routine',
      image: 'assets/images/vid-neutral-3-campus-office.jpg',
      videoUrl: 'https://vt.tiktok.com/ZSs1RDScE/'
    }
  ]
};