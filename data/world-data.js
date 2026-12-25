// Cincin Vespera — Complete World Atlas Dataset (2000 x 1500 coordinate system)
window.VESPERA_DEFAULT_DATA = {
  world: {
    name: "Cincin Vespera",
    subtitle: "Atlas Dunia yang Diketahui • Era Uap, Sihir, & Pedang",
    outerWorldName: "Benua Luar (The Outer Expanse)",
    outerWorldNote:
      "Wilayah tak terpetakan di luar batas laut peta ini diperkirakan 2 hingga 3 kali lebih luas daripada seluruh Cincin Vespera—konsep dunia luar luas penuh misteri dan ancaman purba.",
    width: 2000,
    height: 1500,
    theme: "Fantasy • Steampunk • Medieval Ringan"
  },

  categories: {
    empire: { label: "Kekaisaran", color: "#d8a436", border: "#ffeaad", text: "#1c1406" },
    kingdom: { label: "Kerajaan", color: "#3d82cc", border: "#b8dcff", text: "#ffffff" },
    elf: { label: "Wilayah Elf", color: "#359e67", border: "#b2f5d1", text: "#ffffff" },
    extreme: { label: "Bahaya Extreme", color: "#c93838", border: "#ffb5b5", text: "#ffffff" },
    mystery: { label: "Legenda & Misteri", color: "#2b94a3", border: "#b3f0fa", text: "#ffffff" }
  },

  regionLabels: [
    { id: "reg-west", text: "BENUA VALENMAR", sub: "3 Kekaisaran • 7 Kerajaan", x: 645, y: 158, size: 28, style: "continent" },
    { id: "reg-desert", text: "GURUN IUNU-KEMET", sub: "Wilayah Kekaisaran Iunu-Aurum", x: 1175, y: 735, size: 18, style: "biome" },
    { id: "reg-east", text: "BENUA KALDORATH", sub: "2 Kekaisaran • 6 Kerajaan", x: 1690, y: 388, size: 23, style: "continent" },
    { id: "reg-ice", text: "Skaldheim", sub: "Tanah Beku Purba", x: 1658, y: 215, size: 15, style: "ice" },
    { id: "reg-fertile", text: "Dataran Myrrha", sub: "65% Rakyat Miskin", x: 1752, y: 775, size: 15, style: "biome" },
    { id: "reg-strait", text: "Selat Jormun", sub: "Perairan Sea Serpent", x: 1270, y: 315, size: 16, style: "sea" },
    { id: "reg-southsea", text: "Samudra Ashar", sub: "", x: 930, y: 905, size: 20, style: "sea" },
    { id: "reg-orc", text: "Kepulauan Kargath", sub: "8 Suku Besar • 19 Suku Bawahan", x: 1180, y: 1176, size: 16, style: "danger" },
    { id: "reg-anc", text: "Kepulauan Valyr-Mu", sub: "Bekas Kerajaan Kuno", x: 1720, y: 1418, size: 15, style: "danger" }
  ],

  territories: [
    {
      id: "ter-desert-empire",
      name: "Kekaisaran Iunu-Aurum (Seluruh Wilayah Gurun Iunu-Kemet)",
      type: "empire",
      color: "rgba(224, 168, 46, 0.20)",
      stroke: "#f0be52",
      dashed: false,
      points: "968,465 1110,502 1230,572 1365,565 1358,625 1275,710 1175,785 1065,818 965,785 882,702 848,642 910,624 982,598 1058,558 1044,508"
    },
    {
      id: "ter-tidal-empire",
      name: "Lingkup Kekaisaran Mareth (Utara Valenmar)",
      type: "empire",
      color: "rgba(195, 155, 75, 0.10)",
      stroke: "#cfa763",
      dashed: true,
      points: "515,245 645,165 815,175 935,215 928,285 810,330 665,365 555,360"
    },
    {
      id: "ter-west-empire",
      name: "Lingkup Kekaisaran Karn-Ferrum (Barat Valenmar)",
      type: "empire",
      color: "rgba(175, 130, 75, 0.11)",
      stroke: "#c99659",
      dashed: true,
      points: "240,280 420,255 485,365 445,495 365,610 215,595 205,455 235,345"
    },
    {
      id: "ter-elf-forest",
      name: "Rimba Aeloria (Suaka Terakhir Bangsa Elf)",
      type: "elf",
      color: "rgba(53, 158, 103, 0.22)",
      stroke: "#57d996",
      dashed: false,
      points: "448,680 482,608 556,584 612,648 648,746 592,768 512,738"
    },
    {
      id: "ter-frost-empire",
      name: "Kekaisaran Vornfrost (Tanah Beku Skaldheim)",
      type: "empire",
      color: "rgba(130, 195, 235, 0.18)",
      stroke: "#9fd8f7",
      dashed: false,
      points: "1532,300 1518,215 1538,140 1605,112 1692,126 1768,185 1826,252 1842,326 1806,362 1715,326 1614,322 1555,332"
    },
    {
      id: "ter-fertile-south",
      name: "Dataran Myrrha (Kekaisaran Myrrha & 4 Kerajaan)",
      type: "kingdom",
      color: "rgba(92, 168, 108, 0.12)",
      stroke: "#7ec98e",
      dashed: true,
      points: "1575,355 1705,340 1815,380 1850,515 1865,675 1805,845 1715,875 1615,780 1585,630 1550,470"
    }
  ],

  dangerZones: [
    {
      id: "dz-orc-dragon",
      name: "ZONA BAHAYA EXTREME — Kepulauan Orc & Suaka 3 Naga Kuno",
      level: "EXTREME",
      desc: "Wilayah peperangan 27 suku Orc raksasa (~3m, kuat fisik & sihir) yang mengisolasi diri dari dunia luar, mengelilingi pulau penjagaan 3 Naga Kuno berdarah murni.",
      points: "848,1082 1082,1040 1190,942 1358,876 1480,910 1472,1084 1348,1132 1110,1140 848,1112"
    },
    {
      id: "dz-ancient-se",
      name: "ZONA BAHAYA EXTREME — Kepulauan Reruntuhan Valyr-Mu",
      level: "EXTREME",
      desc: "Gugusan pulau penuh misteri bekas kerajaan kuno yang hancur. Tingkat ancaman sangat tinggi bagi ekspedisi mana pun.",
      points: "1518,1212 1645,1122 1828,1094 1978,1226 1974,1372 1845,1458 1694,1394 1520,1322"
    }
  ],

  routes: [
    // LAND ROUTES (White dashed)
    { id: "rl-1", type: "land", name: "Jalur Pegunungan Barat Laut", from: "W9", to: "W7", path: "M 400 314 Q 305 352 322 461" },
    { id: "rl-2", type: "land", name: "Jalan Dataran Tinggi Utara", from: "W9", to: "K1", path: "M 400 314 Q 485 375 543 467" },
    { id: "rl-3", type: "land", name: "Jalan Pesisir Tanjung Barat", from: "W7", to: "W8", path: "M 322 461 Q 325 530 229 545" },
    { id: "rl-4", type: "land", name: "Jalan Kaki Gunung Selatan", from: "W8", to: "K3", path: "M 229 545 Q 325 568 421 559" },
    { id: "rl-5", type: "land", name: "Jalur Lembah Persimpangan", from: "K3", to: "K1", path: "M 421 559 L 543 467" },
    { id: "rl-6", type: "land", name: "Jalur Dagang Tengah Valenmar", from: "K1", to: "K2", path: "M 543 467 Q 600 460 657 459" },
    { id: "rl-7", type: "land", name: "Jalan Batu Pasang-Surut Barat (Terendam Saat Pasang)", from: "K1", to: "W4", path: "M 543 467 Q 582 390 604 304" },
    { id: "rl-8", type: "land", name: "Jalan Batu Pasang-Surut Timur (Terendam Saat Pasang)", from: "K2", to: "W4", path: "M 657 459 Q 625 385 604 304" },
    { id: "rl-9", type: "land", name: "Jalan Rimba Utara Mareth", from: "W4", to: "W5", path: "M 604 304 Q 675 330 695 232" },
    { id: "rl-10", type: "land", name: "Jalur Darat Timur Laut", from: "W5", to: "W6", path: "M 695 232 Q 798 258 907 250" },
    { id: "rl-11", type: "land", name: "Jalan Karavan Teluk–Selat", from: "K2", to: "K5", path: "M 657 459 Q 755 445 838 398" },
    { id: "rl-12", type: "land", name: "Jalur Sutra Darat Utara", from: "K5", to: "W1", path: "M 838 398 Q 995 480 1115 638" },
    { id: "rl-13", type: "land", name: "Jalur Sutra Lembah Caldmere", from: "K4", to: "W1", path: "M 885 555 Q 1020 555 1115 638" },
    { id: "rl-14", type: "land", name: "Jalan Pasir Selatan", from: "W3", to: "W1", path: "M 976 767 L 1115 638" },
    { id: "rl-15", type: "land", name: "Poros Emas Jalur Sutra (Men-Aten ↔ Bandar Syra)", from: "W1", to: "W2", path: "M 1115 638 Q 1235 628 1342 578" },
    { id: "rl-16", type: "land", name: "Jalan Gerbang Pegunungan Es", from: "E4", to: "E5", path: "M 1611 450 L 1710 513" },
    { id: "rl-17", type: "land", name: "Jalan Pajak Barat Myrrha", from: "E5", to: "E6", path: "M 1710 513 L 1621 608" },
    { id: "rl-18", type: "land", name: "Jalan Lumbung Timur Myrrha", from: "E5", to: "E8", path: "M 1710 513 L 1761 662" },
    { id: "rl-19", type: "land", name: "Jalan Pesisir Selatan Myrrha", from: "E6", to: "E7", path: "M 1621 608 L 1660 706" },
    { id: "rl-20", type: "land", name: "Jalan Ladang Selatan", from: "E7", to: "E8", path: "M 1660 706 L 1761 662" },

    // SEA ROUTES (Yellow dashed)
    { id: "rs-1", type: "sea", name: "Penyeberangan Pulau Barat Utara", from: "K6", to: "W7", path: "M 161 419 Q 230 480 322 461" },
    { id: "rs-2", type: "sea", name: "Penyeberangan Pulau Barat Selatan", from: "K6", to: "W8", path: "M 161 419 L 229 545" },
    { id: "rs-3", type: "sea", name: "Rute Laut Barat Daya Jauh", from: "W8", to: "K7b", path: "M 229 545 Q 315 895 478 1159" },
    { id: "rs-4", type: "sea", name: "Rute Teluk Barat–Meridian", from: "W8", to: "K7", path: "M 229 545 Q 370 820 715 805 T 745 1018" },
    { id: "rs-5", type: "sea", name: "Rute Utama Teluk Soren ↔ Meridian", from: "K2", to: "K7", path: "M 657 459 Q 735 725 745 1018" },
    { id: "rs-6", type: "sea", name: "Rute Teluk Soren ↔ Benteng Khamsin", from: "K2", to: "W3", path: "M 657 459 Q 765 735 976 767" },
    { id: "rs-7", type: "sea", name: "Rute Kepulauan Selatan (Driftwood ↔ Meridian)", from: "K7b", to: "K7", path: "M 478 1159 Q 595 975 745 1018" },
    { id: "rs-8", type: "sea", name: "Rute Laut Selatan Jalur Sutra", from: "K7", to: "W3", path: "M 745 1018 Q 855 880 976 767" },
    { id: "rs-9", type: "sea", name: "Pelayaran Selat Jormun Utara (Melintasi Wilayah Sea Serpent)", from: "W6", to: "E1", path: "M 907 250 Q 1220 262 1545 236" },
    { id: "rs-10", type: "sea", name: "Rute Transit Pulau Lentera → Benua Es", from: "K5b", to: "E1", path: "M 972 360 Q 1125 252 1545 236" },
    { id: "rs-11", type: "sea", name: "Jalur Sutra Utara (Bandar Syra ↔ Kekaisaran Es)", from: "W2", to: "E1", path: "M 1342 578 Q 1415 390 1545 236" },
    { id: "rs-12", type: "sea", name: "Jalur Sutra Selat Timur (Bandar Syra ↔ Coldgate)", from: "W2", to: "E4", path: "M 1342 578 Q 1520 555 1611 450" },
    { id: "rs-13", type: "sea", name: "Jalur Sutra Utama (Bandar Syra ↔ Port Oros)", from: "W2", to: "E6", path: "M 1342 578 Q 1485 605 1621 608" },
    { id: "rs-14", type: "sea", name: "Jalur Sutra Selatan (Bandar Syra ↔ Veridport)", from: "W2", to: "E7", path: "M 1342 578 Q 1470 765 1660 706" },
    { id: "rs-15", type: "sea", name: "Lingkar Pelayaran Es Utara", from: "E1", to: "E1c", path: "M 1545 236 Q 1525 185 1550 148 Q 1598 92 1656 87 Q 1720 112 1775 144 Q 1772 175 1756 200" }
  ],

  suggestedRivers: [
    // All rivers strictly flow downhill from mountain foothills -> lakes -> coastal deltas (never climbing mountains!)
    { id: "rv-1", name: "Sungai Kaki Barat → Danau Pasang-Surut", path: "M 472 395 Q 530 360 582 322" },
    { id: "rv-2", name: "Sungai Lembah Soren → Teluk Tengah", path: "M 480 438 Q 565 442 652 478" },
    { id: "rv-3", name: "Sungai Lereng Tengah → Danau Caldmere", path: "M 852 465 Q 882 496 920 510" },
    { id: "rv-4", name: "Sungai Lelehan Selatan Kaldorath → Teluk Veridia", path: "M 1675 375 Q 1668 475 1680 568 Q 1672 645 1662 715" },
    { id: "rv-5", name: "Sungai Dataran Timur Myrrha → Pesisir Tenggara", path: "M 1732 380 Q 1765 485 1748 595 Q 1780 700 1752 818" },
    { id: "rv-6", name: "Sungai Oasis Kemet → Pesisir Gurun Selatan", path: "M 1030 572 Q 1085 615 1115 642 Q 1072 715 1030 785" }
  ],

  // LOD Level 4: Micro-details revealed smoothly when zooming in close (Google Earth-style semantic zoom)
  subLabels: [
    // 8 Great Orc Clans along Kepulauan Kargath arms
    { id: "sl-orc1", text: "Klan Ur-Kragh", sub: "Pemecah Batu (Suku Besar #1)", x: 1008, y: 1094, kind: "orc", parentId: "ORC" },
    { id: "sl-orc2", text: "Klan Zulgor", sub: "Darah Bara (Suku Besar #2)", x: 1082, y: 1086, kind: "orc", parentId: "ORC" },
    { id: "sl-orc3", text: "Klan Grashnak", sub: "Tulang Besi (Suku Besar #3)", x: 1122, y: 1118, kind: "orc", parentId: "ORC" },
    { id: "sl-orc4", text: "Klan Morkai", sub: "Taring Badai (Suku Besar #4)", x: 1145, y: 1034, kind: "orc", parentId: "ORC" },
    { id: "sl-orc5", text: "Klan Drak-Vosh", sub: "Penatap Naga (Suku Besar #5)", x: 1188, y: 982, kind: "orc", parentId: "ORC" },
    { id: "sl-orc6", text: "Klan Shur-Tarak", sub: "Dukun Darah (Suku Besar #6)", x: 1236, y: 954, kind: "orc", parentId: "ORC" },
    { id: "sl-orc7", text: "Klan Kor-Magg", sub: "Raungan Guntur (Suku Besar #7)", x: 1304, y: 922, kind: "orc", parentId: "ORC" },
    { id: "sl-orc8", text: "Klan Vor-Ghal", sub: "Pemburu Karang (Suku Besar #8)", x: 1412, y: 932, kind: "orc", parentId: "ORC" },
    // Dragons & Artifacts
    { id: "sl-drg", text: "Altar Artefak Purba", sub: "Dijaga Aurexion, Vritra-Sol & Tiamara", x: 1288, y: 1044, kind: "artifact", parentId: "DRG" },
    // Desert Steampunk Empire micro-POIs (Men-Aten / Heliopolis Emas)
    { id: "sl-qad1", text: "Piramida & Artefak Iunu", sub: "Sumber Kemakmuran & Energi Uap Gurun", x: 1052, y: 584, kind: "artifact", parentId: "W1" },
    { id: "sl-qad2", text: "Distrik Obelisk & Menara Uap", sub: "Poros Jalur Sutra & Alkimia Kuningan", x: 1188, y: 676, kind: "city", parentId: "W1" },
    // Tidal Causeway at Mareth-Sal
    { id: "sl-tide", text: "Jalan Batu Pasang-Surut", sub: "Terendam Air Saat Pasang Naik", x: 604, y: 344, kind: "landmark", parentId: "W4" },
    // Elven Lake
    { id: "sl-elf", text: "Danau Cermin Suci", sub: "Sisa Sihir Kehidupan Bangsa Elf", x: 536, y: 656, kind: "elf", parentId: "ELF" },
    // Myrrha Inequality & Northern Collusion
    { id: "sl-myr1", text: "Istana Bangsawan Korup", sub: "Pusat Oligarki Dataran Myrrha", x: 1732, y: 492, kind: "city", parentId: "E5" },
    { id: "sl-myr2", text: "Distrik Jelata (65% Miskin)", sub: "Ketimpangan Kekayaan Ekstrem", x: 1688, y: 540, kind: "landmark", parentId: "E5" },
    { id: "sl-cold", text: "Celah Penyelundupan Utara", sub: "Titik Kolusi Oknum Es & Bangsawan", x: 1648, y: 422, kind: "landmark", parentId: "E4" },
    // Skaldheim Frozen Relics
    { id: "sl-ice", text: "Punggungan Artefak Es Purba", sub: "Sumber Iklim Musim Dingin Abadi", x: 1685, y: 312, kind: "artifact", parentId: "E1" },
    // Sea Serpent Offering Waters
    { id: "sl-srp", text: "Perairan Tumbal Tahunan", sub: "Persembahan Batu Sihir & Makhluk Hidup", x: 1318, y: 432, kind: "mystery", parentId: "SRP" },
    // Ancient SE Ruins
    { id: "sl-anc", text: "Puing Istana Kerajaan Kuno", sub: "Anomali Bahaya Extreme", x: 1738, y: 1236, kind: "orc", parentId: "ANC" }
  ],

  // Cinematic 3D Fly-Through World Tour + Female Storyteller Voice-Over (Bab 1–9)
  tourStops: [
    {
      id: "tour-overview",
      chapterNum: "Bab I",
      title: "Cincin Vespera — Dunia yang Diketahui",
      subtitle: "Prolog · Lingkaran Dalam Peradaban",
      narration: "Selamat datang di Cincin Vespera—sebuah dunia tempat uap kuningan, pedang baja, dan sihir purba saling bertaut. Seluruh daratan dan lautan yang kau lihat hanyalah lingkaran dalam peradaban; di balik kabut batas cakrawala terbentang Benua Luar yang luasnya 2 hingga 3 kali lipat dari dunia yang kita kenal.",
      audio: "assets/audio/bab-01.mp3?v=g38tts",
      x: 1000, y: 740, distance: 185, tiltDeg: 38, azimuthDeg: 0, sunHour: 13.5, locationId: null
    },
    {
      id: "tour-desert",
      chapterNum: "Bab II",
      title: "Men-Aten — Heliopolis Emas",
      subtitle: "Kekaisaran Iunu-Aurum · Gurun Iunu-Kemet",
      narration: "Di jantung Gurun Iunu-Kemet berdirilah Men-Aten, ibu kota Kekaisaran Iunu-Aurum. Artefak legendaris di bawah pasirnya mengubah gurun ini menjadi oasis yang sangat makmur, sementara piramida emas dan menara uapnya menjadi poros Jalur Sutra sekaligus puncak teknologi dunia.",
      audio: "assets/audio/bab-02.mp3?v=g38tts",
      x: 1118, y: 635, distance: 56, tiltDeg: 55, azimuthDeg: -20, sunHour: 16.2, locationId: "W1"
    },
    {
      id: "tour-tidal",
      chapterNum: "Bab III",
      title: "Mareth-Sal — Benteng Danau Pasang-Surut",
      subtitle: "Kekaisaran Mareth · Utara Valenmar",
      narration: "Di utara Benua Valenmar, Kekaisaran Mareth melindungi ibu kotanya di atas pulau kecil dalam danau dangkal yang mustahil dilewati kapal perang besar. Satu-satunya jalan batu buatan yang menghubungkannya dengan daratan akan tenggelam perlahan setiap kali air danau naik.",
      audio: "assets/audio/bab-03.mp3?v=g38tts",
      x: 604, y: 318, distance: 50, tiltDeg: 56, azimuthDeg: 18, sunHour: 10.5, locationId: "W4"
    },
    {
      id: "tour-elf",
      chapterNum: "Bab IV",
      title: "Rimba Aeloria — Senjakala Bangsa Elf",
      subtitle: "Suaka Terisolasi · Barat Daya Valenmar",
      narration: "Di sudut barat daya, hutan purba Rimba Aeloria melingkari sebuah danau bundar yang sunyi tanpa satu pun jalan manusia menembusnya. Di balik naungan pepohonan inilah sisa-sisa terakhir bangsa Elf bertahan hidup di ambang kepunahan.",
      audio: "assets/audio/bab-04.mp3?v=g38tts",
      x: 536, y: 668, distance: 52, tiltDeg: 54, azimuthDeg: -14, sunHour: 17.0, locationId: "ELF"
    },
    {
      id: "tour-serpent",
      chapterNum: "Bab V",
      title: "Selat Jormun — Perairan Sang Monster Laut",
      subtitle: "Legenda Nyata · Antara Dua Benua",
      narration: "Ombak dingin Selat Jormun menyimpan monster laut raksasa yang dianggap dongeng oleh kebanyakan orang, padahal ia benar-benar hidup di kedalaman. Setiap tahun, warga pesisir melarung batu sihir dan persembahan hidup demi menjaga jalur laut tetap damai.",
      audio: "assets/audio/bab-05.mp3?v=g38tts",
      x: 1300, y: 383, distance: 54, tiltDeg: 55, azimuthDeg: 15, sunHour: 15.0, locationId: "SRP"
    },
    {
      id: "tour-ice",
      chapterNum: "Bab VI",
      title: "Skaldheim — Tanah Beku Purba",
      subtitle: "Kekaisaran Vornfrost & 2 Kerajaan Pulau Es",
      narration: "Artefak dan material sihir purba membekukan utara Benua Kaldorath dalam musim dingin abadi. Di balik barisan gunung salju tajam ini berdiri Kekaisaran Vornfrost bersama dua kerajaan pulau es, dihuni manusia berpopulasi kecil namun berfisik jauh melampaui bangsa lain.",
      audio: "assets/audio/bab-06.mp3?v=g38tts",
      x: 1645, y: 210, distance: 58, tiltDeg: 58, azimuthDeg: -26, sunHour: 9.2, locationId: "E1"
    },
    {
      id: "tour-fertile",
      chapterNum: "Bab VII",
      title: "Dataran Myrrha — Kesuburan yang Terbelenggu",
      subtitle: "Kekaisaran Myrrha & 4 Kerajaan Subur",
      narration: "Tepat di selatan pegunungan es, tanah Dataran Myrrha amat subur dan berpopulasi besar—namun 65% rakyatnya hidup miskin karena kemakmurannya dieksploitasi oleh segelintir bangsawan korup yang bahkan bersekongkol dengan oknum dari utara.",
      audio: "assets/audio/bab-07.mp3?v=g38tts",
      x: 1695, y: 555, distance: 56, tiltDeg: 56, azimuthDeg: -16, sunHour: 14.5, locationId: "E5"
    },
    {
      id: "tour-orc",
      chapterNum: "Bab VIII",
      title: "Kepulauan Kargath & Suaka Tiga Naga Kuno",
      subtitle: "Zona Bahaya EXTREME · Samudra Ashar",
      narration: "Di sepanjang pulau bulan sabit, 8 suku besar dan 19 suku bawahan Orc bertinggi 3 meter saling berperang tanpa henti karena tradisi dengan kekuatan fisik serta sihir luar biasa. Di tengah teluknya berdiri pulau kecil tempat tiga Naga Kuno berdarah murni menjaga artefak legendaris.",
      audio: "assets/audio/bab-08.mp3?v=g38tts",
      x: 1215, y: 1035, distance: 56, tiltDeg: 58, azimuthDeg: 14, sunHour: 16.8, locationId: "ORC"
    },
    {
      id: "tour-ancient",
      chapterNum: "Bab IX",
      title: "Kepulauan Valyr-Mu — Misteri Kerajaan Kuno",
      subtitle: "Zona Bahaya EXTREME · Gerbang Benua Luar",
      narration: "Perjalanan berakhir di pojok tenggara, tempat Kepulauan Valyr-Mu tersembunyi tanpa satu pun rute pelayaran. Di balik karang dan kabut berbahaya inilah tersimpan puing-puing bekas kerajaan kuno—gerbang sunyi terakhir menuju samudra Benua Luar.",
      audio: "assets/audio/bab-09.mp3?v=g38tts",
      x: 1710, y: 1265, distance: 62, tiltDeg: 56, azimuthDeg: -20, sunHour: 17.5, locationId: "ANC"
    }
  ],

  locations: [
    // === WESTERN CONTINENT: 3 EMPIRES ===
    {
      id: "W1",
      code: "W1",
      name: "Men-Aten",
      mapLabel: "Men-Aten",
      polity: "Kekaisaran Iunu-Aurum (Heliopolis Emas)",
      continent: "Benua Valenmar",
      category: "empire",
      x: 1115,
      y: 638,
      danger: "Rendah",
      techLevel: 5,
      summary: "Ibukota megah bernuansa Mesir Kuno + Steampunk + Medieval; kota terkuat, terkaya, dan termaju di Cincin Vespera.",
      lore: "Dikenal juga sebagai Heliopolis Emas, Men-Aten berdiri megah di jantung Gurun Iunu-Kemet dengan perpaduan piramida bertingkat berlapis emas, obelisk kuningan, kubah uap raksasa, benteng batu pasir medieval, dan kanal oasis zamrud. Beberapa artefak legendaris yang tertimbun di bawah gurun menciptakan anomali kemakmuran luar biasa, sementara posisinya di poros Jalur Sutra darat–laut menjadikan Kekaisaran Iunu-Aurum raksasa teknologi steampunk, militer, dan ekonomi dunia.",
      artifacts: [
        "Artefak Legendaris Gurun Iunu (belum dinamai final — terinspirasi Jantung Matahari Ra & Mata Air Kemet) yang menjadikan wilayah gurun amat makmur dan memasok energi uap kekaisaran."
      ],
      highlights: [
        "Arsitektur khas: Mesir Kuno makmur + Steampunk + Medieval + Fantasy",
        "Pusat teknologi steampunk tertinggi & poros emas Jalur Sutra",
        "Menguasai 100% semenanjung Gurun Iunu-Kemet"
      ]
    },
    {
      id: "W2",
      code: "W2",
      name: "Bandar Syra",
      polity: "Kekaisaran Iunu-Aurum (Kekaisaran Gurun)",
      continent: "Benua Valenmar",
      category: "empire",
      x: 1342,
      y: 578,
      danger: "Rendah",
      techLevel: 5,
      summary: "Gerbang Jalur Sutra maritim tempat 5 rute pelayaran utama menuju Benua Timur bermuara.",
      lore: "Pelabuhan paling sibuk di seluruh Cincin Vespera. Dari tanjung timur gurun ini, armada kapal dagang Kekaisaran Iunu-Aurum berlayar menuju Kekaisaran Es di utara maupun keempat pelabuhan Dataran Subur Myrrha di timur. Mercusuar obelisk kuningan dan galangan kapal uapnya tidak pernah padam sepanjang malam.",
      artifacts: [],
      highlights: ["Simpul 5 rute laut menuju Benua Kaldorath", "Pelabuhan ekspor teknologi steampunk & rempah"]
    },
    {
      id: "W3",
      code: "W3",
      name: "Benteng Khamsin",
      polity: "Kekaisaran Iunu-Aurum (Kekaisaran Gurun)",
      continent: "Benua Valenmar",
      category: "empire",
      x: 976,
      y: 767,
      danger: "Sedang",
      techLevel: 4,
      summary: "Pelabuhan benteng selatan Kekaisaran Iunu-Aurum yang menjaga jalur dagang Samudra Ashar.",
      lore: "Dibangun dengan dinding batu pasir gelap dan menara suar menghadap Samudra Ashar, Benteng Khamsin melindungi sisi selatan Kekaisaran Iunu-Aurum sekaligus menyaring arus perdagangan dari Kerajaan Kepulauan Meridian dan Teluk Soren.",
      artifacts: [],
      highlights: ["Basis armada laut selatan Kekaisaran Iunu-Aurum", "Pos pengawasan arah Kepulauan Orc"]
    },
    {
      id: "W4",
      code: "W4",
      name: "Mareth-Sal",
      polity: "Kekaisaran Mareth (Kekaisaran Danau Pasang-Surut)",
      continent: "Benua Valenmar",
      category: "empire",
      x: 604,
      y: 304,
      danger: "Rendah",
      techLevel: 3,
      summary: "Ibukota pulau unik di dalam danau dangkal dengan jalan darat yang terendam saat air pasang.",
      lore: "Mareth-Sal berdiri di atas sebuah pulau kecil di tengah danau perairan dangkal sehingga kapal perang besar tidak pernah bisa mendekat tanpa kandas. Kota ini membangun jalan darat batu rendah (causeway) yang menghubungkannya dengan daratan utama, namun saat air danau naik, seluruh jalan tersebut tenggelam di bawah permukaan air—menjadikan ibukota ini benteng alami paling legendaris di utara Valenmar.",
      artifacts: [],
      highlights: [
        "Perairan dangkal — kapal besar tidak dapat melintas",
        "Jalan darat terendam otomatis ketika air naik",
        "Salah satu dari 3 Kekaisaran besar di Benua Utama"
      ]
    },
    {
      id: "W5",
      code: "W5",
      name: "Nordwall",
      polity: "Kekaisaran Mareth (Kekaisaran Danau Pasang-Surut)",
      continent: "Benua Valenmar",
      category: "empire",
      x: 695,
      y: 232,
      danger: "Rendah",
      techLevel: 3,
      summary: "Kota benteng pedalaman utara di jalur penghubung menuju pelabuhan Selat Jormun.",
      lore: "Mengawal jalur darat strategis di sisi utara hutan lebat, Nordwall menjadi pangkalan logistik utama Kekaisaran Mareth untuk suplai kayu, hasil tambang utara, dan pertahanan perbatasan.",
      artifacts: [],
      highlights: ["Jalur darat utama utara Valenmar"]
    },
    {
      id: "W6",
      code: "W6",
      name: "Port Vael",
      polity: "Kekaisaran Mareth (Kekaisaran Danau Pasang-Surut)",
      continent: "Benua Valenmar",
      category: "empire",
      x: 907,
      y: 250,
      danger: "Sedang",
      techLevel: 3,
      summary: "Pelabuhan timur laut Valenmar yang melayari jalur jarak jauh ke Benua Es.",
      lore: "Kapal-kapal dari Port Vael melintasi bagian utara Selat Jormun menuju Kekaisaran Vornfrost. Para pelaut di kota ini termasuk yang paling taat mempersembahkan batu sihir sebelum berlayar demi menghindari murka sang Sea Serpent.",
      artifacts: [],
      highlights: ["Gerbang pelayaran utara menuju Tanah Beku Skaldheim"]
    },
    {
      id: "W7",
      code: "W7",
      name: "Karnhold",
      polity: "Kekaisaran Karn-Ferrum (Kekaisaran Barat)",
      continent: "Benua Valenmar",
      category: "empire",
      x: 322,
      y: 461,
      danger: "Rendah",
      techLevel: 3,
      summary: "Ibukota benteng besi di kaki pegunungan barat, rival klasik Kekaisaran Gurun.",
      lore: "Berdiri kokoh di bawah bayang-bayang pegunungan barat yang kaya bijih besi dan batu bara, Kekaisaran Karn-Ferrum memadukan tradisi ksatria medieval berat dengan teknologi proto-steampunk. Mereka menjadi penyeimbang kekuatan utama bagi hegemoni Kekaisaran Iunu-Aurum.",
      artifacts: [],
      highlights: ["Pusat pertambangan besi & zirah berat", "Salah satu dari 3 Kekaisaran besar di Benua Utama"]
    },
    {
      id: "W8",
      code: "W8",
      name: "Port Corvus",
      polity: "Kekaisaran Karn-Ferrum (Kekaisaran Barat)",
      continent: "Benua Valenmar",
      category: "empire",
      x: 229,
      y: 545,
      danger: "Rendah",
      techLevel: 3,
      summary: "Pelabuhan armada barat di tanjung barat daya, pangkal rute pelayaran selatan jauh.",
      lore: "Pelabuhan strategis berbenteng gelap di ujung barat daya Valenmar. Menjadi titik pemberangkatan pelayaran panjang menuju kepulauan barat daya dan Teluk Soren, serta pelabuhan pengintai arah samudra barat.",
      artifacts: [],
      highlights: ["Armada laut utama Kekaisaran Barat"]
    },
    {
      id: "W9",
      code: "W9",
      name: "Vornpeak",
      polity: "Kekaisaran Karn-Ferrum (Kekaisaran Barat)",
      continent: "Benua Valenmar",
      category: "empire",
      x: 400,
      y: 314,
      danger: "Sedang",
      techLevel: 2,
      summary: "Kota dataran tinggi di lereng utara pegunungan barat dekat hutan barat laut.",
      lore: "Menjaga celah utara pegunungan barat serta jalur darat yang menghubungkan Kekaisaran Karn-Ferrum dengan kerajaan-kerajaan pedalaman Valenmar.",
      artifacts: [],
      highlights: ["Pos penjaga celah pegunungan barat laut"]
    },

    // === WESTERN CONTINENT: 7 KINGDOMS ===
    {
      id: "K1",
      code: "K1",
      name: "Crossmere",
      polity: "Kerajaan Valcross (Kerajaan #1)",
      continent: "Benua Valenmar",
      category: "kingdom",
      x: 543,
      y: 467,
      danger: "Rendah",
      techLevel: 2,
      summary: "Kerajaan persimpangan jalur darat di jantung barat Benua Valenmar.",
      lore: "Lima rute darat bertemu di Crossmere, menjadikannya pasar karavan, serikat pengrajin medieval, dan rumah penginapan terbesar di pedalaman barat Valenmar.",
      artifacts: [],
      highlights: ["Simpul 5 jalan darat utama Valenmar"]
    },
    {
      id: "K2",
      code: "K2",
      name: "Pelabuhan Soren",
      polity: "Kerajaan Teluk Soren (Kerajaan #2)",
      continent: "Benua Valenmar",
      category: "kingdom",
      x: 657,
      y: 459,
      danger: "Rendah",
      techLevel: 3,
      summary: "Kerajaan pelabuhan kaya di puncak teluk tengah, penghubung darat & laut selatan.",
      lore: "Menguasai teluk alami terdalam di tengah Benua Valenmar, Kerajaan Teluk Soren menikmati kemakmuran dari bea cukai kapal yang berlayar antara pedalaman, Benteng Khamsin, dan Kerajaan Kepulauan Meridian.",
      artifacts: [],
      highlights: ["Persimpangan utama jalur darat & laut tengah"]
    },
    {
      id: "K3",
      code: "K3",
      name: "Thornkeep",
      polity: "Kerajaan Thornmarch (Kerajaan #3)",
      continent: "Benua Valenmar",
      category: "kingdom",
      x: 421,
      y: 559,
      danger: "Sedang",
      techLevel: 2,
      summary: "Kerajaan perbatasan yang berdiri tepat di tepi utara Rimba Aeloria (Hutan Elf).",
      lore: "Selama berabad-abad Thornkeep menjadi kerajaan manusia terdekat dengan bangsa Elf. Kini, saat ras Elf berada di ambang kepunahan di balik hutan gelap selatan, Thornkeep terbelah antara menjaga pakta kuno atau mengincar peninggalan sihir Elf.",
      artifacts: [],
      highlights: ["Perbatasan langsung dengan wilayah Elf yang sekarat"]
    },
    {
      id: "K4",
      code: "K4",
      name: "Caldmere",
      polity: "Kerajaan Caldmere (Kerajaan #4)",
      continent: "Benua Valenmar",
      category: "kingdom",
      x: 885,
      y: 555,
      danger: "Rendah",
      techLevel: 3,
      summary: "Kerajaan lembah berdanau di perbatasan langsung Kekaisaran Iunu-Aurum.",
      lore: "Terletak di antara pegunungan tengah dan gerbang Gurun Iunu-Kemet, Caldmere adalah negara penyangga yang kaya dari arus karavan Jalur Sutra serta adopsi awal perangkat uap dari tetangga gurunnya.",
      artifacts: [],
      highlights: ["Gerbang darat utama menuju Kekaisaran Gurun"]
    },
    {
      id: "K5",
      code: "K5",
      name: "Miralis",
      polity: "Kerajaan Miralis (Kerajaan #5)",
      continent: "Benua Valenmar",
      category: "kingdom",
      x: 838,
      y: 398,
      danger: "Sedang",
      techLevel: 3,
      summary: "Kerajaan pesisir selat timur-tengah yang menjaga tradisi persembahan laut.",
      lore: "Menguasai pesisir menghadap Selat Jormun dan Pulau Lentera di seberangnya. Para pendeta dan pelaut Miralis merupakan pelaksana paling taat dari ritual tumbal tahunan bagi sang Sea Serpent.",
      artifacts: [],
      highlights: ["Pusat ritual tahunan persembahan laut Selat Jormun"]
    },
    {
      id: "K5b",
      code: "K5b",
      name: "Pulau Lentera",
      polity: "Kerajaan Miralis (Pos Transit)",
      continent: "Selat Jormun",
      category: "kingdom",
      x: 972,
      y: 360,
      danger: "Sedang",
      techLevel: 2,
      summary: "Pulau pelabuhan kecil di sisi barat Selat Jormun sebagai pos transit pelayaran timur laut.",
      lore: "Titik singgah terakhir bagi kapal dagang yang hendak menyeberangi perairan terbuka menuju Benua Es. Mercusuarnya dinyalakan dengan batu sihir untuk menuntun kapal melewati kabut selat.",
      artifacts: [],
      highlights: ["Pos transit pelayaran menuju Benua Kaldorath"]
    },
    {
      id: "K6",
      code: "K6",
      name: "Farwatch",
      polity: "Kerajaan Insula Vesper (Kerajaan #6)",
      continent: "Perairan Barat Valenmar",
      category: "kingdom",
      x: 161,
      y: 419,
      danger: "Sedang",
      techLevel: 3,
      summary: "Kerajaan pulau paling barat, rumah para navigator ulung dan pemburu rumor Benua Luar.",
      lore: "Berdiri di tepi paling barat peta yang dikenal, pelaut Farwatch adalah orang-orang pertama yang melihat kabut batas cakrawala menuju Benua Luar (The Outer Expanse). Mereka hidup dari perdagangan maritim dengan Kekaisaran Barat dan ekspedisi laut dalam.",
      artifacts: [],
      highlights: ["Pos paling barat di Cincin Vespera", "Rumor ekspedisi menuju Dunia Luar"]
    },
    {
      id: "K7",
      code: "K7",
      name: "Port Meridian",
      polity: "Kerajaan Kepulauan Meridian (Kerajaan #7)",
      continent: "Samudra Ashar",
      category: "kingdom",
      x: 745,
      y: 1018,
      danger: "Tinggi",
      techLevel: 3,
      summary: "Ibukota kerajaan kepulauan penjaga persimpangan rute laut selatan dan garis depan wilayah Orc.",
      lore: "Mengendalikan jalur maritim penting antara barat daya, Teluk Soren, dan Benteng Khamsin. Meski suku-suku Orc di timur umumnya hanya berperang antarsesama mereka, armada Meridian selalu bersiaga penuh menjaga perairan selatan.",
      artifacts: [],
      highlights: ["Simpul persimpangan 4 jalur laut selatan", "Perbatasan laut terdekat dengan Kepulauan Orc"]
    },
    {
      id: "K7b",
      code: "K7b",
      name: "Pelabuhan Driftwood",
      polity: "Kerajaan Kepulauan Meridian",
      continent: "Samudra Ashar",
      category: "kingdom",
      x: 478,
      y: 1159,
      danger: "Sedang",
      techLevel: 2,
      summary: "Pelabuhan pulau barat daya di ujung rute perdagangan laut selatan.",
      lore: "Pelabuhan singgah bagi kapal yang melayari rute panjang dari Port Corvus menuju Port Meridian, sekaligus pangkalan nelayan dan pencari bangkai kapal kuno di gugusan selatan.",
      artifacts: [],
      highlights: ["Pos dagang paling barat daya di jaringan rute laut"]
    },

    // === ELVEN FOREST ===
    {
      id: "ELF",
      code: "ELF",
      name: "Rimba Aeloria & Danau Cermin",
      mapLabel: "Rimba Aeloria",
      polity: "Suaka Terakhir Bangsa Elf (Terisolasi)",
      continent: "Benua Valenmar",
      category: "elf",
      x: 536,
      y: 668,
      danger: "Tinggi",
      techLevel: 1,
      summary: "Hutan lebat yang melingkari danau bundar—rumah terakhir bangsa Elf yang di ambang kepunahan.",
      lore: "Terisolasi tanpa satu pun jalan darat manusia yang menembusnya, Rimba Aeloria menyimpan populasi terakhir ras Elf yang kian menyusut dan hampir punah. Di jantung hutan tersembunyi sebuah danau bundar suci yang menjadi tumpuan sisa sihir kuno mereka.",
      artifacts: [],
      highlights: [
        "Ras Elf berada di ambang kepunahan",
        "Terisolasi total — tanpa jalur darat maupun laut",
        "Danau bundar di jantung rimba"
      ]
    },

    // === EASTERN CONTINENT: 2 EMPIRES + 6 KINGDOMS ===
    {
      id: "E1",
      code: "E1",
      name: "Vornheim",
      polity: "Kekaisaran Vornfrost (Kekaisaran Es Utama)",
      continent: "Benua Kaldorath — Skaldheim",
      category: "empire",
      x: 1545,
      y: 236,
      danger: "Tinggi",
      techLevel: 3,
      summary: "Ibukota Kekaisaran Es di iklim musim dingin ekstrem purba; ras manusia berfisik jauh di atas rata-rata.",
      lore: "Wilayah utara Benua Kaldorath membeku secara permanen sejak zaman purba akibat artefak dan material sihir kuno. Manusia yang bertahan hidup di Kekaisaran Vornfrost diberkahi kekuatan fisik jauh lebih tangguh dibanding penduduk wilayah lain, namun populasi mereka kecil karena cuaca ekstrem. Sebagian kalangan berkuasa dari utara diketahui bekerja sama diam-diam dengan bangsawan korup di selatan untuk mengeksploitasi kekayaan Dataran Subur Myrrha.",
      artifacts: [
        "Artefak & Material Sihir Purba Es yang membekukan belahan utara benua sejak zaman dahulu."
      ],
      highlights: [
        "Populasi kecil namun berfisik luar biasa kuat",
        "Sebagian faksi utara berkolusi mengeksploitasi wilayah subur selatan",
        "Dipisahkan pegunungan es tinggi dari Dataran Myrrha"
      ]
    },
    {
      id: "E1b",
      code: "E1b",
      name: "Skalport",
      polity: "Kekaisaran Vornfrost",
      continent: "Benua Kaldorath — Skaldheim",
      category: "empire",
      x: 1550,
      y: 148,
      danger: "Tinggi",
      techLevel: 2,
      summary: "Pelabuhan barat laut Kekaisaran Es di jalur pelayaran lingkar utara.",
      lore: "Pelabuhan pemecah es yang menghubungkan daratan utama Kekaisaran Vornfrost dengan Kerajaan Pulau Nifl-Vorn serta rute pelayaran dari Benua Valenmar.",
      artifacts: [],
      highlights: ["Armada pemecah es barat laut"]
    },
    {
      id: "E1c",
      code: "E1c",
      name: "Rimewatch",
      polity: "Kekaisaran Vornfrost",
      continent: "Benua Kaldorath — Skaldheim",
      category: "empire",
      x: 1756,
      y: 200,
      danger: "Tinggi",
      techLevel: 2,
      summary: "Pos pesisir timur Kekaisaran Es yang mengawasi laut dingin menuju Dunia Luar.",
      lore: "Benteng pantai beku tempat para prajurit berfisik baja menjaga tepian timur Skaldheim dan berdagang dengan Kerajaan Pulau Skag-Glacis.",
      artifacts: [],
      highlights: ["Pos penjaga pantai timur wilayah es"]
    },
    {
      id: "E2",
      code: "E2",
      name: "Benteng Hrim",
      polity: "Kerajaan Pulau Nifl-Vorn (Kerajaan Es #1)",
      continent: "Kepulauan Es Utara",
      category: "kingdom",
      x: 1656,
      y: 87,
      danger: "Tinggi",
      techLevel: 2,
      summary: "Kerajaan pulau es paling utara yang bertetangga langsung dengan Kekaisaran Vornfrost.",
      lore: "Salah satu dari 2 kerajaan pulau di bagian atas Benua Es. Penduduknya adalah penempa material sihir dingin dan pelaut tangguh yang terbiasa bertahan dalam badai salju ekstrem.",
      artifacts: [],
      highlights: ["Kerajaan Pulau Es Tetangga #1 (paling utara)"]
    },
    {
      id: "E3",
      code: "E3",
      name: "Pelabuhan Glacis",
      polity: "Kerajaan Pulau Skag-Glacis (Kerajaan Es #2)",
      continent: "Kepulauan Es Utara",
      category: "kingdom",
      x: 1775,
      y: 144,
      danger: "Tinggi",
      techLevel: 2,
      summary: "Kerajaan pulau es timur laut, tetangga kedua Kekaisaran Es sekaligus pos paling timur laut.",
      lore: "Berada di ujung timur laut Cincin Vespera, Kerajaan Skag-Glacis merupakan kerajaan pulau kedua di atas Benua Es yang menjaga jalur laut gletser sekaligus menjadi saksi kabut laut luar di timur laut.",
      artifacts: [],
      highlights: ["Kerajaan Pulau Es Tetangga #2 (timur laut)"]
    },
    {
      id: "E4",
      code: "E4",
      name: "Coldgate",
      polity: "Kerajaan Boreasford (Kerajaan Subur #1)",
      continent: "Benua Kaldorath — Myrrha",
      category: "kingdom",
      x: 1611,
      y: 450,
      danger: "Sedang",
      techLevel: 2,
      summary: "Kerajaan gerbang di kaki selatan pegunungan es—titik kolusi antara pihak utara dan bangsawan korup.",
      lore: "Terletak persis di selatan barisan pegunungan es pemisah dua iklim, Coldgate menjadi gerbang utama transaksi resmi maupun penyelundupan hasil bumi selatan menuju faksi-faksi utara yang bersekongkol dengan segelintir bangsawan korup.",
      artifacts: [],
      highlights: ["Titik temu kolusi pihak utara & bangsawan korup selatan"]
    },
    {
      id: "E5",
      code: "E5",
      name: "Myrrha-Polis",
      polity: "Kekaisaran Myrrha (Kekaisaran Subur Utama)",
      continent: "Benua Kaldorath — Myrrha",
      category: "empire",
      x: 1710,
      y: 513,
      danger: "Sedang",
      techLevel: 3,
      summary: "Ibukota Kekaisaran Subur yang padat penduduk: tanah amat subur, namun 65% rakyatnya miskin akibat oligarki korup.",
      lore: "Jantung Dataran Myrrha yang diberkahi kesuburan tanah jauh di atas rata-rata dan populasi yang sangat besar. Namun kemakmuran wilayah ini justru dieksploitasi oleh segelintir bangsawan korup—yang bahkan melibatkan oknum dari wilayah es utara—sehingga sekitar 65% penduduk hidup dalam kemiskinan dan ketimpangan tajam.",
      artifacts: [],
      highlights: [
        "Tanah sangat subur & populasi terbesar di Benua Timur",
        "65% penduduk miskin akibat ketimpangan & bangsawan korup",
        "Campur tangan oknum dari wilayah es utara dalam eksploitasi hasil bumi"
      ]
    },
    {
      id: "E6",
      code: "E6",
      name: "Port Oros",
      polity: "Kerajaan Oros (Kerajaan Subur #2)",
      continent: "Benua Kaldorath — Myrrha",
      category: "kingdom",
      x: 1621,
      y: 608,
      danger: "Rendah",
      techLevel: 3,
      summary: "Pelabuhan barat Dataran Myrrha yang terhubung langsung dengan Jalur Sutra Kekaisaran Gurun.",
      lore: "Pintu ekspor utama bahan pangan dan hasil bumi Dataran Myrrha menuju Bandar Syra di seberang selat. Keuntungan dagangnya mengalir deras ke peti para bangsawan, sementara buruh pelabuhannya tetap terjebak kemiskinan.",
      artifacts: [],
      highlights: ["Pelabuhan dagang utama dengan Kekaisaran Gurun"]
    },
    {
      id: "E7",
      code: "E7",
      name: "Veridport",
      polity: "Kerajaan Veridia (Kerajaan Subur #3)",
      continent: "Benua Kaldorath — Myrrha",
      category: "kingdom",
      x: 1660,
      y: 706,
      danger: "Sedang",
      techLevel: 2,
      summary: "Kerajaan pelabuhan selatan yang menyimpan ketegangan sosial tinggi akibat pajak bangsawan.",
      lore: "Pelabuhan selatan Dataran Myrrha yang jauh dari pengawasan ketat ibukota. Selain melayani perdagangan laut dengan Bandar Syra, distrik pelabuhannya mulai menjadi tempat berkumpulnya suara perlawanan rakyat jelata.",
      artifacts: [],
      highlights: ["Pelabuhan selatan Dataran Myrrha"]
    },
    {
      id: "E8",
      code: "E8",
      name: "Granarion",
      polity: "Kerajaan Demetria (Kerajaan Subur #4)",
      continent: "Benua Kaldorath — Myrrha",
      category: "kingdom",
      x: 1761,
      y: 662,
      danger: "Rendah",
      techLevel: 2,
      summary: "Lumbung pangan tersubur di pedalaman timur Kaldorath yang tercekik eksploitasi bangsawan.",
      lore: "Hamparan ladang tak berujung di Granarion sanggup memberi makan seluruh benua, tetapi sistem upeti dan monopoli bangsawan korup membuat sebagian besar petaninya tetap hidup pas-pasan.",
      artifacts: [],
      highlights: ["Lumbung pangan utama Benua Kaldorath"]
    },

    // === EXTREME DANGER, DRAGONS, SEA SERPENT & MYSTERIES ===
    {
      id: "ORC",
      code: "ORC",
      name: "Kepulauan Kargath (Wilayah Suku Orc)",
      mapLabel: "Wilayah Suku Orc",
      polity: "8 Suku Besar Utama + 19 Suku Bawahan",
      continent: "Samudra Ashar",
      category: "extreme",
      x: 1140,
      y: 1068,
      danger: "EXTREME",
      techLevel: 0,
      summary: "Wilayah terisolasi berpopulasi padat ras Orc setinggi ~3m yang saling berperang antarsuku.",
      lore: "Kepulauan berbentuk bulan sabit ini dihuni oleh sangat banyak Orc bertinggi rata-rata 3 meter yang diberkahi kekuatan fisik dan pengetahuan sihir bawaan luar biasa, namun tidak memiliki kecerdasan peradaban seperti manusia. Karena tradisi suku untuk terus saling berperang satu sama lain, mereka sepenuhnya mengabaikan dunia luar—dan tidak ada satu pun jalur pelayaran manusia yang berani mendekat.",
      artifacts: [],
      sublistTitle: "8 Suku Besar Utama (membawahi 19 Suku Kecil)",
      sublist: [
        "Klan Ur-Kragh — Pemecah Batu (sihir bumi & kekuatan fisik brutal)",
        "Klan Zulgor — Darah Bara (pejuang api & petir lengan barat)",
        "Klan Morkai — Taring Badai (penguasa pesisir utara)",
        "Klan Drak-Vosh — Penatap Naga (terdekat dengan teluk 3 naga kuno)",
        "Klan Grashnak — Tulang Besi (populasi prajurit terpadat)",
        "Klan Shur-Tarak — Dukun Darah (garis keturunan sihir bawaan terkuat)",
        "Klan Vor-Ghal — Pemburu Karang (menguasai lengan selatan)",
        "Klan Kor-Magg — Raungan Guntur (penjaga tradisi duel antar-kepala suku)"
      ],
      highlights: [
        "Tingkat Bahaya: EXTREME",
        "Rata-rata tinggi ~3 meter, fisik & sihir bawaan luar biasa",
        "8 Suku Besar Utama + 19 Suku Bawahan (total 27 suku)"
      ]
    },
    {
      id: "DRG",
      code: "DRG",
      name: "Suaka Mahkota Purba (Pulau 3 Naga Kuno)",
      mapLabel: "Pulau 3 Naga",
      labelAbove: true,
      polity: "Naga Kuno Berdarah Murni (Pureblood)",
      continent: "Teluk Kepulauan Kargath",
      category: "extreme",
      x: 1288,
      y: 1028,
      danger: "EXTREME",
      techLevel: 0,
      summary: "Pulau kecil di tengah teluk yang dihuni beberapa Naga Kuno berdarah murni penjaga Artefak Legendaris.",
      lore: "Terletak persis di jantung teluk Kepulauan Orc, pulau kecil berkarang ini adalah wilayah terlarang yang dijaga oleh beberapa Naga Kuno dengan garis darah sangat asli dan kuat. Bahkan 27 suku Orc raksasa yang mengelilingi teluk ini tidak berani mengusik suaka tempat para naga menjaga sebuah artefak legendaris purba.",
      artifacts: [
        "Artefak Legendaris Penjagaan Naga Kuno (belum dinamai final — usulan: Inti Primordial / Mahkota Matahari Purba)."
      ],
      sublistTitle: "Usulan Nama 3 Naga Kuno Berdarah Murni",
      sublist: [
        "Aurexion sang Tetua — Naga terbesar pemegang garis darah paling purba",
        "Vritra-Sol — Penjaga langit barat teluk",
        "Tiamara — Penjaga perairan dan altar artefak"
      ],
      highlights: [
        "Tingkat Bahaya: EXTREME",
        "Naga Kuno berdarah murni (Pureblood)",
        "Menyimpan Artefak Legendaris"
      ]
    },
    {
      id: "SRP",
      code: "SRP",
      name: "Perairan Sang Sea Serpent (Selat Jormun)",
      mapLabel: "Sea Serpent",
      polity: "Legenda Laut Nyata",
      continent: "Selat Jormun",
      category: "mystery",
      x: 1300,
      y: 383,
      danger: "Tinggi",
      techLevel: 0,
      summary: "Monster laut legendaris yang benar-benar ada; warga setempat rutin memberi tumbal tahunan ke laut.",
      lore: "Bagi kebanyakan rakyat biasa, sang Sea Serpent hanyalah legenda turun-temurun—padahal makhluk raksasa ini benar-benar hidup di kedalaman Selat Jormun, dan hanya segelintir tokoh legenda yang pernah melihat wujud aslinya. Setiap tahun, warga pesisir sekitar menggelar tradisi persembahan tumbal berupa batu sihir (magic stones) serta beberapa makhluk hidup ke laut agar jalur pelayaran antarbenua tetap aman.",
      artifacts: [],
      highlights: [
        "Tradisi tumbal tahunan: batu sihir & beberapa makhluk hidup",
        "Benar-benar ada, tapi hanya pernah dilihat segelintir legenda",
        "Berada di dekat rute laut antarbenua Valenmar ↔ Kaldorath"
      ]
    },
    {
      id: "ANC",
      code: "ANC",
      name: "Kepulauan Reruntuhan Valyr-Mu",
      mapLabel: "Reruntuhan Valyr-Mu",
      polity: "Bekas Kerajaan Kuno (Terlarang)",
      continent: "Samudra Tenggara",
      category: "extreme",
      x: 1700,
      y: 1265,
      danger: "EXTREME",
      techLevel: 0,
      summary: "Kepulauan misterius di pojok kanan bawah—bekas kerajaan kuno dengan tingkat bahaya Extreme.",
      lore: "Gugusan pulau sunyi tanpa satu pun rute pelayaran resmi di pojok tenggara peta. Di balik kabut dan karangnya tersimpan misteri serta puing-puing bekas kerajaan kuno yang pernah berdiri megah sebelum musnah oleh sebab yang belum terungkap.",
      artifacts: ["Diduga menyimpan peninggalan & misteri bekas kerajaan kuno."],
      highlights: [
        "Tingkat Bahaya: EXTREME",
        "Bekas kerajaan kuno & zona misteri penuh bahaya",
        "Tanpa rute pelayaran manusia"
      ]
    },
    {
      id: "MYS",
      code: "MYS",
      name: "Atol Cincin Kuno",
      polity: "Wilayah Tak Terjamah",
      continent: "Perairan Barat Daya",
      category: "mystery",
      x: 150,
      y: 885,
      danger: "Tinggi",
      techLevel: 0,
      summary: "Pulau berbentuk cincin berlubang di barat daya—misteri tak berpenghuni di tepi laut luar.",
      lore: "Berbentuk menyerupai kaldera raksasa atau benteng cincin purba yang tenggelam separuh, pulau tak berpenghuni ini dihindari jalur kapal dagang. Para pelaut Farwatch menyebutnya sebagai salah satu penanda batas sebelum perairan menuju Dunia Luar.",
      artifacts: [],
      highlights: [
        "Bentuk cincin alami/purba yang mencolok",
        "Dekat dengan perbatasan barat menuju Benua Luar"
      ]
    }
  ]
};
