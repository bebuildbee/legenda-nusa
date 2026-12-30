// Language setting: "mix" (Indonesian with English alongside, the original), "id" (Bahasa only) or "en" (English only).
// The game keeps writing its bilingual text; this module rewrites what ends up on screen.

// English names for the database items (the sheet only has Indonesian names)
const ITEM_EN = {
  "Jamu Merah": "Red Jamu", "Jamu Oranye": "Orange Jamu", "Jamu Kuning": "Yellow Jamu", "Jamu Putih": "White Jamu", "Jamu Putih Pekat": "Strong White Jamu",
  "Rendang Sakti": "Magic Rendang", "Jamu Ajaib": "Blue Jamu", "Jamu Ajaib Pekat": "Strong Blue Jamu", "Bandrek": "Ginger Bandrek", "Jamu Pegal Linu": "Aching Jamu",
  "Jamu Hijau": "Green Jamu", "Balsem Macan": "Tiger Balm", "Jamu Tenaga Kuda": "Horsepower Jamu", "Kerupuk": "Crackers", "Wedang Jahe": "Ginger Tea",
  "Daun Sirih Ajaib": "Magic Betel Leaf", "Bunga Melati": "Jasmine Flower", "Kertas Pindah": "Fly Paper", "Tiket Pulang": "Ticket Home", "Kaca Pembesar": "Magnifier",
  "Lilin Pemanggil": "Summoning Candle", "Kunci Gerobak": "Cart Key", "Tali Rafia": "Raffia Rope", "Ayam Panggang": "Roast Chicken", "Sandal Jepit Putus": "Broken Flip-flop",
  "Botol Plastik": "Plastic Bottle", "Kaleng Bekas": "Old Can", "Bulu Ayam": "Chicken Feather", "Kulit Kerang": "Seashell", "Gigi Taring": "Fang", "Daun Kering": "Dry Leaf",
  "Kain Kafan Sobek": "Torn Shroud", "Batu Bata": "Brick", "Ban Bekas": "Old Tire", "Galon Kosong": "Empty Water Jug", "Panci Penyok": "Dented Pot", "Arang": "Charcoal",
  "Tulang Belulang": "Old Bones", "Kayu Bakar": "Firewood", "Bijih Besi": "Iron Ore", "Batu Belerang": "Sulfur Stone", "Sisik Ikan": "Fish Scale", "Bulu Elang": "Eagle Feather",
  "Ekor Tuyul": "Tuyul Tail",
  "Pisau Dapur": "Kitchen Knife", "Pisau Lipat": "Folding Knife", "Keris Mpu Gandring": "Keris of Mpu Gandring", "Cakar Besi": "Iron Claw", "Cakar Baja": "Steel Claw",
  "Kuku Macan": "Leopard Nails", "Cakar Kerambit": "Kerambit Claw", "Kuku Harimau Putih": "White Tiger Nails", "Cakar Garuda": "Garuda Claw", "Pedang Kayu": "Wooden Sword",
  "Pedang Jenawi": "Jenawi Sword", "Pedang Naga": "Dragon Sword", "Pedang Pusaka Majapahit": "Majapahit Heirloom Sword", "Golok Tebas": "Slashing Golok", "Golok Ciomas": "Ciomas Golok",
  "Kelewang Besar": "Great Klewang", "Golok Halilintar": "Thunder Golok", "Mandau Panglima": "Warlord's Mandau", "Tombak Bambu": "Bamboo Spear", "Tombak Besi": "Iron Spear",
  "Trisula": "Trident", "Tombak Cakra": "Chakra Spear", "Tombak Ombak": "Wave Spear", "Tombak Bayu Geni": "Wind-Fire Spear", "Busur Bambu": "Bamboo Bow", "Busur Rotan": "Rattan Bow",
  "Busur Tanduk": "Horn Bow", "Busur Elang": "Eagle Bow", "Busur Petir": "Lightning Bow", "Busur Cakrawala": "Horizon Bow", "Kecapi Bambu": "Bamboo Lute", "Kecapi Emas": "Golden Lute",
  "Kecapi Rembulan": "Moon Lute", "Sasando Pelangi": "Rainbow Sasando", "Kapak Kayu": "Wood Axe", "Kapak Batu": "Stone Axe", "Kapak Besi": "Iron Axe", "Kapak Perang": "War Axe",
  "Kapak Raksasa": "Giant Axe", "Kapak Raja Hutan": "Forest King Axe", "Pentungan": "Cudgel", "Gada Kayu": "Wooden Mace", "Gada Besi": "Iron Mace", "Gada Berduri": "Spiked Mace",
  "Gada Rujak Polo": "Rujak Polo Mace", "Gada Bima": "Bima's Mace", "Palu Tukang": "Builder's Hammer", "Palu Pandai": "Smith's Hammer", "Palu Godam": "Sledgehammer",
  "Palu Baja Hitam": "Black Steel Hammer", "Palu Gempa": "Quake Hammer", "Palu Gunung Merapi": "Merapi Hammer", "Tongkat Ranting": "Twig Staff", "Tongkat Rotan": "Rattan Staff",
  "Tongkat Gaharu": "Agarwood Staff", "Tongkat Kristal": "Crystal Staff", "Tongkat Bintang": "Star Staff", "Tongkat Pawang Agung": "Grand Shaman Staff", "Kantong Kain": "Cloth Pouch",
  "Kantong Kulit": "Leather Pouch", "Kantong Sutra": "Silk Pouch", "Kantong Beludru": "Velvet Pouch", "Kantong Emas": "Golden Pouch", "Kantong Seribu Takdir": "Pouch of a Thousand Fates",
  "Lilitan Kain": "Cloth Wraps", "Sarung Tinju Rotan": "Rattan Gloves", "Tinju Besi": "Iron Fist", "Tinju Baja": "Steel Fist", "Cakar Harimau": "Tiger Claw", "Tinju Tenaga Dalam": "Inner Power Fist",
  "Kaos Oblong": "T-shirt", "Rompi Kulit": "Leather Vest", "Baju Lurik": "Lurik Shirt", "Baju Zirah Rantai": "Chain Mail", "Baju Zirah Naga": "Dragon Armor",
  "Sarung Kotak-kotak": "Checkered Sarong", "Jubah Katun": "Cotton Robe", "Jubah Batik": "Batik Robe", "Jubah Sutra": "Silk Robe", "Jubah Pawang Agung": "Grand Shaman Robe",
  "Tutup Panci": "Pot Lid", "Tameng Rotan": "Rattan Shield", "Tameng Kayu Jati": "Teak Shield", "Tameng Besi": "Iron Shield", "Tameng Garuda": "Garuda Shield", "Sarung Lusuh": "Worn Sarong",
  "Selendang Katun": "Cotton Shawl", "Selendang Batik": "Batik Shawl", "Jubah Pendekar": "Warrior's Cloak", "Selendang Bidadari": "Angel's Shawl", "Sandal Jepit": "Flip-flops",
  "Sandal Bakiak": "Wooden Clogs", "Sepatu Kulit": "Leather Shoes", "Sepatu Bot Besi": "Iron Boots", "Terompah Sakti": "Magic Sandals", "Topi Caping": "Rice Hat", "Ikat Kepala": "Headband",
  "Udeng Bali": "Balinese Udeng", "Helm Proyek": "Hard Hat", "Topi Koboi Pasar": "Market Cowboy Hat", "Mahkota Raja Jawa": "Javanese King's Crown", "Topi Pawang Hujan": "Rain Shaman Hat",
  "Kacamata Hitam": "Sunglasses", "Topeng Barong": "Barong Mask", "Topeng Panji": "Panji Mask", "Tusuk Sate": "Satay Skewer", "Masker Kain": "Cloth Mask", "Tusuk Gigi": "Toothpick",
  "Kumis Palsu": "Fake Mustache", "Cincin Batu Akik": "Agate Ring", "Cincin Kecubung": "Amethyst Ring", "Cincin Bacan": "Bacan Stone Ring", "Gelang Akar Bahar": "Sea Root Bracelet",
  "Kalung Taring": "Fang Necklace", "Gelang Manik": "Bead Bracelet", "Liontin Mustika": "Mustika Pendant", "Jimat Rajah": "Rajah Talisman", "Batu Merah Delima": "Pomegranate Ruby",
  "Gelang Karet": "Rubber Band",
  // weapon and gear types (shown under item names)
  "Belati": "Dagger", "Pedang": "Sword", "Golok Besar": "Great Golok", "Tombak": "Spear", "Busur": "Bow", "Kecapi": "Lute", "Kapak": "Axe", "Gada": "Mace", "Palu": "Hammer",
  "Tongkat": "Staff", "Kantong Kartu": "Card Pouch", "Cakar": "Claw", "Baju": "Armor", "Jubah": "Robe", "Tameng": "Shield", "Selendang": "Garment", "Alas Kaki": "Shoes",
  "Kepala Atas": "Upper Headgear", "Kepala Tengah": "Middle Headgear", "Kepala Bawah": "Lower Headgear", "Aksesoris": "Accessory",
};
// NPC names and fixed UI labels (Indonesian -> English)
const FIXED_EN = {
  "Pak Kades": "Chief Kades", "Mbok Jamu": "Granny Jamu", "Pak Pandai Besi": "Smith Besi", "Mbak Sari": "Ms. Sari", "Guru Silat": "Silat Master", "Mbak Ayu": "Ms. Ayu",
  "Pak Kusir": "Driver Kusir", "Nenek Kue": "Granny Cake", "Bu Penjahit": "Mrs. Tailor", "Koh Ahong": "Mr. Ahong", "Pak Polisi": "Officer Polisi", "Mbah Karto": "Grandpa Karto",
  "Mas Gendhing": "Bro Gendhing", "Bu Siti": "Mrs. Siti", "Mbak Rina": "Ms. Rina", "Mbah Pande": "Grandpa Pande", "Bang Ucok": "Bro Ucok", "Kak Lilis": "Sis Lilis",
  "Ki Bayang": "Master Bayang", "Bang Licin": "Bro Licin", "Abah Golok": "Old Man Golok", "Pak Panji": "Sir Panji", "Pak Rimbo": "Mr. Rimbo", "Mbak Sinden": "Ms. Sinden",
  "Pak Saudagar": "Mr. Saudagar", "Bu Racik": "Mrs. Racik", "Ki Geni": "Master Geni", "Nyai Kartika": "Madam Kartika", "Mbok Usada": "Granny Usada", "Pak Harimau": "Mr. Harimau",
  "Mbah Darmo": "Grandpa Darmo", "Resi Wiku": "Sage Wiku", "Pak Nelayan": "Old Fisherman", "Jero Mangku": "Priest Mangku", "Pak Dayak": "Mr. Dayak", "Datuk Nan Tuo": "Elder Nan Tuo",
  "Mbah Maridjan": "Grandpa Maridjan", "Warga Sakit": "Sick Villager", "Penjaga Gang": "Alley Guard", "Penjual Senjata": "Weapon Seller", "Penjual Baju": "Clothing Seller",
  "Petualangan di Nusantara": "An Indonesian legends adventure", "Keluar akun": "Log out", "Pengaturan": "Settings", "Efek suara": "Sound effects", "Musik": "Music",
  "Suara": "Sound", "Main offline": "Play offline", "Masuk": "Login", "Daftar": "Register", "Mulai": "Start", "Warung": "Shop", "Tempa": "Refine",
  "Daun Kayu Putih": "Cajeput Leaves", "Pakan Biji-bijian": "Seed Feed", "Buah Segar": "Fresh Fruit", "Sayur Segar": "Fresh Greens", "Daging Segar": "Fresh Meat",
  "Rumput Gajah": "Elephant Grass", "Rumput Laut": "Seaweed", "Tulang Sapi": "Beef Bone", "Jangkrik Kering": "Dried Crickets", "Buah Merah Papua": "Red Fruit",
  "Anak": "Kid", "Telur": "Egg", "Peti Harta": "Treasure Chest", "Kartu Polos": "Blank Card", "Rambut": "Hair", "Warna rambut": "Hair color", "Wajah": "Face", "Kulit": "Skin",
  "Sawah & Desa": "Paddies & Village", "Kota & Pasar": "City & Market", "Hutan Jawa": "Java Forest", "Pantai & Pesisir": "Beach & Coast", "Rawa & Sungai": "Swamp & River",
  "Hutan Hujan Kalimantan & Sumatra": "Kalimantan & Sumatra Rainforest", "Savana & Pulau Timur": "Savanna & Eastern Isles", "Gunung & Kawah": "Mountain & Crater",
};
// English -> Indonesian for text that only exists in English (item and skill descriptions, help, labels)
const PHRASE_ID = [
  ["How to play", "Cara bermain"], ["Equipment", "Perlengkapan"], ["Quests", "Misi"], ["Settings", "Pengaturan"], ["Items", "Barang"], ["Skills", "Jurus"],
  ["Skill points", "Poin skill"], ["Light armor", "Baju ringan"], ["Heavy armor", "Zirah berat"], ["Mage robe", "Jubah penyihir"], ["Two-handed", "Dua tangan"],
  ["Takes both hands", "Pakai dua tangan"], ["Card capacity", "Kapasitas kartu"], ["all elements", "semua unsur"], ["max HP", "HP maks"], ["max SP", "SP maks"], ["Max HP", "HP maks"],
  ["move speed", "kecepatan jalan"], ["attack speed", "kecepatan serang"], ["drop rate", "peluang jatuh barang"], ["skill damage", "kerusakan jurus"],
  ["ranged damage taken", "kerusakan jarak jauh diterima"], ["damage from", "kerusakan dari"], ["damage to", "kerusakan ke"], ["damage vs", "kerusakan ke"],
  ["element", "unsur"], ["Immune to", "Kebal terhadap"], ["Restores", "Memulihkan"], ["Restore", "Pulihkan"], ["Cure", "Sembuhkan"], ["poison", "racun"], ["blind", "buta"],
  ["silence", "bisu"], ["stun", "pingsan"], ["slow", "lambat"], ["all status ailments", "semua penyakit status"], ["status ailments", "penyakit status"],
  ["bottle", "botol"], ["red", "merah"], ["orange", "oranye"], ["yellow", "kuning"], ["white", "putih"], ["blue", "biru"], ["green", "hijau"], ["concentrated", "pekat"],
  ["for (\\d+) min", "selama $1 menit"], ["for (\\d+)s", "selama $1 detik"], ["Teleport to a random spot on the map", "Pindah ke tempat acak di peta"],
  ["Return to your save point", "Kembali ke titik simpan"], ["Escape a dungeon to its entrance", "Keluar dari dungeon ke pintu masuknya"],
  ["Sell to NPC; crafting material", "Jual ke NPC; bahan kerajinan"], ["Taming item. Use it near the right monster to try to tame it.", "Barang penjinak. Pakai di dekat monster yang cocok untuk menjinakkannya."],
  ["Pet food. Feed your pet from its menu", "Makanan peliharaan. Beri makan dari menu peliharaan"], ["Refines Weapon Lv (\\d) at", "Untuk menempa senjata Lv $1 di"],
  ["Refines all armor", "Untuk menempa semua pelindung"], ["Blank cards", "Kartu polos"], ["Job trial reward", "Hadiah ujian job"], ["Field boss drop", "Jatuhan bos lapangan"],
  ["Boss drop", "Jatuhan bos"], ["boss drop", "jatuhan bos"], ["Jimat card", "Kartu jimat"], ["Armor becomes", "Pelindung menjadi unsur"], ["chance to", "peluang untuk"],
  ["Passive", "Pasif"], ["Hit hard", "Pukul keras"], ["damage", "kerusakan"], ["each", "masing-masing"], ["around the target", "di sekitar target"], ["around you", "di sekitarmu"],
  ["the target", "target"], ["Party", "Party"], ["party", "party"], ["Heal", "Pulihkan"], ["heal", "pulihkan"], ["Throw", "Lempar"], ["throw", "lempar"],
  ["at range", "dari jauh"], ["Never misses", "Tidak pernah meleset"], ["ignores DEF", "abaikan DEF"], ["with", "dengan"], ["and", "dan"], ["or", "atau"], ["for", "untuk"],
  ["your", "milikmu"], ["you", "kamu"], ["Your", "Milikmu"], ["hits", "pukulan"], ["hit", "pukulan"], ["Holy", "Suci"], ["Fire", "Api"], ["Water", "Air"], ["Wind", "Angin"],
  ["Earth", "Tanah"], ["Poison", "Racun"], ["Dark", "Gelap"], ["Ghost", "Hantu"], ["Undead", "Mayat hidup"], ["Human", "Manusia"], ["Animal", "Hewan"], ["Demon", "Iblis"],
  ["Insect", "Serangga"], ["Bird", "Burung"], ["Fish", "Ikan"], ["Formless", "Tanpa wujud"], ["stuns", "membuat pingsan"], ["stunned", "pingsan"], ["target", "target"],
  ["Weapon", "Senjata"], ["weapon", "senjata"], ["becomes", "menjadi"], ["times", "kali"], ["on Large monsters", "pada monster Besar"], ["Large", "Besar"], ["Medium", "Sedang"],
  ["Shop discount", "Diskon toko"], ["shop discount", "diskon toko"], ["crit", "kritis"], ["resist", "tahan"], ["Resist", "Tahan"], ["shield", "perisai"],
  ["absorbs", "menyerap"], ["spirit", "roh"], ["spirits", "roh"], ["Burns", "Membakar"], ["burns", "membakar"], ["nearby", "di dekat"], ["near", "dekat"],
  ["from", "dari"], ["two blades", "dua bilah"], ["critical", "kritis"], ["strong", "kuat"], ["keep", "tetap"], ["Herbal tonics", "Jamu herbal"],
  ["arrows", "anak panah"], ["Arrows", "Anak panah"], ["rain on", "menghujani"], ["area", "area"], ["Toughness", "Tahan Banting"], ["faster HP recovery", "pemulihan HP lebih cepat"],
];
// gear words translated in Bahasa mode even inside Indonesian lines
const GEAR_ID = [["Two-handed", "Dua tangan"], ["Takes both hands", "Pakai dua tangan"], ["Card capacity", "Kapasitas kartu"], ["all elements", "semua unsur"],
  ["Light armor", "Baju ringan"], ["Heavy armor", "Zirah berat"], ["Mage robe", "Jubah penyihir"], ["max HP", "HP maks"], ["max SP", "SP maks"], ["move speed", "kecepatan jalan"],
  ["two blades", "dua bilah"], ["boss drop", "jatuhan bos"], ["Boss drop", "Jatuhan bos"], ["Field boss drop", "Jatuhan bos lapangan"], ["Job trial reward", "Hadiah ujian job"],
  ["ranged damage taken", "kerusakan jarak jauh diterima"], ["skill damage", "kerusakan jurus"], ["damage to", "kerusakan ke"], ["Immune to", "Kebal"], ["crit", "kritis"],
  ["shop discount", "diskon toko"], ["drop rate", "peluang jatuh barang"], ["resist to", "tahan terhadap"], ["Hair color", "Warna rambut"], ["Hair", "Rambut"], ["Face", "Wajah"]];
// Indonesian UI words and phrases that appear on their own (logs, buttons, labels)
const PHRASE_EN = [
  ["Kamu tiba di", "You arrived at"], ["Membeli", "Bought"], ["Menjual", "Sold"], ["Mengambil", "Picked up"], ["dikalahkan", "defeated"], ["Memakai", "Equipped"], ["Melepas", "Removed"],
  ["Base Level naik ke", "Base Level up to"], ["Job Level naik ke", "Job Level up to"], ["status points", "status points"], ["Ruple", "Ruple"], ["Misi baru", "New quest"],
  ["Misi", "Quest"], ["Selesai", "Done"], ["Hadiah misi", "Quest reward"], ["Peti harta", "Treasure chest"], ["Lantai", "Floor"], ["Monster tersisa", "Monsters left"],
  ["Keluar", "Leave"], ["Tutup", "Close"], ["Kembali", "Back"], ["Nanti", "Later"], ["Batal", "Cancel"], ["Pasang", "Insert"], ["Tempa", "Refine"], ["Beli", "Buy"], ["Jual", "Sell"],
  ["Duduk", "Sit"], ["Berdiri", "Stand"], ["Atur", "Settings"], ["Pengaturan", "Settings"], ["Bahasa", "Language"], ["Campur", "Mixed"], ["Ujian", "Trial"], ["Tugas", "Task"], ["Bawa", "Bring"],
  ["Kalahkan", "Defeat"], ["dalam", "within"], ["menit", "minutes"], ["detik", "seconds"], ["Efek aktif", "Active effects"], ["Peliharaanmu", "Your pet"], ["peliharaanmu", "your pet"],
  ["Keakraban", "Intimacy"], ["Kenyang", "Fullness"], ["Beri makan", "Feed"], ["Telur", "Egg of"], ["habis", "ended"], ["aktif", "active"], ["Kebal", "Immune"], ["Gagal", "Failed"],
  ["Berhasil", "Success"], ["Jinak", "Tamed"], ["Dapat", "Got"], ["Kosong", "Empty"], ["Terkutuk", "Cursed"], ["Blok", "Block"], ["Perisai", "Shield"], ["Sembuh", "Cured"],
  ["Lucuti", "Stripped"], ["Usir", "Banished"], ["Tidak berpengaruh", "No effect"], ["Belum ada misi", "No quests yet"], ["Keluar ke", "Exit to"], ["Naik ke", "Up to"],
  ["Turun ke", "Down to"], ["Ke ", "To "], ["Kamu pingsan", "You fainted"], ["Kembali ke kota", "Return to town"], ["muncul di", "appeared in"], ["Muncul lagi", "Returns"],
  ["Online sebagai", "Online as"], ["makan", "eats"], ["Guru", "Master"], ["Belum ada misi", "No quests yet"], ["naik ke", "up to"], ["terpasang di", "inserted into"], ["Rampas berhasil", "Steal success"], ["Tempa berhasil", "Refine success"],
  ["Tempa gagal", "Refine failed"], ["hancur", "broke"], ["Melebur", "Smelted"], ["Dipasang di", "Set to"], ["Sudah ada di hotbar", "Already on the hotbar"], ["Perintah", "Commands"],
  ["untukmu", "for you"], ["Boneka", "Dummy"], ["api", "fire"], ["es", "ice"], ["petir", "lightning"], ["Info bos lapangan", "Field boss info"], ["Bos lapangan", "Field bosses"],
  ["Waktu habis! Ulangi dari awal.", "Time's up! Starting over."], ["Tugas ujian selesai!", "Trial task done!"],
  ["Terus berlatih.", "Keep training."], ["Lepas", "Take off"], ["Kue Nenek", "Granny's Cakes"], ["Pandai Besi", "Blacksmith"], ["Penjahit", "Tailor"], ["Hewan", "Pets"],
  ["Senjata", "Weapons"], ["Kepala Atas", "Upper Headgear"], ["Kepala Tengah", "Mid Headgear"], ["Kepala Bawah", "Lower Headgear"],
  ["Pesisir Jawa", "Java Coast"], ["Kerajaan Jawa", "Javanese Kingdom"], ["Tanah Sumatera", "Sumatra Highlands"], ["Tanah Bali", "Bali"], ["Pulau Timur", "Eastern Isles"],
  ["Pak Nelayan Tua", "Old Fisherman"], ["Pak Dayak Muda", "Young Dayak"], ["Jelajahi Legenda. Ukir Takdirmu.", "Explore the Legend. Carve Your Fate."],
  ["Warna mata", "Eye colour"], ["Mata", "Eyes"], ["Laki-laki", "Male"], ["Perempuan", "Female"], ["Jenis kelamin", "Gender"],
];
// whole sentences that only exist in Indonesian
const TEMPL_EN = [
  [/^Selamat datang di Legenda Nusa, (.+)!$/, "Welcome to Legenda Nusa, $1!"], [/^Selamat datang kembali, (.+)!$/, "Welcome back, $1!"],
  [/^Kamu punya (\d+) status points\..*$/, "You have $1 status points. Open Status (Alt+A) to spend them."],
  [/^Bicara dengan Pak Kades.*$/, "Talk to Pak Kades, the man in the peci hat, to get your first quest."],
  [/^Online sebagai (\S+)\. Ketik di chat untuk bicara/, "Online as $1. Type in chat to talk"],
  [/^Kamu duduk\.?/, "You sit down."], [/^Kamu berdiri\.?/, "You stand up."],
  [/^Guru (\S+) \((.+)\)$/, "$2 Master"], [/^Selamat! Kamu sekarang (.+?)(?: \((.+?)\))?\. Skill baru: (.+)\.$/, (m, a, b, c) => `Congratulations! You are now a ${b || a}. New skill: ${c}.`], [/^Ujian (\S+)/, "$1 trial"],
];
const EN_WORDS = new Set(("the a an to of and or is are you your yours for in on at it its this that with from by be was were not no yes back close buy sell open start join run leave later " +
  "cancel next quest quests done defeat defeated within minutes seconds level up down exit enter town map shop items item weapon armor skill skills hp sp atk def damage heal heals healed " +
  "bless blessed please thank thanks welcome ready choose path trial job master masters bring task reward rewards need needs only can't cannot can will may must here there where " +
  "what who how when why all every one two three more less new old use used wear take off free money not enough monster monsters boss bosses field nearby range target click tap " +
  "press again yourself friend party floor floors chest left right show see other players player online offline server name password register login logout settings language mixed " +
  "fainted return save saved progress trade cart card cards pet pets feed food egg hatch tame tamed failed success stand sit got empty cursed block shield cured stripped banished " +
  "immune ended active effects intimacy fullness hungry happy full ran away hour hours minute come came times time keep keeps go goes went get gets fight won lose lost try retry " +
  "correct wrong study answer questions question kill hit hits slash strike refine refined broke break destroyed careful chance anyway material fee max safe insert removed attack " +
  "hunt challenge stun stunned slowed slow strong tonics herbal keep made right shop weapons armor clothes sold next door hair style color new look " +
  "save cut grandma grandpa granny chief village kid kids play hide seek night day today price chili up bought " +
  "fire ice water wind earth holy dark ghost undead poison neutral first second jobs advanced while hidden alley guard spotted start starting over").split(" "));
const ID_WORDS = new Set(("yang di ke dari dan atau untuk dengan kamu aku saya ini itu sudah belum ada tidak tak mau bisa akan juga lagi nak ya kok sih dong deh lah kah pun saja hanya " +
  "sedang masih harus boleh jangan coba kembali tutup beli jual nanti terima tolak masuk keluar mulai selesai menang kalah dapat hilang habis aktif baru lama semua setiap tiap " +
  "berapa siapa apa mana kapan kenapa bagaimana sini situ sana kalau jika supaya agar karena tapi namun lalu kemudian sambil sebelum sesudah sampai hingga baik bagus hebat " +
  "kota peta barang senjata pelindung jurus misi hadiah lantai bos monster pemain teman party nama sandi daftar pengaturan bahasa campur pingsan simpan tersimpan " +
  "berhasil gagal jinak kenyang lapar senang makan telur peliharaan menit detik jam waktu ujian tugas bawa kalahkan sembuhkan berdiri duduk pilih jadi job guru tempa perkuat " +
  "pasang jimat lebur bijih uang kurang cukup butuh kekuatan hati-hati peluang hancur tetap batal benar salah pertanyaan jawab belajar ulangi tiba membeli menjual mengambil " +
  "dikalahkan memakai melepas naik turun sisa tersisa peti harta muncul kabur dirawat kelaparan keakraban beri ganti kembalikan sakit warga tanding gang penjaga ketahuan " +
  "terbuka dipindah tempat kau dia kami kita mereka nya pak bu mbak mas mbah ki nyai biar kuat lawan buatan sendiri semua makanan enak murah mahal banyak sedikit " +
  "besar kecil tinggi rendah jauh dekat cepat lambat hati dulu kala turun langit bersarang puncak hanya terkuat naik main petak umpet yuk ayo kakak adik ibu bapak " +
  "harga cabai naik bekas barang tahu kenal pernah suka ingin perlu tolong maaf terima kasih selamat datang pagi siang sore malam hari besok kemarin sekarang nanti " +
  "rumah jalan toko baju senjata topi rambut " +
  "salon gaya warna wajah ganti potong simpan sembuh sehat lelah capek pulang pergi datang tinggal duduk berdiri lihat dengar bicara tanya jawab kerja uang bayar " +
  "pembeli penjual tukang anak orang semua hantu roh setan monster preman pencuri berani takut sakit obat racun api air tanah angin cahaya gelap suci kartu nasib").split(" "));
const words = s => (s.toLowerCase().match(/[a-z']+(?:-[a-z]+)*/g) || []);
function score(s) { let e = 0, i = 0; for (const w of words(s)) { if (EN_WORDS.has(w)) e++; if (ID_WORDS.has(w)) i++; } return [e, i]; }
let enNameRe = null;
const isEn = s => { const [e, i] = score(s); return (e > i && e > 0) || (i === 0 && !!enNameRe && enNameRe.test(s)); };
const isId = s => { const [e, i] = score(s); return i > e && i > 0; };

// English is the default for every player. Everyone is moved to English once (Dec 2026); after that their own choice in Settings sticks.
let mode = "en";
try {
  if (localStorage.getItem("ln-lang-en-default")) mode = localStorage.getItem("ln-lang") || "en";
  else { localStorage.setItem("ln-lang", "en"); localStorage.setItem("ln-lang-en-default", "1"); }
} catch {}
let phraseIdRe = [], gearIdRe = [];
let PAIRS = [], ID2EN = new Map(), EN2ID = new Map(), pairRe = null, nameReEn = null, phraseRe = null;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function initI18n(sources) {
  const add = (id, en) => {
    if (!id || !en || id === en || id.length < 3 || en.length < 2) return;
    if (!ID2EN.has(id)) ID2EN.set(id, en);
    if (!EN2ID.has(en)) EN2ID.set(en, id);
  };
  for (const [id, en] of Object.entries(ITEM_EN)) add(id, en);
  for (const [id, en] of Object.entries(FIXED_EN)) add(id, en);
  for (const list of sources) for (const [id, en] of list) add(id, en);
  PAIRS = [...ID2EN.entries()].sort((a, b) => b[0].length - a[0].length);
  // "Nama · Name" and "Nama (Name)" written side by side
  pairRe = new RegExp(PAIRS.map(([i, e]) => `${esc(i)}(?:\\s*·\\s*${esc(e)}|\\s*\\(${esc(e)}\\))`).join("|"), "g");
  gearIdRe = GEAR_ID.sort((a, b) => b[0].length - a[0].length).map(([e, i]) => [new RegExp(`(?<![\\w])${e}(?![\\w])`, "g"), i]);
  phraseIdRe = PHRASE_ID.map(([e, i]) => [new RegExp(`(?<![\\w])${e}(?![\\w])`, "g"), i]);
  nameReEn = new RegExp(`(?<![\\w])(?:${PAIRS.map(([i]) => esc(i)).join("|")})(?![\\w])`, "g");
  enNameRe = new RegExp(`(?<![\\w])(?:${[...EN2ID.keys()].sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\w])`);
  phraseRe = new RegExp(`(?<![\\w])(?:${PHRASE_EN.map(([i]) => esc(i) + (/\w$/.test(i) ? "(?![\\w])" : "")).sort((a, b) => b.length - a.length).join("|")})`, "g");
  applyBodyClass();
}
const PH = new Map(PHRASE_EN);
export const getLang = () => mode;
export function setLang(m) {
  mode = m;
  try { localStorage.setItem("ln-lang", m); } catch {}
  applyBodyClass();
  relocalizeAll();
}
function applyBodyClass() { document.body.classList.remove("lang-mix", "lang-id", "lang-en"); document.body.classList.add("lang-" + mode); }

// turn one piece of bilingual text into the chosen language
export function tr(text) {
  if (mode === "mix" || !text || !/[A-Za-z]/.test(text)) return text;
  let s = text;
  // 1. names written with their translation next to them
  if (pairRe) s = s.replace(pairRe, m => { const p = PAIRS.find(([i, e]) => m.startsWith(i) && m.includes(e)); return p ? (mode === "id" ? p[0] : p[1]) : m; });
  // 2. whole lines in one language
  const lines = s.split("\n");
  if (lines.length > 1) {
    const kind = lines.map(l => { const t = l.trim(); if (!t) return "x"; const inner = /^\(.*\)$/.test(t) ? t.slice(1, -1) : t; return isEn(inner) ? "en" : isId(inner) ? "id" : "x"; });
    const hasEn = kind.includes("en"), hasId = kind.includes("id");
    if (hasEn && hasId) s = lines.filter((l, i) => kind[i] !== (mode === "id" ? "en" : "id")).map(l => (mode === "en" ? l.trim().replace(/^\((.*)\)$/, "$1") : l)).join("\n");
  } else if (/^\(.*\)$/.test(s.trim()) && isEn(s) && mode === "id") return "";
  if (mode === "en") for (const [re, out] of TEMPL_EN) s = s.replace(re, out);
  // a whole label or button written "Indonesian (English)"
  const whole = s.match(/^(\s*)([^()\n]+?)\s+\(([^()\n]+)\)(\s*)$/);
  if (whole && score(whole[3])[1] === 0 && !/^\s*(lv|\+|\d|e\b|run\b)/i.test(whole[3]) && /[a-z]{3}/i.test(whole[3]) && (isId(whole[2]) || score(whole[2])[0] === 0))
    return whole[1] + (mode === "en" ? whole[3] : whole[2]) + whole[4];
  // 3. "Indonesian (English)" inside a line
  s = s.replace(/([^()\n·|]*?)\s*\(([^()\n]{2,})\)/g, (m, before, inner) => {
    if (!isEn(inner) || /^\s*(lv|\+|\d)/i.test(inner)) return m;
    if (mode === "id") return before;
    return isEn(before) ? m : (before.match(/^\s*/)[0] + inner);
  });
  // 4. remaining names and common words
  if (mode === "en") {
    if (nameReEn) s = s.replace(nameReEn, n => ID2EN.get(n) || n);
    if (phraseRe) s = s.replace(phraseRe, w => PH.get(w) || w);
  } else if (EN2ID.has(s.trim())) s = "";        // an English name standing alone (shown under the Indonesian one)
  else if (mode === "id") {
    s = s.replace(/^([^·\n]{2,30}?) · /, (m, a) => (EN2ID.has(a.trim()) ? "" : m));          // "Bash · ..." under the Indonesian name
    if (score(s)[0] > score(s)[1]) for (const [re, out] of phraseIdRe) s = s.replace(re, out);   // English-only text
    for (const [re, out] of gearIdRe) s = s.replace(re, out);
  }
  return s;
}

// keep every text node on screen in the chosen language
const ORIG = new WeakMap(), DONE = new WeakMap();
const SKIP = el => !el || el.closest?.("input, textarea, script, style, .en, .nolang");
function fixNode(n) {
  const el = n.parentElement;
  if (SKIP(el)) return;
  const cur = n.nodeValue;
  if (DONE.get(n) === cur) return;
  const orig = cur;
  ORIG.set(n, orig);
  let out = mode === "en" && el.dataset?.en ? el.dataset.en : mode === "id" && el.dataset?.id ? el.dataset.id : tr(orig);
  // two lines of the same text in one element (Indonesian, a <br>, English): keep only the chosen one
  const host = el.tagName === "SMALL" ? el.parentElement : el;
  if (out && host && host.childNodes.length > 1) {
    const sib = [...host.childNodes].filter(c => c !== n && c !== el).map(c => (c.nodeType === 3 ? ORIG.get(c) || c.nodeValue : c.tagName === "SMALL" ? c.textContent : "")).filter(Boolean);
    if (mode === "en" && isId(out) && sib.some(isEn)) out = "";
    if (mode === "id" && isEn(out) && sib.some(isId)) out = "";
  }
  DONE.set(n, out);
  if (out !== cur) n.nodeValue = out;
  const lbl = el.closest(".lbl");
  if (lbl && mode === "en" && out !== orig) lbl.classList.add("tr");
}
function walk(root) {
  if (root.nodeType === 3) return fixNode(root);
  const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n; while ((n = it.nextNode())) fixNode(n);
}
function fixAttrs() {
  for (const [attr, key] of [["title", "tOrig"], ["placeholder", "pOrig"]])
    document.querySelectorAll(`[${attr}]`).forEach(el => {
      if (SKIP(el) && attr === "title") return;
      const cur = el.getAttribute(attr); if (!cur) return;
      if (cur !== el.dataset[key + "Tr"]) el.dataset[key] = cur;
      const o = el.dataset[key]; let t = mode === "mix" ? o : tr(o); if (!t.trim()) t = o;
      el.dataset[key + "Tr"] = t; if (cur !== t) el.setAttribute(attr, t);
    });
}
let attrT = 0, attrQ = null;
function fixTitles() {
  const now = performance.now();                   // tooltips change rarely: rewrite them at most a few times a second
  if (now - attrT > 250) { attrT = now; fixAttrs(); } else if (!attrQ) attrQ = setTimeout(() => { attrQ = null; attrT = performance.now(); fixAttrs(); }, 260);
  document.querySelectorAll("[data-title]").forEach(el => {
    if (el.dataset.title !== el.dataset.titleTr) el.dataset.titleOrig = el.dataset.title;
    const o = el.dataset.titleOrig;
    let t = mode === "mix" ? o : tr(o);
    if (!t.trim()) t = o;
    el.dataset.titleTr = t;
    if (el.dataset.title !== t) el.dataset.title = t;
  });
}
function relocalizeAll() {
  fixTitles();
  const it = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = it.nextNode())) { if (ORIG.has(n)) { n.nodeValue = ORIG.get(n); DONE.delete(n); } }
  document.querySelectorAll(".lbl.tr").forEach(l => l.classList.remove("tr"));
  if (mode !== "mix") walk(document.body);
}
export function startI18n() {
  new MutationObserver(list => {
    if (mode === "mix") return;
    for (const m of list) {
      if (m.type === "attributes" && m.attributeName !== "data-title") continue;
      if (m.type === "characterData") fixNode(m.target);
      else m.addedNodes.forEach(walk);
    }
    fixTitles();
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["data-title", "title", "placeholder"] });
  fixTitles();
  if (mode !== "mix") walk(document.body);
}
