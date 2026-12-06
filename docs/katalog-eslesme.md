# Üretici kataloğu eşleştirme raporu (261022 PDF)

- PDF kayıt: 182 · Eşleşen mevcut ürün: 54 · Yeni eklenen: 128 (pasif, fiyat girilmedi) · PDF içi tekrar: 0
- Görsel: 467 adet WebP (paspas + araç), `scripts/katalog/` içinde; Storage yüklemesi için README’ye bakın.
- Eşleştirme ölçütü: aynı marka/model, aynı kasa (Clio 4/5, Golf 7/8, B7/B8, W205/W213, F10/F30, Eski/Yeni Kasa) ve aynı model yılı; yalnızca 8D kategorisindeki ürünler. EVA 7 mm, TPE, El Dikişli, Elmas, 5D ürünler farklı tip sayıldı ve birleştirilmedi.
- Yeni ürünler `KAT-xxx` SKU’su ile PDF sıra numarasını taşır. Mevcut ürünlerin ID, slug (SEO) ve fiyatları korundu; adları “Marka Model Yıl – Tip” biçimine getirildi.

## Kontrol edilmesi gereken eşleşmeler
- #13 RENAULT DUSTER 2018 → Dacia Duster (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas: marka farkı: mevcut Dacia, PDF Renault
- #18 RENAULT CLIO 4 2018 → Renault Clio 4 (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas: aynı araç/yıl için birden fazla mevcut 8D ürün: renault-clio-2018-8d-tam-havuzlu-pirinc-desen-oto-paspas, renault-clio-4-2018-8d-tam-havuzlu-pirinc-desen-oto-paspas
- #78 VOLKSWAG EN POLO 2012-2018 → Volkswagen Polo (2012-2018) 8D Tam Havuzlu Diamond Siyah EVA Paspas: aynı araç/yıl için birden fazla mevcut 8D ürün: volkswagen-polo-2012-2018-8d-tam-havuzlu-pirinc-desen-oto-paspas, volkswagen-polo-2012-2018-8d-tam-havuzlu-diamond-siyah-eva-paspas
- #156 DACIA SANDERO NEW 2022- → Dacia Sandero (2022) 8D Tam Havuzlu Pirinç Desen Oto Paspas: yıl biçimi farklı (mevcut: 2022-2022, PDF: 2022-)
- #159 DACIA DOKKER 2015 → Renault Dokker (2015) 8D Tam Havuzlu Pirinç Desen Oto Paspas: marka farkı: mevcut Renault, PDF Dacia
- #150 HONDA CIVIC FC 5 2018 → Honda Civic (2018): mevcut adda kasa kodu yok
- Genel: eşleşen mevcut ürünlerin çoğu “8D Tam Havuzlu Pirinç Desen” adını taşıyor; PDF ürünleri “8D Diamond EVA” olarak eklendi. İkisi aynı ürünse eski adlar admin panelinden güncellenebilir.

## Yakın mevcut ürün olduğu hâlde birleştirilmeyenler (farklı yıl/kasa)
- #1 FORD FOCUS 2025: mevcut: Ford Focus (2022-) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Ford Focus (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #5 FORD TOURNEO 2025: mevcut: Ford Tourneo (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #12 RENAULT DUSTER 2026: mevcut: Dacia Duster (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Renault Duster (2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #16 RENAULT CLIO 2026-: mevcut: Renault Clio (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #17 RENAULT CLIO 5 2022: mevcut: Renault Clio 5 (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Renault Clio (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #19 RENAULT MEGANE 2022: mevcut: Renault Megane 4 (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #39 OPEL MOKKA 2026: mevcut: Opel Mokka (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #40 OPEL MOKKA 2022: mevcut: Opel Mokka (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #46 NISSAN QASHGAI 2016: mevcut: Nissan Qashqai (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #48 NISSAN QASHQAI 2025: mevcut: Nissan Qashqai (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #63 VOLKSWAG EN GOLF 8 2022: mevcut: Volkswagen Golf 8 (2020-) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #67 VOLKSWAG EN TIGUAN 2012: mevcut: Volkswagen Tiguan (2020) 8D Tam Havuzlu Diamond Desen Oto Paspas
- #68 VOLKSWAG EN TIGUAN 2025: mevcut: Volkswagen Tiguan (2020) 8D Tam Havuzlu Diamond Desen Oto Paspas
- #70 VOLKSWAG EN TRANSPORTER 2024: mevcut: Volkswagen Transporter (2016) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #74 VOLKSWAG EN CADDY OLD 2016: mevcut: Volkswagen Caddy (2014) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Volkswagen Caddy (2024) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Volkswagen Caddy (2018-) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Volkswagen Caddy (2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #75 VOLKSWAG EN CADDY NEW 2025: mevcut: Volkswagen Caddy (2014) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Volkswagen Caddy (2024) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Volkswagen Caddy (2018-) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Volkswagen Caddy (2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #76 VOLKSWAG EN POLO 2025: mevcut: Volkswagen Polo (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Volkswagen Polo (2012-2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Volkswagen Polo (2012-2018) 8D Tam Havuzlu Diamond Siyah EVA Paspas | Volkswagen Polo (2021-) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #81 VOLKSWAG EN AMAROK 2025: mevcut: Volkswagen Amarok (2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #83 VOLKSWAG EN JETTA: mevcut: Volkswagen Jetta (2024) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Volkswagen Jetta (2014) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #87 SKODA SUPERB HYBRID 2026: mevcut: Skoda Superb (2015) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #92 FIAT FIORINO 2021: mevcut: Fiat Fiorino (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #93 FIAT DOBLO 2023: mevcut: Fiat Doblo (2017-2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Fiat Doblo (2017) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #95 FIAT EGEA CROSS 2025: mevcut: Fiat Egea Cross (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #96 FIAT EGEA 2025: mevcut: Fiat Egea (2020-2025) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #97 FIAT EGEA 2020: mevcut: Fiat Egea (2020-2025) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #102 TOGG T10X 2023-2026: mevcut: Togg T10X (2024) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #104 AUDI A3 2012-2020: mevcut: Audi A3 (2015) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #108 TOYOTA COROLLA 2017: mevcut: Toyota Corolla (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Toyota Corolla (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Toyota Corolla (2021-2025) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #113 PEUGEOT RIFTER 2022: mevcut: Peugeot Rifter (2018-2022) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #114 PEUGEOT RIFTER（DRIVER ANDPASSENGER） 2018: mevcut: Peugeot Rifter (2018-2022) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #115 PEUGEOT EXPERT 2025: mevcut: Peugeot Expert (2022) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #126 PEUGEOT 5008 2025: mevcut: Peugeot 5008 (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas | Peugeot 5008 (2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #144 CITROËN C5 AIRCOSS MHEV 2025: mevcut: Citroën C5 Aircross (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #146 CITROËN C ELYSEE 2020: mevcut: Citroën C-Elysée (2024) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #151 HONDA CIVIC 2016: mevcut: Honda Civic (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #152 HONDA CIVIC 2025: mevcut: Honda Civic (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #155 DACIA SANDERO 2025: mevcut: Dacia Sandero (2022) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #157 DACIA LOGAN 2020: mevcut: Dacia Logan (2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #158 DACIA LOGAN 2025: mevcut: Dacia Logan (2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #164 HYUNDAI I20 2025: mevcut: Hyundai i20 (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas
- #176 BYD SONG PLUS 2022: mevcut: BYD Song Plus (2021) 8D Tam Havuzlu Pirinç Desen Oto Paspas

## PDF’deki hatalı araç fotoğrafları (eklenmedi)
- #45 Nissan X-Trail: PDF'de bu satırdaki 2 araç fotoğrafı #1 aracına ait; eklenmedi
- #51 Kia EV3: PDF'de bu satırdaki 1 araç fotoğrafı #11 aracına ait; eklenmedi
- #55 Chery Tiggo 7: PDF'de bu satırdaki 1 araç fotoğrafı #12 aracına ait; eklenmedi

## Paspas fotoğrafı olmayanlar (kartta varsayılan görsel)
#8 Ford Transit 2025 · #24 Renault Kangoo (Eski Kasa) 2012 · #27 Renault Express 2022 Sonrası · #28 Renault 5 · #29 Renault Jogger 2026 · #30 Renault Captur 2025 · #31 Renault Scenic 2026 · #39 Opel Mokka 2026 · #40 Opel Mokka 2022 · #42 Opel Grandland EV · #50 Nissan Juke 2025 · #54 Kia XCeed CN8 2022 · #91 Skoda Elroq 2026 · #99 Fiat 500X 2020 · #124 Peugeot 2008 EV · #140 Citroën C3 Aircross 2015 Sonrası · #148 Citroën Berlingo 2015 · #149 Citroën Berlingo 2023 Sonrası · #154 Honda HR-V e:HEV 2025 · #156 Dacia Sandero 2022 Sonrası · #158 Dacia Logan 2025 · #160 Dacia Lodgy 2020 · #161 Dacia Sandero Stepway 2023 · #162 Hyundai i10 2018 · #163 Hyundai Grand i10 2022 · #172 Hyundai H100 2022 · #173 Hyundai Inster · #174 Hyundai IONIQ 5 · #175 Hyundai IONIQ 6 · #181 Exeed LX 2020 · #182 Exeed TXL 2020

## PDF’de model yılı belirtilmeyenler (yıl eklenmedi)
#28 Renault 5 · #42 Opel Grandland EV · #83 Volkswagen Jetta · #124 Peugeot 2008 EV · #173 Hyundai Inster · #174 Hyundai IONIQ 5 · #175 Hyundai IONIQ 6

## Mevcut veritabanında olası tekrarlar (silinmedi)
- Renault Clio 2018 – 8D Pirinç ↔ Renault Clio 4 2018 – 8D Pirinç (PDF #18 ikincisiyle eşleşti)
- Volkswagen Polo 2012-2018: “8D Diamond Siyah EVA” ve “8D Pirinç Desen” (PDF #78 Diamond olanla eşleşti)
- Kia Sportage 2018 ↔ Kia Sportage 2018-2020; Fiat Doblo 2017 ↔ Fiat Doblo 2017-2023

## PDF’de bulunmayan mevcut ürünler (64, dokunulmadı)
Peugeot Traveller (2022) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Audi A3 (2015) Elmas Desen Oto Paspas · Audi A3 (2015) 8D Tam Havuzlu Pirinç Desen Oto Paspas · SsangYong Torres (2020) 7 mm Darı Deseni Beyaz EVA Oto Paspas · BYD Song Plus (2021) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Volkswagen Amarok (2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Fiat Fiorino (2020) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Fiat Fiorino (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Mercedes-Benz E Serisi W205 8D Tam Havuzlu Pirinç Desen Oto Paspas · Renault Cupra SUV (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Ford Tourneo Connect (2021-) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Peugeot 3008 EV (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Peugeot Rifter (2022) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Peugeot Rifter (2018-2022) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Fiat Egea Cross (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Ford Custom (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Ford Tourneo (2020) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Ford Tourneo (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Volkswagen Jetta (2024) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Dacia Duster (2018) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Dacia Duster (2023) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Opel Astra (2017) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Renault Kangoo (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Renault Kangoo (2013) TPE Oto Paspas · Mercedes-Benz C Serisi W205 8D Tam Havuzlu Pirinç Desen Oto Paspas · Toyota Corolla EV (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Kia Sportage (2025) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Kia Sportage (2018-2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Volkswagen Caddy (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Volkswagen Caddy (2015) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Volkswagen Caddy (2014) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Volkswagen Caddy (2024) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Volkswagen Caddy (2018-) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Volkswagen Caddy (2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Renault Clio 5 (2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Renault Clio (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Chery Tiggo 8 (2020) TPE Oto Paspas · Dacia Logan (2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Volkswagen Passat B8 (2020) El Dikişli Oto Paspas · Togg T10F (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Volkswagen Polo (2012-2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Volkswagen Polo (2021-) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Fiat Doblo (2018) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Fiat Doblo (2017-2023) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Citroën C5 Aircross (2020) 5D Tam Havuzlu Pirinç Desen Oto Paspas · Ford Focus (2022-) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Volkswagen Golf 7 (2017) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Fiat Egea (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Fiat Egea (2020-2025) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Peugeot 2008 (2023) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Toyota Corolla Cross Hybrid (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Toyota Corolla (2020) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Toyota Corolla (2017) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Toyota Corolla (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Toyota Corolla (2021-2025) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Chery Jaecoo 7 (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Togg T10X (2024) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Volkswagen T-Roc (2021-) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Volkswagen Tiguan (2020) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Volkswagen Transporter (2024) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Renault Duster (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Peugeot 3008 (2016-2020) 8D Tam Havuzlu Pirinç Desen Oto Paspas · Peugeot 5008 (2025) 7 mm Darı Deseni Beyaz EVA Oto Paspas · Peugeot 5008 (2018) 8D Tam Havuzlu Pirinç Desen Oto Paspas
