-- Migration 0004: Draft Seed Content [DRAFT - Menunggu Validasi Ahli Materi]
-- Deterministic UUIDs so migrations are idempotent and traceable.

-- 1. Science Indicators (PISA Literacy Framework - Table 18 PDF)
insert into public.science_indicators (id, code, name, description, source_reference)
values
  (
    '11111111-1111-4111-8111-111111111101',
    'LS1',
    'Menjelaskan fenomena secara ilmiah',
    'Menerapkan konsep usaha, energi, dan kekekalan energi mekanik untuk menjelaskan kejadian fisis; memilih penjelasan yang benar dan menolak penjelasan keliru.',
    'OECD PISA Science Framework (2018/2025) - Kompetensi 1 [Menunggu verifikasi pembimbing]'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'LS2',
    'Menafsirkan data dan bukti secara ilmiah',
    'Membaca tabel dan grafik (F-s, Ek-Ep-Em), mengubah bentuk representasi, dan menarik kesimpulan dari data percobaan.',
    'OECD PISA Science Framework (2018/2025) - Kompetensi 3 [Menunggu verifikasi pembimbing]'
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'LS3',
    'Mengevaluasi dan merancang penyelidikan; mengevaluasi klaim berbasis bukti',
    'Mengenali variabel yang harus dikontrol, menilai kecukupan data, serta menilai klaim atau iklan efisiensi energi berdasarkan bukti ilmiah.',
    'OECD PISA Science Framework (2018/2025) - Kompetensi 2 + sub-indikator klaim [Menunggu verifikasi pembimbing]'
  )
on conflict (code) do nothing;

-- 2. Badges (Table 25 PDF)
insert into public.badges (id, code, name, description, criteria)
values
  ('22222222-2222-4222-8222-222222222201', 'LS1_MASTER', 'Penjelas Fenomena (LS1)', 'Menjawab benar minimal 80% soal indikator LS1 dengan maksimal 1 hint (min. 5 soal).', '{"type":"indicator_mastery","indicator":"LS1","min_correct_pct":80,"max_hints":1,"min_questions":5}'::jsonb),
  ('22222222-2222-4222-8222-222222222202', 'LS2_MASTER', 'Pembaca Data (LS2)', 'Menjawab benar minimal 80% soal indikator LS2 dengan maksimal 1 hint (min. 5 soal).', '{"type":"indicator_mastery","indicator":"LS2","min_correct_pct":80,"max_hints":1,"min_questions":5}'::jsonb),
  ('22222222-2222-4222-8222-222222222203', 'LS3_MASTER', 'Penilai Klaim (LS3)', 'Menjawab benar minimal 80% soal indikator LS3 dengan maksimal 1 hint (min. 5 soal).', '{"type":"indicator_mastery","indicator":"LS3","min_correct_pct":80,"max_hints":1,"min_questions":5}'::jsonb),
  ('22222222-2222-4222-8222-222222222204', 'LEARN_FROM_MISTAKES', 'Belajar dari Kesalahan', 'Berhasil memperbaiki jawaban dan menjawab benar pada minimal 5 soal yang sebelumnya keliru.', '{"type":"recovery","min_recovered":5}'::jsonb),
  ('22222222-2222-4222-8222-222222222205', 'MODULE_1_COMPLETE', 'Tuntas Modul 1', 'Menyelesaikan seluruh materi dan misi wajib pada Modul 1: Usaha oleh Gaya.', '{"type":"module_complete","module_order":1}'::jsonb),
  ('22222222-2222-4222-8222-222222222206', 'MODULE_2_COMPLETE', 'Tuntas Modul 2', 'Menyelesaikan seluruh materi dan misi wajib pada Modul 2: Teorema Usaha-Energi.', '{"type":"module_complete","module_order":2}'::jsonb),
  ('22222222-2222-4222-8222-222222222207', 'MODULE_3_COMPLETE', 'Tuntas Modul 3', 'Menyelesaikan seluruh materi dan misi wajib pada Modul 3: Kekekalan Energi Mekanik.', '{"type":"module_complete","module_order":3}'::jsonb),
  ('22222222-2222-4222-8222-222222222208', 'MODULE_4_COMPLETE', 'Tuntas Modul 4', 'Menyelesaikan seluruh materi dan misi wajib pada Modul 4: Soal Kontekstual & Efisiensi.', '{"type":"module_complete","module_order":4}'::jsonb)
on conflict (code) do nothing;

-- 3. Four Learning Modules (Table 19 PDF) [DRAFT]
insert into public.modules (id, title, learning_objective, order_no, is_published)
values
  (
    '33333333-3333-4333-8333-333333333301',
    'M1: Usaha oleh Gaya',
    '[DRAFT] Menghitung usaha oleh gaya searah dan bersudut (komponen sin dan cos, tanda usaha positif/negatif/nol) serta menafsirkan peran arah gaya terhadap perpindahan.',
    1,
    true
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    'M2: Teorema Usaha-Energi',
    '[DRAFT] Menganalisis hubungan gaya total, perpindahan, dan perubahan energi kinetik (W_total = ΔEk), usaha oleh gaya konservatif (W_k = -ΔEp), serta membaca luas grafik F-s.',
    2,
    true
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    'M3: Kekekalan Energi Mekanik',
    '[DRAFT] Menerapkan hukum kekekalan energi mekanik pada lintasan licin (hanya gaya konservatif) dan lintasan berhambatan/gesek (W_nk = ΔEm).',
    3,
    true
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    'M4: Soal Kontekstual dan Efisiensi Energi',
    '[DRAFT] Mengidentifikasi variabel fisis, memilih persamaan yang tepat pada soal kontekstual, dan mengevaluasi klaim efisiensi energi (η = E_berguna / E_masuk × 100%).',
    4,
    true
  )
on conflict (id) do nothing;

-- 4. Materials (Text + KaTeX, Video YouTube, PhET Simulation, & Hidden Chatbot Knowledge Base) [DRAFT]
insert into public.materials (id, module_id, type, title, content, embed_url, is_required, is_visible, order_no)
values
  -- Module 1
  (
    '44444444-4444-4444-8444-444444444101',
    '33333333-3333-4333-8333-333333333301',
    'text',
    '1.1 Konsep Usaha dan Penguraian Gaya Bersudut [DRAFT]',
    E'### Pengertian Usaha dalam Fisika\n\nDalam fisika, sebuah gaya melakukan **usaha ($W$)** hanya apabila gaya tersebut memiliki komponen yang searah atau berlawanan arah dengan **perpindahan ($s$)** benda.\n\n$$W = F \\cdot s \\cdot \\cos\\theta$$\n\nKeterangan:\n- $W$: usaha (Joule, $\\text{J}$)\n- $F$: besar gaya konstan (Newton, $\\text{N}$)\n- $s$: besar perpindahan (meter, $\\text{m}$)\n- $\\theta$: sudut antara vektor gaya $\\vec{F}$ dan vektor perpindahan $\\vec{s}$\n\n### Tanda Usaha (Positif, Negatif, dan Nol)\n1. **Usaha positif ($W > 0$):** jika $0^\\circ \\le \\theta < 90^\\circ$ (gaya searah atau membantu gerak benda).\n2. **Usaha nol ($W = 0$):** jika $\\theta = 90^\\circ$ (gaya tegak lurus perpindahan, misalnya gaya normal pada lantai datar) atau jika perpindahan $s = 0$.\n3. **Usaha negatif ($W < 0$):** jika $90^\\circ < \\theta \\le 180^\\circ$ (misalnya gaya gesek yang berlawanan arah dengan gerak, $\\theta = 180^\\circ \\Rightarrow \\cos 180^\\circ = -1$).\n\n> **Catatan Rumus:** Komponen gaya yang sejajar perpindahan adalah $F_x = F \\cos\\theta$, sedangkan komponen tegak lurus $F_y = F \\sin\\theta$ tidak melakukan usaha pada arah horizontal.',
    null,
    true,
    true,
    1
  ),
  (
    '44444444-4444-4444-8444-444444444102',
    '33333333-3333-4333-8333-333333333301',
    'video',
    '1.2 Video Penjelasan Usaha Gaya Bersudut [DRAFT]',
    E'Tonton video pembelajaran pengantar konsep usaha dan penguraian gaya bersudut. Catat bagaimana nilai $\\cos\\theta$ memengaruhi besar usaha saat sudut tali tarik diperbesar.',
    'https://www.youtube-nocookie.com/embed/w4QFJb9a8vo',
    true,
    true,
    2
  ),
  (
    '44444444-4444-4444-8444-444444444103',
    '33333333-3333-4333-8333-333333333301',
    'text',
    'Basis Pengetahuan Chatbot M1 (Tersembunyi)',
    E'Rumus resmi M1: W = F * s * cos(theta). Hanya komponen gaya sejajar perpindahan (F cos theta) yang melakukan usaha. Jika sudut 90 derajat, cos 90 = 0 sehingga W = 0. Gaya gesek memiliki sudut 180 derajat terhadap arah gerak sehingga usahanya negatif (W = -f_k * s). Miskonsepsi umum: mengira gaya besar tanpa perpindahan tetap menghasilkan usaha, atau tertukar sin dan cos saat menguraikan gaya tarik terhadap bidang datar.',
    null,
    false,
    false,
    99
  ),

  -- Module 2
  (
    '44444444-4444-4444-8444-444444444201',
    '33333333-3333-4333-8333-333333333302',
    'text',
    '2.1 Teorema Usaha-Energi & Grafik F-s [DRAFT]',
    E'### Energi Kinetik dan Energi Potensial\n- **Energi Kinetik ($E_k$):** energi yang dimiliki benda karena geraknya:\n$$E_k = \\frac{1}{2} m v^2$$\n- **Energi Potensial Gravitasi ($E_p$):** energi akibat posisi benda dalam medan gravitasi:\n$$E_p = m g h$$\n\n### Teorema Usaha-Energi\n**Usaha total** yang dilakukan oleh seluruh gaya (resultan gaya) pada benda sama dengan perubahan energi kinetik benda tersebut:\n$$W_{\\text{total}} = \\Delta E_k = E_{k2} - E_{k1} = \\frac{1}{2} m v_2^2 - \\frac{1}{2} m v_1^2$$\n\n### Usaha oleh Gaya Konservatif vs Luas Grafik F-s\n- Khusus untuk **gaya konservatif** (seperti gaya gravitasi), usahanya memenuhi:\n$$W_{\\text{konservatif}} = -\\Delta E_p$$\n- Perhatikan: jangan menyamakan $W = \\Delta E_k = -\\Delta E_p$ tanpa syarat! Persamaan $\\Delta E_k = -\\Delta E_p$ hanya berlaku bila **tidak ada gaya non-konservatif** (seperti gaya gesek atau dorongan luar) yang melakukan usaha.\n- Jika gaya berubah terhadap posisi, usaha dapat dihitung sebagai **luas daerah di bawah kurva grafik gaya terhadap perpindahan ($F$ vs $s$)**.',
    null,
    true,
    true,
    1
  ),
  (
    '44444444-4444-4444-8444-444444444202',
    '33333333-3333-4333-8333-333333333302',
    'flashcard',
    '2.2 Kartu Ringkas Rumus & Konsep M2 [DRAFT]',
    E'[{"front":"Apa hubungan usaha total dengan energi kinetik?","back":"W_total = ΔEk = ½mv₂² - ½mv₁² (berlaku umum untuk resultan semua gaya)."},{"front":"Kapan W = -ΔEp berlaku?","back":"Hanya untuk usaha oleh gaya konservatif (misalnya gravitasi atau pegas ideal)."},{"front":"Bagaimana menghitung usaha dari grafik F terhadap s?","back":"Menghitung luas daerah di bawah kurva grafik F-s (area di bawah sumbu s bernilai negatif)."}]',
    null,
    false,
    true,
    2
  ),
  (
    '44444444-4444-4444-8444-444444444203',
    '33333333-3333-4333-8333-333333333302',
    'text',
    'Basis Pengetahuan Chatbot M2 (Tersembunyi)',
    E'Rumus resmi M2: Ek = 1/2 m v^2, Ep = m g h, W_total = delta Ek. Usaha oleh gaya konservatif = -delta Ep. Pada pengereman kendaraan, gaya rem tetap F menyebabkan jarak henti d sebanding dengan kuadrat kecepatan (F d = 1/2 m v^2). Jika kecepatan menjadi 2 kali, jarak henti menjadi 4 kali. Luas di bawah grafik F-s menyatakan besar usaha. Miskonsepsi umum: menyamakan jarak henti berbanding lurus dengan kecepatan, atau menyamakan W_total = -delta Ep ketika ada gaya gesek.',
    null,
    false,
    false,
    99
  ),

  -- Module 3
  (
    '44444444-4444-4444-8444-444444444301',
    '33333333-3333-4333-8333-333333333303',
    'text',
    '3.1 Kekekalan Energi Mekanik (Licin vs Berhambatan) [DRAFT]',
    E'### Energi Mekanik ($E_m$)\nEnergi mekanik adalah jumlah energi kinetik dan energi potensial:\n$$E_m = E_k + E_p$$\n\n### Kasus 1: Lintasan Licin (Hanya Gaya Konservatif)\nApabila hanya gaya konservatif (misalnya gravitasi) yang bekerja, energi mekanik **kekal (tetap)**:\n$$E_{m1} = E_{m2} \\implies E_{k1} + E_{p1} = E_{k2} + E_{p2}$$\n\n### Kasus 2: Lintasan Berhambatan (Ada Gaya Non-Konservatif)\nApabila terdapat gaya non-konservatif seperti **gaya gesek**, energi mekanik berubah sebesar usaha gaya non-konservatif tersebut:\n$$W_{\\text{nk}} = \\Delta E_m = E_{m2} - E_{m1}$$\nKarena gaya gesek selalu melawan arah gerak, $W_{\\text{gesek}} < 0$, sehingga energi mekanik akhir lebih kecil daripada energi mekanik awal (sebagian energi berubah menjadi energi termal/panas).',
    null,
    true,
    true,
    1
  ),
  (
    '44444444-4444-4444-8444-444444444302',
    '33333333-3333-4333-8333-333333333303',
    'simulation',
    '3.2 Simulasi PhET: Energy Skate Park [DRAFT]',
    E'### Petunjuk Pengamatan Simulasi PhET\n1. Buka tab **Intro** atau **Friction** pada simulasi di bawah.\n2. Aktifkan diagram batang (**Bar Graph**) untuk melihat $E_k$ (Kinetic), $E_p$ (Potential), $E_{\\text{thermal}}$, dan $E_{\\text{total}}$.\n3. **Percobaan A (Tanpa Gesek):** Lepaskan pemain papan luncur dari puncak lintasan. Amati apakah tinggi maksimum di sisi seberang sama dengan tinggi awal.\n4. **Percobaan B (Dengan Gesek):** Naikkan slider **Friction**. Amati perubahan tinggi maksimum yang dicapai dan ke mana perginya energi mekanik yang berkurang ($E_{\\text{thermal}}$).',
    'https://phet.colorado.edu/sims/html/energy-skate-park/latest/energy-skate-park_all.html',
    true,
    true,
    2
  ),
  (
    '44444444-4444-4444-8444-444444444303',
    '33333333-3333-4333-8333-333333333303',
    'text',
    'Basis Pengetahuan Chatbot M3 (Tersembunyi)',
    E'Rumus resmi M3: Em = Ek + Ep. Jika hanya gaya konservatif yang bekerja, Em tetap (Ek1 + Ep1 = Ek2 + Ep2). Jika ada gaya non-konservatif seperti gaya gesek, berlaku W_nk = delta Em = Em2 - Em1, di mana usaha gesek bernilai negatif dan sebagian energi berubah menjadi energi termal. Miskonsepsi umum: tetap memakai Em1 = Em2 pada lintasan kasar/bergesek, atau menganggap energi hilang dari alam semesta padahal berubah ke termal.',
    null,
    false,
    false,
    99
  ),

  -- Module 4
  (
    '44444444-4444-4444-8444-444444444401',
    '33333333-3333-4333-8333-333333333304',
    'text',
    '4.1 Strategi Memilih Persamaan & Efisiensi Energi [DRAFT]',
    E'### Langkah Terstruktur Soal Kontekstual\n1. **Identifikasi sistem & variabel:** tentukan kondisi awal (1), kondisi akhir (2), massa, kecepatan, ketinggian, sudut, dan ada tidaknya gaya gesek.\n2. **Pilih persamaan sesuai kondisi fisika:**\n   - Mencari usaha satu gaya pada jarak tertentu $\\rightarrow W = F s \\cos\\theta$\n   - Mengaitkan gaya total dan perubahan kelajuan $\\rightarrow W_{\\text{total}} = \\Delta E_k$\n   - Lintasan licin antar ketinggian $\\rightarrow E_{k1} + E_{p1} = E_{k2} + E_{p2}$\n   - Lintasan kasar dengan gesekan $\\rightarrow W_{\\text{nk}} = \\Delta E_m$\n\n### Efisiensi Energi ($\\eta$)\nDalam sistem nyata (mesin, kendaraan, pembangkit listrik), tidak seluruh energi masuk berubah menjadi energi berguna:\n$$\\eta = \\frac{E_{\\text{berguna}}}{E_{\\text{masuk}}} \\times 100\\%$$\nKlaim efisiensi mendekati atau melebihi $100\\%$ perlu dievaluasi kritis: periksa apakah ada komponen energi masuk atau rugi energi yang tidak dihitung.',
    null,
    true,
    true,
    1
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    '33333333-3333-4333-8333-333333333304',
    'text',
    'Basis Pengetahuan Chatbot M4 (Tersembunyi)',
    E'Rumus resmi M4: Efisiensi = (energi berguna / energi masuk) x 100%. Strategi pemilihan rumus: periksa ada tidaknya gaya gesek sebelum memakai kekekalan Em. Hukum termodinamika membatasi efisiensi nyata di bawah 100%. Miskonsepsi umum: membalik pembilang dan penyebut efisiensi, atau mempercayai klaim iklan efisiensi tanpa memeriksa seluruh energi masuk.',
    null,
    false,
    false,
    99
  )
on conflict (id) do nothing;

-- 5. Four Contextual Missions (Section 8.5 PDF) [DRAFT]
insert into public.missions (id, module_id, title, scenario, xp_reward, is_required, order_no)
values
  (
    '55555555-5555-4555-8555-555555555101',
    '33333333-3333-4333-8333-333333333301',
    'Misi 1: Koper Beroda [DRAFT]',
    'Seorang siswa menarik koper beroda di lantai bandara yang datar menggunakan tali pada beberapa sudut tarikan. Gaya tarik dijaga konstan F = 40 N dan koper berpindah sejauh s = 10 m.',
    30,
    true,
    1
  ),
  (
    '55555555-5555-4555-8555-555555555201',
    '33333333-3333-4333-8333-333333333302',
    'Misi 2: Jarak Henti Kendaraan [DRAFT]',
    'Tim keselamatan jalan menguji jarak henti sebuah mobil bermassa 1000 kg dengan gaya pengereman konstan 5000 N pada tiga variasi kelajuan awal (36 km/jam, 72 km/jam, dan 108 km/jam).',
    30,
    true,
    1
  ),
  (
    '55555555-5555-4555-8555-555555555301',
    '33333333-3333-4333-8333-333333333303',
    'Misi 3: Roller Coaster [DRAFT]',
    'Kereta roller coaster bermassa 500 kg dilepas dari keadaan diam di puncak bukit pertama setinggi 20 m (g = 10 m/s²). Pada lintasan uji berhambatan, 25% energi awal hilang akibat gaya gesek sebelum mencapai puncak kedua setinggi 18 m.',
    30,
    true,
    1
  ),
  (
    '55555555-5555-4555-8555-555555555401',
    '33333333-3333-4333-8333-333333333304',
    'Misi 4: Memilih Pembangkit [DRAFT]',
    'Desa wisata membandingkan dua rancangan pembangkit mikrohidro (Pembangkit A dan B) serta mengevaluasi sebuah brosur iklan generator yang mengklaim efisiensi 90%.',
    30,
    true,
    1
  )
on conflict (id) do nothing;

-- 6. Mission Questions, Practice Questions, & Paired Test Questions (Form A & Form B) [DRAFT]
-- Note: All test questions have explicit pair_key twins and are flagged [DRAFT] for expert review.
insert into public.questions (
  id, module_id, mission_id, indicator_id, purpose, form, pair_key,
  stem, stimulus, answer_type, numeric_answer, numeric_tolerance, explanation, base_xp, is_locked
)
values
  -- ===== M1 Mission Questions (Koper Beroda) =====
  (
    '66666666-6666-4666-8666-666666661101',
    '33333333-3333-4333-8333-333333333301',
    '55555555-5555-4555-8555-555555555101',
    '11111111-1111-4111-8111-111111111102', -- LS2
    'mission', null, null,
    '[DRAFT] Berdasarkan tabel data percobaan Koper Beroda ($F = 40\\text{ N}$, $s = 10\\text{ m}$), bagaimana pola perubahan usaha ketika sudut tali $\\theta$ diperbesar, dan berapa perkiraan usaha pada sudut $15^\\circ$?',
    '{"type":"table","title":"Data Tarikan Koper (F = 40 N, s = 10 m)","headers":["Sudut (θ)","0°","30°","45°","60°"],"rows":[["Usaha W (J)","400","346","283","200"]]}'::jsonb,
    'mcq', null, null,
    'Ketika sudut $\\theta$ membesar dari $0^\\circ$ ke $60^\\circ$, nilai $\\cos\\theta$ menurun sehingga usaha mengecil. Pada $\\theta = 15^\\circ$, nilainya berada di antara $400\\text{ J}$ dan $346\\text{ J}$, yaitu sekitar $400 \\times \\cos 15^\\circ \\approx 386\\text{ J}$.',
    10, false
  ),
  (
    '66666666-6666-4666-8666-666666661102',
    '33333333-3333-4333-8333-333333333301',
    '55555555-5555-4555-8555-555555555101',
    '11111111-1111-4111-8111-111111111101', -- LS1
    'mission', null, null,
    '[DRAFT] Mengapa usaha yang dilakukan untuk memindahkan koper semakin kecil ketika tali ditarik lebih tegak (sudut $\\theta$ lebih besar), padahal besar gaya tarik $40\\text{ N}$ dan perpindahan $10\\text{ m}$ tetap sama?',
    null,
    'mcq', null, null,
    'Hanya komponen gaya yang sejajar dengan arah perpindahan ($F \\cos\\theta$) yang melakukan usaha. Saat $\\theta$ membesar, komponen mendatar $F \\cos\\theta$ mengecil, sementara komponen vertikal $F \\sin\\theta$ tegak lurus arah gerak sehingga tidak melakukan usaha.',
    10, false
  ),
  (
    '66666666-6666-4666-8666-666666661103',
    '33333333-3333-4333-8333-333333333301',
    '55555555-5555-4555-8555-555555555101',
    '11111111-1111-4111-8111-111111111103', -- LS3
    'mission', null, null,
    '[DRAFT] Dua siswa ingin membandingkan efisiensi sudut tarikan tali ($30^\\circ$ vs $60^\\circ$) terhadap besar usaha. Variabel apa saja yang harus dijaga sama (dikontrol) agar perbandingan tersebut adil secara ilmiah?',
    null,
    'mcq', null, null,
    'Agar pengaruh sudut $\\theta$ dapat diisolasi secara adil, besar gaya tarik ($F$) dan jarak perpindahan ($s$) serta kondisi permukaan lantai harus dikontrol tetap sama.',
    10, false
  ),

  -- ===== M2 Mission Questions (Jarak Henti Kendaraan) =====
  (
    '66666666-6666-4666-8666-666666662101',
    '33333333-3333-4333-8333-333333333302',
    '55555555-5555-4555-8555-555555555201',
    '11111111-1111-4111-8111-111111111102', -- LS2
    'mission', null, null,
    '[DRAFT] Perhatikan tabel data uji pengereman ($m = 1000\\text{ kg}$, $F_{\\text{rem}} = 5000\\text{ N}$). Jika kelajuan mobil dinaikkan menjadi 2 kali lipat (dari $10\\text{ m/s}$ menjadi $20\\text{ m/s}$), berapa kali lipat jarak henti mobil menjadi? (Masukkan angka saja)',
    '{"type":"table","title":"Data Uji Pengereman Mobil","headers":["Kelajuan (km/jam)","Kelajuan (m/s)","Jarak Henti (m)"],"rows":[["36","10","10"],["72","20","40"],["108","30","90"]]}'::jsonb,
    'numeric', 4, 0.1,
    'Dari tabel, saat $v$ naik dari $10\\text{ m/s}$ menjadi $20\\text{ m/s}$ (2 kali lipat), jarak henti naik dari $10\\text{ m}$ menjadi $40\\text{ m}$, yaitu $4$ kali lipat karena $d \\propto v^2$.',
    10, false
  ),
  (
    '66666666-6666-4666-8666-666666662102',
    '33333333-3333-4333-8333-333333333302',
    '55555555-5555-4555-8555-555555555201',
    '11111111-1111-4111-8111-111111111101', -- LS1
    'mission', null, null,
    '[DRAFT] Penjelasan ilmiah manakah yang paling tepat menggunakan teorema usaha-energi untuk fenomena jarak henti pada tabel di atas?',
    null,
    'mcq', null, null,
    'Menurut teorema usaha-energi, $W_{\\text{total}} = \\Delta E_k$, sehingga $-F_{\\text{rem}} \\cdot d = 0 - \\frac{1}{2} m v^2 \\implies d = \\frac{m v^2}{2 F_{\\text{rem}}}$. Karena energi kinetik sebanding dengan $v^2$ dan gaya rem konstan, jarak henti juga sebanding dengan $v^2$.',
    10, false
  ),
  (
    '66666666-6666-4666-8666-666666662103',
    '33333333-3333-4333-8333-333333333302',
    '55555555-5555-4555-8555-555555555201',
    '11111111-1111-4111-8111-111111111103', -- LS3
    'mission', null, null,
    '[DRAFT] Sebuah iklan kampanye berkendara menyatakan: "Menaikkan kecepatan sebesar 20% hanya menambah jarak henti sebesar 20%." Evaluasilah klaim tersebut berdasarkan bukti fisika!',
    null,
    'mcq', null, null,
    'Klaim tersebut keliru. Jika kelajuan menjadi $1{,}2 v$, energi kinetik menjadi $(1{,}2)^2 = 1{,}44$ kali lipat, sehingga dengan gaya rem sama jarak henti bertambah $44\\%$, bukan $20\\%$.',
    10, false
  ),

  -- ===== M3 Mission Questions (Roller Coaster) =====
  (
    '66666666-6666-4666-8666-666666663101',
    '33333333-3333-4333-8333-333333333303',
    '55555555-5555-4555-8555-555555555301',
    '11111111-1111-4111-8111-111111111101', -- LS1
    'mission', null, null,
    '[DRAFT] Kereta $500\\text{ kg}$ dilepas dari tinggi $20\\text{ m}$ ($E_m = 100.000\\text{ J}$, $g = 10\\text{ m/s}^2$). Bila $25\\%$ energi hilang akibat gesekan, dapatkah kereta melewati bukit kedua setinggi $18\\text{ m}$?',
    '{"type":"table","title":"Profil Energi Kereta (m = 500 kg)","headers":["Titik","Em Tersedia (J)","Ep Dibutuhkan di Puncak 2 (J)"],"rows":[["Puncak 1 (20 m)","100.000","—"],["Setelah gesek 25%","75.000","90.000 (untuk h = 18 m)"]]}'::jsonb,
    'mcq', null, null,
    'Tidak dapat melewatinya. Energi tersisa setelah kehilangan $25\\%$ akibat gaya gesek ($W_{\\text{nk}} = \\Delta E_m$) adalah $75.000\\text{ J}$, sedangkan mencapai tinggi $18\\text{ m}$ membutuhkan $E_p = 500 \\times 10 \\times 18 = 90.000\\text{ J}$.',
    10, false
  ),
  (
    '66666666-6666-4666-8666-666666663102',
    '33333333-3333-4333-8333-333333333303',
    '55555555-5555-4555-8555-555555555301',
    '11111111-1111-4111-8111-111111111102', -- LS2
    'mission', null, null,
    '[DRAFT] Saat melakukan simulasi PhET Energy Skate Park dengan fitur gesekan (Friction) aktif, bagaimana pola grafik $E_k$, $E_p$, $E_{\\text{thermal}}$, dan $E_{\\text{total}}$ selama pemain meluncur bolak-balik?',
    null,
    'mcq', null, null,
    'Dengan gaya gesek bekerja ($W_{\\text{nk}} < 0$), $E_{\\text{total}}$ sistem tetap konstan tetapi jumlah $E_m = E_k + E_p$ terus menurun seiring bertambahnya $E_{\\text{thermal}}$.',
    10, false
  ),
  (
    '66666666-6666-4666-8666-666666663103',
    '33333333-3333-4333-8333-333333333303',
    '55555555-5555-4555-8555-555555555301',
    '11111111-1111-4111-8111-111111111103', -- LS3
    'mission', null, null,
    '[DRAFT] Kamu diminta merancang percobaan di simulasi PhET untuk menguji pengaruh besar gaya gesek terhadap ketinggian maksimum yang dicapai di sisi seberang. Kombinasi variabel manakah yang tepat?',
    null,
    'mcq', null, null,
    'Variabel bebas (yang diubah): tingkat gesekan (Friction). Variabel terikat (yang diukur): ketinggian maksimum di sisi seberang. Variabel kontrol: ketinggian awal pelepasan, massa pemain, dan gravitasi.',
    10, false
  ),

  -- ===== M4 Mission Questions (Memilih Pembangkit) =====
  (
    '66666666-6666-4666-8666-666666664101',
    '33333333-3333-4333-8333-333333333304',
    '55555555-5555-4555-8555-555555555401',
    '11111111-1111-4111-8111-111111111102', -- LS2
    'mission', null, null,
    '[DRAFT] Pembangkit B menerima energi masuk $400\\text{ MJ}$ dan menghasilkan energi listrik berguna $140\\text{ MJ}$. Berapa persen (%) efisiensi Pembangkit B? (Masukkan angka saja)',
    '{"type":"table","title":"Perbandingan Pembangkit","headers":["Pembangkit","Energi Masuk (MJ)","Listrik Keluar (MJ)","Efisiensi (%)"],"rows":[["Pembangkit A","500","150","30%"],["Pembangkit B","400","140","?"]]}'::jsonb,
    'numeric', 35, 0.5,
    'Efisiensi $\\eta = \\frac{140}{400} \\times 100\\% = 35\\%$. Pembangkit B lebih efisien daripada Pembangkit A ($30\\%$).',
    10, false
  ),
  (
    '66666666-6666-4666-8666-666666664102',
    '33333333-3333-4333-8333-333333333304',
    '55555555-5555-4555-8555-555555555401',
    '11111111-1111-4111-8111-111111111103', -- LS3
    'mission', null, null,
    '[DRAFT] Sebuah iklan generator mengklaim efisiensi $90\\%$ dengan hanya membandingkan output listrik terhadap energi mekanik poros tanpa menghitung energi bahan bakar yang hilang sebagai panas gas buang. Apa kesimpulan evaluasi yang paling tepat?',
    null,
    'mcq', null, null,
    'Klaim tersebut menyesatkan karena tidak memperhitungkan seluruh energi masuk total (bahan bakar) dan rugi energi termal pada proses pembakaran.',
    10, false
  ),

  -- ===== Practice Questions (1 per module for FR-QST-08) =====
  (
    '66666666-6666-4666-8666-666666661201',
    '33333333-3333-4333-8333-333333333301', null,
    '11111111-1111-4111-8111-111111111101', 'practice', null, null,
    '[DRAFT] Latihan M1: Sebuah peti ditarik dengan gaya $50\\text{ N}$ membentuk sudut $60^\\circ$ terhadap lantai mendatar sejauh $6\\text{ m}$ ($\\cos 60^\\circ = 0{,}5$). Hitung usaha gaya tarik tersebut dalam Joule!',
    null, 'numeric', 150, 1,
    '$W = F \\cdot s \\cdot \\cos 60^\\circ = 50 \\times 6 \\times 0{,}5 = 150\\text{ J}$.',
    10, false
  ),
  (
    '66666666-6666-4666-8666-666666662201',
    '33333333-3333-4333-8333-333333333302', null,
    '11111111-1111-4111-8111-111111111102', 'practice', null, null,
    '[DRAFT] Latihan M2: Gaya konstan $20\\text{ N}$ searah gerak bekerja pada benda dari $s = 0\\text{ m}$ hingga $s = 5\\text{ m}$. Berapakah usaha total (luas grafik $F$-$s$) yang dilakukan gaya tersebut dalam Joule?',
    null, 'numeric', 100, 1,
    'Luas persegi panjang di bawah grafik $F$-$s$ adalah $W = F \\times s = 20 \\times 5 = 100\\text{ J}$.',
    10, false
  ),
  (
    '66666666-6666-4666-8666-666666663201',
    '33333333-3333-4333-8333-333333333303', null,
    '11111111-1111-4111-8111-111111111101', 'practice', null, null,
    '[DRAFT] Latihan M3: Benda bermassa $2\\text{ kg}$ jatuh bebas tanpa gesekan dari ketinggian $5\\text{ m}$ ($g = 10\\text{ m/s}^2$). Berapa energi kinetik benda tepat saat menyentuh tanah (dalam Joule)?',
    null, 'numeric', 100, 1,
    'Karena tanpa gesekan (hanya gravitasi), $E_{k2} = E_{p1} = m g h = 2 \\times 10 \\times 5 = 100\\text{ J}$.',
    10, false
  ),
  (
    '66666666-6666-4666-8666-666666664201',
    '33333333-3333-4333-8333-333333333304', null,
    '11111111-1111-4111-8111-111111111102', 'practice', null, null,
    '[DRAFT] Latihan M4: Sebuah motor listrik menyerap energi listrik $200\\text{ J}$ dan menghasilkan usaha mekanik berguna $160\\text{ J}$. Berapa persen (%) efisiensinya?',
    null, 'numeric', 80, 0.5,
    '$\\eta = \\frac{160}{200} \\times 100\\% = 80\\%$.',
    10, false
  ),

  -- ===== Paired Test Questions (Form A & B per module covering LS1, LS2, LS3) [DRAFT] =====
  -- M1 Pair 1 (LS1)
  (
    '77777777-7777-4777-8777-777777771101', '33333333-3333-4333-8333-333333333301', null,
    '11111111-1111-4111-8111-111111111101', 'test', 'A', '88888888-8888-4888-8888-888888881001',
    '[DRAFT Tes M1 Form A] Seorang pelajar mendorong tembok dengan gaya $200\\text{ N}$ selama $10$ detik namun tembok tidak bergeser sama sekali. Menurut konsep fisika, berapakah usaha yang dilakukan pada tembok dan mengapa?',
    null, 'mcq', null, null, 'Usaha bernilai $0\\text{ J}$ karena perpindahan tembok $s = 0$.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777771102', '33333333-3333-4333-8333-333333333301', null,
    '11111111-1111-4111-8111-111111111101', 'test', 'B', '88888888-8888-4888-8888-888888881001',
    '[DRAFT Tes M1 Form B] Seorang petugas perpustakaan menopang buku seberat $30\\text{ N}$ di telapak tangan secara vertikal lalu berjalan lurus mendatar sejauh $8\\text{ m}$ dengan kecepatan tetap. Mengapa usaha oleh gaya normal tangan pada buku bernilai nol?',
    null, 'mcq', null, null, 'Gaya penopang berarah vertikal ke atas, tegak lurus ($90^\\circ$) terhadap arah perpindahan horizontal sehingga $\\cos 90^\\circ = 0$.', 0, false
  ),
  -- M1 Pair 2 (LS2)
  (
    '77777777-7777-4777-8777-777777771201', '33333333-3333-4333-8333-333333333301', null,
    '11111111-1111-4111-8111-111111111102', 'test', 'A', '88888888-8888-4888-8888-888888881002',
    '[DRAFT Tes M1 Form A] Tabel menunjukkan gaya tarik $F = 20\\text{ N}$ pada jarak $s = 5\\text{ m}$ dengan sudut $0^\\circ, 60^\\circ, 90^\\circ$ menghasilkan usaha $100\\text{ J}, 50\\text{ J}, 0\\text{ J}$. Berapakah usaha (dalam Joule) jika sudut dibuat $60^\\circ$ tetapi jarak menjadi $10\\text{ m}$?',
    null, 'numeric', 100, 1, '$W = 20 \\times 10 \\times \\cos 60^\\circ = 100\\text{ J}$.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777771202', '33333333-3333-4333-8333-333333333301', null,
    '11111111-1111-4111-8111-111111111102', 'test', 'B', '88888888-8888-4888-8888-888888881002',
    '[DRAFT Tes M1 Form B] Gaya tarik $30\\text{ N}$ memindahkan balok sejauh $4\\text{ m}$ pada sudut $60^\\circ$ ($\\cos 60^\\circ = 0{,}5$). Berapakah besar usaha yang dilakukan gaya tersebut dalam Joule?',
    null, 'numeric', 60, 1, '$W = 30 \\times 4 \\times 0{,}5 = 60\\text{ J}$.', 0, false
  ),
  -- M1 Pair 3 (LS3)
  (
    '77777777-7777-4777-8777-777777771301', '33333333-3333-4333-8333-333333333301', null,
    '11111111-1111-4111-8111-111111111103', 'test', 'A', '88888888-8888-4888-8888-888888881003',
    '[DRAFT Tes M1 Form A] Untuk membuktikan bahwa gaya gesek melakukan usaha negatif, siswa mendorong balok di lantai keramik dan karpet dengan jarak berbeda-beda. Mengapa rancangan penyelidikan ini kurang valid?',
    null, 'mcq', null, null, 'Jarak perpindahan tidak dikontrol sama saat membandingkan dua permukaan berbeda.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777771302', '33333333-3333-4333-8333-333333333301', null,
    '11111111-1111-4111-8111-111111111103', 'test', 'B', '88888888-8888-4888-8888-888888881003',
    '[DRAFT Tes M1 Form B] Peneliti ingin menguji apakah sudut tarik tali memengaruhi usaha pada troli. Data apa yang paling krusial untuk dikontrol agar kesimpulan sahih?',
    null, 'mcq', null, null, 'Besar gaya tarik dan jarak perpindahan troli harus dijaga tetap.', 0, false
  ),

  -- M2 Pair 1 (LS1), Pair 2 (LS2), Pair 3 (LS3)
  (
    '77777777-7777-4777-8777-777777772101', '33333333-3333-4333-8333-333333333302', null,
    '11111111-1111-4111-8111-111111111101', 'test', 'A', '88888888-8888-4888-8888-888888882001',
    '[DRAFT Tes M2 Form A] Sebuah mobil melaju dengan kelajuan menjadi 3 kali lipat dari semula. Bagaimana perubahan energi kinetiknya menurut konsep fisika?',
    null, 'mcq', null, null, 'Energi kinetik menjadi $3^2 = 9$ kali lipat karena $E_k = \\frac{1}{2} m v^2$.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777772102', '33333333-3333-4333-8333-333333333302', null,
    '11111111-1111-4111-8111-111111111101', 'test', 'B', '88888888-8888-4888-8888-888888882001',
    '[DRAFT Tes M2 Form B] Dua benda bermassa sama bergerak dengan perbandingan kelajuan $1 : 2$. Mengapa benda kedua membutuhkan usaha pengereman 4 kali lebih besar untuk berhenti?',
    null, 'mcq', null, null, 'Usaha total sama dengan perubahan energi kinetik yang sebanding dengan kuadrat kelajuan ($v^2$).', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777772201', '33333333-3333-4333-8333-333333333302', null,
    '11111111-1111-4111-8111-111111111102', 'test', 'A', '88888888-8888-4888-8888-888888882002',
    '[DRAFT Tes M2 Form A] Sebuah gaya berubah linier dari $0\\text{ N}$ ke $40\\text{ N}$ sepanjang perpindahan $0\\text{ m}$ sampai $6\\text{ m}$ (membentuk segitiga pada grafik $F$-$s$). Berapa usaha totalnya dalam Joule?',
    null, 'numeric', 120, 1, 'Luas segitiga: $\\frac{1}{2} \\times 6 \\times 40 = 120\\text{ J}$.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777772202', '33333333-3333-4333-8333-333333333302', null,
    '11111111-1111-4111-8111-111111111102', 'test', 'B', '88888888-8888-4888-8888-888888882002',
    '[DRAFT Tes M2 Form B] Gaya berubah linier dari $0\\text{ N}$ ke $30\\text{ N}$ sepanjang perpindahan $0\\text{ m}$ sampai $8\\text{ m}$ (grafik segitiga $F$-$s$). Berapa usaha totalnya dalam Joule?',
    null, 'numeric', 120, 1, 'Luas segitiga: $\\frac{1}{2} \\times 8 \\times 30 = 120\\text{ J}$.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777772301', '33333333-3333-4333-8333-333333333302', null,
    '11111111-1111-4111-8111-111111111103', 'test', 'A', '88888888-8888-4888-8888-888888882003',
    '[DRAFT Tes M2 Form A] Brosur ban mengklaim "jarak henti hanya bergantung pada massa mobil, tidak pada kecepatan". Penilaian ilmiah manakah yang benar?',
    null, 'mcq', null, null, 'Klaim salah karena $d = \\frac{m v^2}{2 F_{\\text{rem}}}$ justru sangat dipengaruhi kuadrat kecepatan.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777772302', '33333333-3333-4333-8333-333333333302', null,
    '11111111-1111-4111-8111-111111111103', 'test', 'B', '88888888-8888-4888-8888-888888882003',
    '[DRAFT Tes M2 Form B] Seorang komentator menyebut "kecepatan naik 50% hanya menaikkan jarak henti 50%". Evaluasi bukti fisikanya!',
    null, 'mcq', null, null, 'Keliru, kenaikan kelajuan menjadi $1{,}5 v$ membuat jarak henti menjadi $(1{,}5)^2 = 2{,}25$ kali (naik $125\\%$).', 0, false
  ),

  -- M3 Pair 1 (LS1), Pair 2 (LS2), Pair 3 (LS3)
  (
    '77777777-7777-4777-8777-777777773101', '33333333-3333-4333-8333-333333333303', null,
    '11111111-1111-4111-8111-111111111101', 'test', 'A', '88888888-8888-4888-8888-888888883001',
    '[DRAFT Tes M3 Form A] Sebuah bola dilepas dari puncak lintasan kasar berhambatan setinggi $h_1$. Mengapa ketinggian $h_2$ di sisi seberang lebih rendah daripada $h_1$?',
    null, 'mcq', null, null, 'Gaya gesek melakukan usaha negatif ($W_{\\text{nk}} = \\Delta E_m < 0$) sehingga sebagian energi mekanik berubah menjadi panas.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777773102', '33333333-3333-4333-8333-333333333303', null,
    '11111111-1111-4111-8111-111111111101', 'test', 'B', '88888888-8888-4888-8888-888888883001',
    '[DRAFT Tes M3 Form B] Pada lintasan ayunan tanpa gesek, mengapa bandul selalu kembali mencapai ketinggian yang sama di sisi seberang?',
    null, 'mcq', null, null, 'Hanya gaya konservatif gravitasi yang melakukan usaha sehingga energi mekanik $E_m = E_k + E_p$ kekal.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777773201', '33333333-3333-4333-8333-333333333303', null,
    '11111111-1111-4111-8111-111111111102', 'test', 'A', '88888888-8888-4888-8888-888888883002',
    '[DRAFT Tes M3 Form A] Pada titik tertentu di lintasan, $E_p = 60\\text{ J}$ dan $E_k = 40\\text{ J}$. Jika benda turun hingga $E_p = 20\\text{ J}$ dan $15\\text{ J}$ berubah menjadi energi panas akibat gesekan, berapakah $E_k$ sekarang (dalam Joule)?',
    null, 'numeric', 65, 1, 'Energi mekanik awal $100\\text{ J}$; setelah berkurang $15\\text{ J}$ menjadi $85\\text{ J}$. Jadi $E_k = 85 - 20 = 65\\text{ J}$.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777773202', '33333333-3333-4333-8333-333333333303', null,
    '11111111-1111-4111-8111-111111111102', 'test', 'B', '88888888-8888-4888-8888-888888883002',
    '[DRAFT Tes M3 Form B] Pada puncak lintasan, $E_p = 120\\text{ J}$ dan $E_k = 0\\text{ J}$. Di dasar lintasan ($E_p = 0\\text{ J}$), tercatat $20\\text{ J}$ menjadi energi termal. Berapakah $E_k$ di dasar lintasan (dalam Joule)?',
    null, 'numeric', 100, 1, '$E_k = 120 - 20 = 100\\text{ J}$.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777773301', '33333333-3333-4333-8333-333333333303', null,
    '11111111-1111-4111-8111-111111111103', 'test', 'A', '88888888-8888-4888-8888-888888883003',
    '[DRAFT Tes M3 Form A] Siswa ingin menyelidiki apakah massa pemain skateboard memengaruhi kelajuan di dasar lintasan licin. Variabel apakah yang harus dibuat tetap?',
    null, 'mcq', null, null, 'Ketinggian awal pelepasan dan kondisi lintasan tanpa gesek harus dikontrol.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777773302', '33333333-3333-4333-8333-333333333303', null,
    '11111111-1111-4111-8111-111111111103', 'test', 'B', '88888888-8888-4888-8888-888888883003',
    '[DRAFT Tes M3 Form B] Dalam uji simulasi pengaruh gaya gesek terhadap kehilangan energi mekanik, apa yang harus diamati sebagai variabel terikat?',
    null, 'mcq', null, null, 'Besar energi termal yang terbentuk atau selisih energi mekanik awal dan akhir.', 0, false
  ),

  -- M4 Pair 1 (LS1), Pair 2 (LS2), Pair 3 (LS3)
  (
    '77777777-7777-4777-8777-777777774101', '33333333-3333-4333-8333-333333333304', null,
    '11111111-1111-4111-8111-111111111101', 'test', 'A', '88888888-8888-4888-8888-888888884001',
    '[DRAFT Tes M4 Form A] Mengapa tidak ada mesin nyata yang dapat mencapai efisiensi $100\\%$ dalam mengubah energi bahan bakar menjadi gerak?',
    null, 'mcq', null, null, 'Sebagian energi selalu terdisipasi menjadi kalor/panas atau bunyi akibat gaya gesek dan proses termal.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777774102', '33333333-3333-4333-8333-333333333304', null,
    '11111111-1111-4111-8111-111111111101', 'test', 'B', '88888888-8888-4888-8888-888888884001',
    '[DRAFT Tes M4 Form B] Sebuah mesin pompa air menerima energi listrik $500\\text{ J}$ tetapi hanya menghasilkan energi potensial air $350\\text{ J}$. Ke mana perginya selisih $150\\text{ J}$ tersebut?',
    null, 'mcq', null, null, 'Berubah menjadi energi panas dan bunyi pada motor pompa serta gesekan fluida.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777774201', '33333333-3333-4333-8333-333333333304', null,
    '11111111-1111-4111-8111-111111111102', 'test', 'A', '88888888-8888-4888-8888-888888884002',
    '[DRAFT Tes M4 Form A] Panel surya menerima energi cahaya matahari $1000\\text{ J}$ dan menghasilkan energi listrik $180\\text{ J}$. Berapa persen (%) efisiensi panel tersebut?',
    null, 'numeric', 18, 0.5, '$\\eta = \\frac{180}{1000} \\times 100\\% = 18\\%$.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777774202', '33333333-3333-4333-8333-333333333304', null,
    '11111111-1111-4111-8111-111111111102', 'test', 'B', '88888888-8888-4888-8888-888888884002',
    '[DRAFT Tes M4 Form B] Turbin angin menerima energi kinetik angin $800\\text{ J}$ dan menghasilkan listrik $240\\text{ J}$. Berapa persen (%) efisiensi turbin tersebut?',
    null, 'numeric', 30, 0.5, '$\\eta = \\frac{240}{800} \\times 100\\% = 30\\%$.', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777774301', '33333333-3333-4333-8333-333333333304', null,
    '11111111-1111-4111-8111-111111111103', 'test', 'A', '88888888-8888-4888-8888-888888884003',
    '[DRAFT Tes M4 Form A] Sebuah produk alat penghemat listrik mengklaim dapat menggandakan energi keluar sehingga efisiensinya mencapai $120\\%$. Bagaimana sikap evaluasi ilmiah terhadap klaim ini?',
    null, 'mcq', null, null, 'Ditolak karena melanggar hukum kekekalan energi (energi berguna tidak dapat melebihi energi masuk).', 0, false
  ),
  (
    '77777777-7777-4777-8777-777777774302', '33333333-3333-4333-8333-333333333304', null,
    '11111111-1111-4111-8111-111111111103', 'test', 'B', '88888888-8888-4888-8888-888888884003',
    '[DRAFT Tes M4 Form B] Sebuah studi mengklaim lampu A lebih hemat hanya karena daya keluarnya besar tanpa mengukur daya listrik masuknya. Mengapa bukti studi tersebut tidak cukup?',
    null, 'mcq', null, null, 'Efisiensi memerlukan perbandingan antara energi berguna dan energi masuk secara bersamaan.', 0, false
  )
on conflict (id) do nothing;

-- 7. Question Options (MCQ Distractors & Misconception Feedback) [DRAFT]
insert into public.question_options (question_id, label, option_text, is_correct, feedback)
values
  -- M1 Mission Q1
  ('66666666-6666-4666-8666-666666661101', 'A', 'Usaha membesar saat sudut diperbesar; pada 15° sekitar 420 J', false, 'Periksa kembali tabel: dari 0° ke 60°, angka usaha justru turun dari 400 J menjadi 200 J.'),
  ('66666666-6666-4666-8666-666666661101', 'B', 'Usaha mengecil saat sudut diperbesar; pada 15° sekitar 386 J', true, 'Tepat! Semakin besar sudut θ, nilai cos θ semakin kecil sehingga usaha menurun.'),
  ('66666666-6666-4666-8666-666666661101', 'C', 'Usaha mengecil saat sudut diperbesar; pada 15° sekitar 250 J', false, '15° berada di antara 0° (400 J) dan 30° (346 J), sehingga nilainya harus berada di rentang 346–400 J.'),
  ('66666666-6666-4666-8666-666666661101', 'D', 'Usaha tetap sama karena gaya dan perpindahan tidak berubah', false, 'Arah gaya memengaruhi seberapa besar komponen gaya yang searah gerak.'),

  -- M1 Mission Q2
  ('66666666-6666-4666-8666-666666661102', 'A', 'Komponen gaya sejajar perpindahan (F cos θ) mengecil saat sudut diperbesar', true, 'Benar! Hanya komponen gaya searah perpindahan yang berkontribusi pada usaha.'),
  ('66666666-6666-4666-8666-666666661102', 'B', 'Komponen gaya sejajar perpindahan adalah F sin θ sehingga mengecil', false, 'Hati-hati: komponen sejajar lantai adalah F cos θ, bukan F sin θ. Nilai sin θ justru membesar saat sudut naik dari 0° ke 90°.'),
  ('66666666-6666-4666-8666-666666661102', 'C', 'Massa koper bertambah saat tali diangkat lebih tinggi', false, 'Massa benda tidak berubah akibat sudut tarikan.'),
  ('66666666-6666-4666-8666-666666661102', 'D', 'Perpindahan koper otomatis menjadi nol saat ditarik miring', false, 'Pada skenario ini koper tetap berpindah sejauh 10 m.'),

  -- M1 Mission Q3
  ('66666666-6666-4666-8666-666666661103', 'A', 'Hanya jenis warna koper yang perlu disamakan', false, 'Warna koper tidak memengaruhi usaha mekanik.'),
  ('66666666-6666-4666-8666-666666661103', 'B', 'Besar gaya tarik, jarak perpindahan, dan kondisi lantai harus sama', true, 'Tepat! Mengontrol F, s, dan permukaan membuat pengaruh sudut θ dapat dibandingkan secara adil.'),
  ('66666666-6666-4666-8666-666666661103', 'C', 'Sudut tali harus dibuat sama pada kedua percobaan', false, 'Sudut tali adalah variabel bebas yang sengaja ingin dibandingkan.'),
  ('66666666-6666-4666-8666-666666661103', 'D', 'Tidak ada yang perlu dikontrol asalkan waktu tariknya sama', false, 'Jika gaya dan perpindahan berbeda, perbedaan usaha tidak bisa disimpulkan berasal dari sudut.'),

  -- M2 Mission Q2
  ('66666666-6666-4666-8666-666666662102', 'A', 'Gaya rem melakukan usaha untuk mengurangi energi kinetik yang sebanding dengan kuadrat kelajuan (v²)', true, 'Tepat! Karena W_total = ΔEk dan Ek = ½mv², maka d berbanding lurus dengan v².'),
  ('66666666-6666-4666-8666-666666662102', 'B', 'Energi kinetik sebanding lurus dengan v sehingga jarak henti bertambah karena waktu reaksi', false, 'Energi kinetik bergantung pada v², bukan v pangkat satu.'),
  ('66666666-6666-4666-8666-666666662102', 'C', 'Massa mobil bertambah saat kecepatan meningkat', false, 'Dalam mekanika klasik kecepatan kendaraan, massa mobil dianggap tetap.'),
  ('66666666-6666-4666-8666-666666662102', 'D', 'Gaya pengereman otomatis berkurang menjadi seperempatnya', false, 'Pada skenario uji, gaya rem dijaga konstan 5000 N.'),

  -- M2 Mission Q3
  ('66666666-6666-4666-8666-666666662103', 'A', 'Klaim benar karena kenaikan 20% kecepatan menambah jarak henti tepat 20%', false, 'Perhatikan hubungan kuadrat: (1,20)² = 1,44.'),
  ('66666666-6666-4666-8666-666666662103', 'B', 'Klaim keliru karena jarak henti justru naik 44% menjadi 1,44 kali semula', true, 'Tepat! Kenaikan kelajuan 20% membuat v² naik 44%.'),
  ('66666666-6666-4666-8666-666666662103', 'C', 'Klaim benar karena usaha rem hanya bergantung pada massa mobil', false, 'Usaha rem harus menyerap seluruh energi kinetik awal ½mv².'),
  ('66666666-6666-4666-8666-666666662103', 'D', 'Jarak henti justru berkurang karena momentum bertambah', false, 'Kelajuan lebih besar memerlukan jarak pengereman lebih panjang.'),

  -- M3 Mission Q1
  ('66666666-6666-4666-8666-666666663101', 'A', 'Dapat, karena energi mekanik selalu kekal pada lintasan apa pun', false, 'Hati-hati: kekekalan Em hanya berlaku jika tidak ada gaya gesek (non-konservatif).'),
  ('66666666-6666-4666-8666-666666663101', 'B', 'Dapat, karena bukit kedua lebih rendah (18 m < 20 m)', false, 'Walaupun 18 m < 20 m, kehilangan 25% energi menyisakan 75.000 J, sedangkan bukit 18 m butuh Ep = 90.000 J.'),
  ('66666666-6666-4666-8666-666666663101', 'C', 'Tidak dapat, karena energi tersisa 75.000 J lebih kecil dari kebutuhan Ep 90.000 J', true, 'Benar! Energi mekanik berkurang akibat usaha negatif gaya gesek sehingga tidak cukup mencapai 18 m.'),
  ('66666666-6666-4666-8666-666666663101', 'D', 'Tidak dapat, karena energi kinetik di puncak awal sudah negatif', false, 'Energi kinetik tidak pernah bernilai negatif.'),

  -- M3 Mission Q2
  ('66666666-6666-4666-8666-666666663102', 'A', 'Ek + Ep tetap konstan sedangkan E_thermal selalu nol', false, 'Jika gesekan aktif, energi termal pasti muncul dan meningkat.'),
  ('66666666-6666-4666-8666-666666663102', 'B', 'Ek + Ep menurun bertahap seiring meningkatnya E_thermal, sementara E_total tetap', true, 'Tepat! Energi mekanik berubah menjadi energi termal akibat gesekan, sedangkan energi total semesta tetap.'),
  ('66666666-6666-4666-8666-666666663102', 'C', 'E_total terus menurun hingga seluruh energi hilang musnah', false, 'Energi tidak hilang musnah, melainkan berubah bentuk menjadi energi termal.'),
  ('66666666-6666-4666-8666-666666663102', 'D', 'Ep terus bertambah melampaui tinggi awal pelepasan', false, 'Tanpa dorongan tambahan, benda tidak bisa naik lebih tinggi dari titik awal.'),

  -- M3 Mission Q3
  ('66666666-6666-4666-8666-666666663103', 'A', 'Ubah: tingkat gesekan; Ukur: ketinggian maksimum; Kontrol: tinggi awal & massa', true, 'Benar! Desain eksperimen terkontrol yang baik hanya mengubah satu variabel bebas.'),
  ('66666666-6666-4666-8666-666666663103', 'B', 'Ubah: tinggi awal dan gesekan sekaligus; Ukur: warna lintasan', false, 'Mengubah dua variabel bebas sekaligus membuat penyebab perubahan tidak dapat dipastikan.'),
  ('66666666-6666-4666-8666-666666663103', 'C', 'Ubah: gravitasi; Kontrol: tingkat gesekan', false, 'Tujuan percobaan adalah menguji pengaruh gesekan, bukan gravitasi.'),
  ('66666666-6666-4666-8666-666666663103', 'D', 'Tidak perlu mengontrol tinggi awal karena tidak berpengaruh', false, 'Tinggi awal menentukan energi awal sistem, sehingga wajib dikontrol.'),

  -- M4 Mission Q2
  ('66666666-6666-4666-8666-666666664102', 'A', 'Klaim dapat dipercaya karena listrik keluar memang 90% dari gerak poros', false, 'Evaluasi harus memeriksa seluruh energi masuk utama (bahan bakar), bukan hanya tahap akhir.'),
  ('66666666-6666-4666-8666-666666664102', 'B', 'Klaim menyesatkan karena energi masuk bahan bakar dan rugi panas diabaikan dalam perhitungan', true, 'Tepat! Efisiensi keseluruhan harus membagi energi berguna dengan total energi masuk sebenarnya.'),
  ('66666666-6666-4666-8666-666666664102', 'C', 'Klaim benar asalkan harga generator murah', false, 'Harga tidak menentukan efisiensi fisika.'),
  ('66666666-6666-4666-8666-666666664102', 'D', 'Efisiensi seharusnya 110% jika panas ikut dihitung sebagai listrik', false, 'Energi panas yang terbuang bukan energi listrik berguna.'),

  -- Test Question Options (Form A & B)
  ('77777777-7777-4777-8777-777777771101', 'A', '0 J, karena perpindahan tembok sama dengan nol', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777771101', 'B', '2000 J, karena gaya dikalikan waktu dorong', false, 'Usaha bergantung pada perpindahan, bukan waktu.'),
  ('77777777-7777-4777-8777-777777771101', 'C', '200 J, karena gaya yang dikeluarkan tetap besar', false, 'Tanpa perpindahan, usaha mekanik tetap nol.'),
  ('77777777-7777-4777-8777-777777771101', 'D', '20 J, karena dibagi selang waktu', false, 'Bukan konsep usaha.'),

  ('77777777-7777-4777-8777-777777771102', 'A', '240 J, karena gaya 30 N dikali jarak 8 m', false, 'Perhatikan sudut antara gaya vertikal dan perpindahan horizontal.'),
  ('77777777-7777-4777-8777-777777771102', 'B', '0 J, karena gaya vertikal tegak lurus (90°) terhadap perpindahan horizontal', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777771102', 'C', '30 J, karena buku tetap ditahan tidak jatuh', false, 'Menahan benda tanpa perpindahan searah gaya berarti W = 0.'),
  ('77777777-7777-4777-8777-777777771102', 'D', '-240 J, karena melawan gravitasi', false, 'Arah perpindahan horizontal, tidak melawan gravitasi.'),

  ('77777777-7777-4777-8777-777777771301', 'A', 'Jarak perpindahan tidak dikontrol sama saat membandingkan dua permukaan', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777771301', 'B', 'Lantai keramik terlalu licin untuk eksperimen', false, 'Perbedaan permukaan memang variabel yang diuji.'),
  ('77777777-7777-4777-8777-777777771301', 'C', 'Usaha selalu positif pada permukaan datar', false, 'Gaya gesek melakukan usaha negatif.'),
  ('77777777-7777-4777-8777-777777771301', 'D', 'Balok tidak boleh memiliki massa', false, 'Semua benda nyata memiliki massa.'),

  ('77777777-7777-4777-8777-777777771302', 'A', 'Besar gaya tarik dan jarak perpindahan troli', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777771302', 'B', 'Warna tali yang digunakan', false, 'Tidak memengaruhi besar usaha.'),
  ('77777777-7777-4777-8777-777777771302', 'C', 'Sudut tarik tali pada semua percobaan', false, 'Sudut adalah variabel bebas.'),
  ('77777777-7777-4777-8777-777777771302', 'D', 'Nama siswa penarik troli', false, 'Tidak memengaruhi variabel fisis jika gaya dikontrol.'),

  ('77777777-7777-4777-8777-777777772101', 'A', 'Menjadi 3 kali lipat', false, 'Ingat Ek = ½mv².'),
  ('77777777-7777-4777-8777-777777772101', 'B', 'Menjadi 6 kali lipat', false, 'Bukan 2×3.'),
  ('77777777-7777-4777-8777-777777772101', 'C', 'Menjadi 9 kali lipat', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777772101', 'D', 'Tetap sama', false, 'Kelajuan berubah mengubah Ek.'),

  ('77777777-7777-4777-8777-777777772102', 'A', 'Karena energi kinetik sebanding dengan v²', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777772102', 'B', 'Karena massa benda kedua 4 kali lebih besar', false, 'Soal menyatakan kedua benda bermassa sama.'),
  ('77777777-7777-4777-8777-777777772102', 'C', 'Karena percepatan gravitasi meningkat', false, 'Gravitasi konstan.'),
  ('77777777-7777-4777-8777-777777772102', 'D', 'Karena gaya rem menjadi nol', false, 'Rem bekerja dengan gaya tetap.'),

  ('77777777-7777-4777-8777-777777772301', 'A', 'Benar, kelajuan tidak memengaruhi jarak henti', false, 'Jarak henti bergantung kuat pada v².'),
  ('77777777-7777-4777-8777-777777772301', 'B', 'Salah, jarak henti bergantung pada kuadrat kecepatan dan massa', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777772301', 'C', 'Benar, asalkan ban baru', false, 'Hukum fisika tetap berlaku.'),
  ('77777777-7777-4777-8777-777777772301', 'D', 'Salah, jarak henti hanya bergantung pada warna jalan', false, 'Tidak relevan.'),

  ('77777777-7777-4777-8777-777777772302', 'A', 'Benar, pertambahan jarak henti tepat 50%', false, 'Perhatikan (1,5)² = 2,25.'),
  ('77777777-7777-4777-8777-777777772302', 'B', 'Keliru, jarak henti naik 125% menjadi 2,25 kali semula', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777772302', 'C', 'Keliru, jarak henti turun 50%', false, 'Kelajuan lebih tinggi memperpanjang jarak henti.'),
  ('77777777-7777-4777-8777-777777772302', 'D', 'Benar, karena Ek berbanding lurus dengan v', false, 'Ek berbanding lurus dengan v².'),

  ('77777777-7777-4777-8777-777777773101', 'A', 'Gaya gesek melakukan usaha negatif sehingga energi mekanik berkurang menjadi panas', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777773101', 'B', 'Gravitasi berhenti bekerja di sisi seberang', false, 'Gravitasi selalu bekerja.'),
  ('77777777-7777-4777-8777-777777773101', 'C', 'Energi mekanik bertambah besar', false, 'Gesekan mengurangi Em.'),
  ('77777777-7777-4777-8777-777777773101', 'D', 'Massa bola habis di tengah jalan', false, 'Massa tetap.'),

  ('77777777-7777-4777-8777-777777773102', 'A', 'Karena hanya gaya konservatif yang bekerja sehingga energi mekanik kekal', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777773102', 'B', 'Karena tali ayunan memanjang otomatis', false, 'Panjang tali tetap.'),
  ('77777777-7777-4777-8777-777777773102', 'C', 'Karena kecepatan di puncak selalu maksimum', false, 'Di puncak kecepatan sesaat nol.'),
  ('77777777-7777-4777-8777-777777773102', 'D', 'Karena gesekan udara mempercepat bandul', false, 'Tanpa gesekan tidak ada gaya hambat.'),

  ('77777777-7777-4777-8777-777777773301', 'A', 'Ketinggian awal pelepasan dan kondisi tanpa gesek', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777773301', 'B', 'Massa pemain harus selalu tetap', false, 'Massa adalah variabel bebas yang diuji.'),
  ('77777777-7777-4777-8777-777777773301', 'C', 'Semua variabel diubah bersama', false, 'Tidak valid secara eksperimental.'),
  ('77777777-7777-4777-8777-777777773301', 'D', 'Kelajuan di dasar lintasan', false, 'Kelajuan adalah variabel terikat.'),

  ('77777777-7777-4777-8777-777777773302', 'A', 'Energi termal yang muncul dan selisih Em awal-akhir', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777773302', 'B', 'Besar percepatan gravitasi Bumi', false, 'Gravitasi konstan.'),
  ('77777777-7777-4777-8777-777777773302', 'C', 'Warna skateboard yang dipilih', false, 'Tidak relevan.'),
  ('77777777-7777-4777-8777-777777773302', 'D', 'Bentuk lintasan di luar layar', false, 'Tidak diukur.'),

  ('77777777-7777-4777-8777-777777774101', 'A', 'Sebagian energi selalu terdisipasi menjadi panas atau bunyi', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777774101', 'B', 'Karena listrik selalu bermuatan negatif', false, 'Tidak relevan.'),
  ('77777777-7777-4777-8777-777777774101', 'C', 'Karena hukum kekekalan energi hanya berlaku di luar angkasa', false, 'Berlaku universal.'),
  ('77777777-7777-4777-8777-777777774101', 'D', 'Karena efisiensi selalu di atas 100%', false, 'Mustahil secara fisis.'),

  ('77777777-7777-4777-8777-777777774102', 'A', 'Berubah menjadi energi panas dan bunyi pada motor serta gesekan', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777774102', 'B', 'Musnah tanpa bekas di udara', false, 'Energi tidak dapat dimusnahkan.'),
  ('77777777-7777-4777-8777-777777774102', 'C', 'Kembali ke kabel PLN sebagai daya tambahan', false, 'Energi rugi terdisipasi ke lingkungan.'),
  ('77777777-7777-4777-8777-777777774102', 'D', 'Berubah menjadi massa air baru', false, 'Tidak terjadi konversi massa.'),

  ('77777777-7777-4777-8777-777777774301', 'A', 'Ditolak karena melanggar hukum kekekalan energi', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777774301', 'B', 'Diterima karena teknologi modern selalu efisien', false, 'Teknologi tetap tunduk pada hukum fisika.'),
  ('77777777-7777-4777-8777-777777774301', 'C', 'Diterima jika dipasang dua buah', false, 'Efisiensi tidak melampaui 100%.'),
  ('77777777-7777-4777-8777-777777774301', 'D', 'Tidak perlu diuji dengan data', false, 'Klaim ilmiah harus diuji bukti.'),

  ('77777777-7777-4777-8777-777777774302', 'A', 'Efisiensi membutuhkan perbandingan energi berguna terhadap energi masuk total', true, 'Tepat.'),
  ('77777777-7777-4777-8777-777777774302', 'B', 'Daya keluar sudah cukup menentukan hemat tidaknya lampu', false, 'Tanpa daya masuk, efisiensi tidak dapat dihitung.'),
  ('77777777-7777-4777-8777-777777774302', 'C', 'Lampu tidak menggunakan energi listrik', false, 'Lampu mengubah energi listrik menjadi cahaya dan panas.'),
  ('77777777-7777-4777-8777-777777774302', 'D', 'Efisiensi dihitung dari warna cahaya saja', false, 'Tidak benar.')
on conflict (question_id, label) do nothing;

-- 8. Progressive Hints (Level 1 to 3 per mission & practice question) [DRAFT]
insert into public.question_hints (question_id, level, hint_text)
values
  ('66666666-6666-4666-8666-666666661101', 1, 'Perhatikan urutan angka usaha pada sudut 0°, 30°, 45°, dan 60° di tabel.'),
  ('66666666-6666-4666-8666-666666661101', 2, 'Sudut 15° berada tepat di tengah antara 0° (400 J) dan 30° (346 J).'),
  ('66666666-6666-4666-8666-666666661101', 3, 'Gunakan W = 40 × 10 × cos(15°), dengan cos(15°) ≈ 0,966.'),

  ('66666666-6666-4666-8666-666666661102', 1, 'Gaya mana yang sejajar dengan arah perpindahan koper di lantai?'),
  ('66666666-6666-4666-8666-666666661102', 2, 'Uraikan vektor gaya tarik miring menjadi komponen mendatar dan komponen vertikal.'),
  ('66666666-6666-4666-8666-666666661102', 3, 'Komponen gaya searah gerak adalah F cos θ. Saat θ membesar menuju 90°, nilai cos θ mengecil.'),

  ('66666666-6666-4666-8666-666666661103', 1, 'Ingat prinsip percobaan adil: hanya satu variabel bebas yang boleh diubah.'),
  ('66666666-6666-4666-8666-666666661103', 2, 'Pada rumus W = F s cos θ, variabel apa selain θ yang memengaruhi nilai W?'),
  ('66666666-6666-4666-8666-666666661103', 3, 'Jaga agar besar gaya F, jarak perpindahan s, dan jenis permukaan lantai tetap sama.'),

  ('66666666-6666-4666-8666-666666662101', 1, 'Bandingkan baris v = 10 m/s dengan baris v = 20 m/s pada tabel.'),
  ('66666666-6666-4666-8666-666666662101', 2, 'Hitung perbandingan jarak henti: 40 m dibagi 10 m.'),
  ('66666666-6666-4666-8666-666666662101', 3, 'Karena d sebanding dengan v², kelajuan 2× menghasilkan jarak henti 2² = ... kali.'),

  ('66666666-6666-4666-8666-666666662102', 1, 'Hubungkan usaha pengereman dengan perubahan energi kinetik mobil sampai berhenti.'),
  ('66666666-6666-4666-8666-666666662102', 2, 'Rumus energi kinetik adalah Ek = ½mv². Bagaimana pengaruh v² terhadap usaha yang harus diserap rem?'),
  ('66666666-6666-4666-8666-666666662102', 3, 'Dengan W_total = ΔEk, F_rem · d = ½mv², sehingga d berbanding lurus dengan kuadrat kelajuan (v²).'),

  ('66666666-6666-4666-8666-666666662103', 1, 'Jika kecepatan naik 20%, faktor pengali kecepatannya adalah 1,20.'),
  ('66666666-6666-4666-8666-666666662103', 2, 'Ingat bahwa jarak henti sebanding dengan kuadrat kecepatan, bukan kecepatannya secara langsung.'),
  ('66666666-6666-4666-8666-666666662103', 3, 'Hitung (1,20)² = 1,44; artinya jarak henti naik 44%, jauh lebih besar dari 20%.'),

  ('66666666-6666-4666-8666-666666663101', 1, 'Hitung energi mekanik awal kereta di puncak 20 m, lalu kurangi 25% karena gesekan.'),
  ('66666666-6666-4666-8666-666666663101', 2, 'Bandingkan energi mekanik tersisa (75.000 J) dengan Ep yang dibutuhkan di puncak 18 m.'),
  ('66666666-6666-4666-8666-666666663101', 3, 'Ep di ketinggian 18 m adalah 500 × 10 × 18 = 90.000 J. Bandingkan 75.000 J dengan 90.000 J.'),

  ('66666666-6666-4666-8666-666666663102', 1, 'Amati grafik batang Energy Skate Park saat slider Friction digeser ke kanan.'),
  ('66666666-6666-4666-8666-666666663102', 2, 'Perhatikan batang Thermal yang terus naik dan bandingkan dengan jumlah Kinetic + Potential.'),
  ('66666666-6666-4666-8666-666666663102', 3, 'Usaha gesek negatif (W_nk < 0) mengubah Em menjadi E_thermal sehingga Em turun namun E_total tetap.'),

  ('66666666-6666-4666-8666-666666663103', 1, 'Tentukan mana variabel bebas yang sengaja diubah untuk melihat pengaruh gesekan.'),
  ('66666666-6666-4666-8666-666666663103', 2, 'Selain Friction yang diubah, variabel apa yang harus dijaga konstan agar perbandingan sah?'),
  ('66666666-6666-4666-8666-666666663103', 3, 'Ubah tingkat gesekan, ukur ketinggian maksimum di seberang, dan kontrol tinggi awal serta massa.'),

  ('66666666-6666-4666-8666-666666664101', 1, 'Ingat rumus efisiensi: energi berguna dibagi energi masuk dikali 100%.'),
  ('66666666-6666-4666-8666-666666664101', 2, 'Pada Pembangkit B, energi listrik keluar 140 MJ dan energi masuk 400 MJ.'),
  ('66666666-6666-4666-8666-666666664101', 3, 'Hitung (140 / 400) × 100%.'),

  ('66666666-6666-4666-8666-666666664102', 1, 'Periksa apakah seluruh energi yang masuk ke sistem pembangkit sudah dihitung di penyebut efisiensi.'),
  ('66666666-6666-4666-8666-666666664102', 2, 'Generator berbahan bakar mengalami rugi panas besar saat pembakaran sebelum menggerakkan poros.'),
  ('66666666-6666-4666-8666-666666664102', 3, 'Klaim 90% menyesatkan karena hanya menghitung poros dan mengabaikan energi bahan bakar serta rugi panas.'),

  -- Practice Hints
  ('66666666-6666-4666-8666-666666661201', 1, 'Gunakan persamaan usaha gaya bersudut W = F s cos θ.'),
  ('66666666-6666-4666-8666-666666661201', 2, 'Substitusikan F = 50 N, s = 6 m, dan cos 60° = 0,5.'),
  ('66666666-6666-4666-8666-666666661201', 3, 'Kalikan 50 × 6 × 0,5.'),

  ('66666666-6666-4666-8666-666666662201', 1, 'Usaha pada grafik F-s adalah luas di bawah kurva.'),
  ('66666666-6666-4666-8666-666666662201', 2, 'Gaya konstan 20 N dari 0 sampai 5 m membentuk persegi panjang.'),
  ('66666666-6666-4666-8666-666666662201', 3, 'Hitung luas: 20 × 5.'),

  ('66666666-6666-4666-8666-666666663201', 1, 'Pada jatuh bebas tanpa gesekan, energi mekanik kekal.'),
  ('66666666-6666-4666-8666-666666663201', 2, 'Seluruh energi potensial awal berubah menjadi energi kinetik di tanah.'),
  ('66666666-6666-4666-8666-666666663201', 3, 'Hitung Ep = m g h = 2 × 10 × 5.'),

  ('66666666-6666-4666-8666-666666664201', 1, 'Gunakan η = (energi berguna / energi masuk) × 100%.'),
  ('66666666-6666-4666-8666-666666664201', 2, 'Energi berguna = 160 J, energi masuk = 200 J.'),
  ('66666666-6666-4666-8666-666666664201', 3, 'Hitung (160 / 200) × 100.')
on conflict (question_id, level) do nothing;
