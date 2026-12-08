-- =============================================================================
-- Hilal & Heim – development seed data
-- Runs after migrations on `supabase db reset`. Prices are gross cents incl. VAT.
-- All legal texts are PLACEHOLDERS and must be replaced before going live.
-- =============================================================================

-- Settings ---------------------------------------------------------------------
update public.settings set
  shop_name = 'Hilal & Heim',
  tagline = '{"de": "Modernes Zuhause für Ramadan, Eid und jeden Tag", "ar": "بيتٌ عصري لرمضان والعيد وكل يوم"}',
  hero_title = '{"de": "Ramadan & Eid, schön zu Hause", "ar": "رمضان والعيد، بجمالٍ في البيت"}',
  hero_subtitle = '{"de": "Deutsch-arabische Wohnaccessoires, Wandkunst und Geschenke – ruhig, hochwertig und mit Liebe gestaltet.", "ar": "إكسسوارات منزلية وفن جداري وهدايا بالألمانية والعربية – بتصميمٍ هادئ وراقٍ ومُحب."}',
  brand_story_title = '{"de": "Zwischen zwei Sprachen zu Hause", "ar": "في البيت بين لغتين"}',
  brand_story_body = '{"de": "Hilal & Heim verbindet arabische Kalligrafie mit klarem, modernem Design. Unsere Stücke begleiten Familien durch Ramadan und Eid – und bleiben das ganze Jahr über ein Teil des Zuhauses.", "ar": "تجمع «هلال وبيت» بين الخط العربي والتصميم العصري البسيط. ترافق قطعنا العائلات في رمضان والعيد، وتبقى جزءًا من البيت طوال العام."}',
  footer_text = '{"de": "Mit Sorgfalt gestaltet in Deutschland.", "ar": "صُمِّم بعناية في ألمانيا."}',
  contact_email = 'hallo@hilalheim.de',
  impressum = '{"de": "# Impressum\n\n**TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen**\n\nAngaben gemäß § 5 DDG: Name, Anschrift, Kontakt, USt-IdNr. (falls vorhanden).", "ar": "# بيانات الناشر\n\n**TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen**"}',
  privacy_policy = '{"de": "# Datenschutzerklärung\n\n**TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen**", "ar": "# سياسة الخصوصية\n\n**TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen**"}',
  terms = '{"de": "# Allgemeine Geschäftsbedingungen\n\n**TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen**", "ar": "# الشروط والأحكام العامة\n\n**TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen**"}',
  withdrawal_policy = '{"de": "# Widerrufsbelehrung\n\n**TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen**\n\nHinweis: Personalisierte Artikel sind gemäß § 312g Abs. 2 Nr. 1 BGB vom Widerrufsrecht ausgeschlossen.", "ar": "# سياسة الانسحاب\n\n**TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen**"}',
  shipping_info = '{"de": "# Versand und Zahlung\n\n**TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen**\n\nVersand mit DHL innerhalb Deutschlands: 4,90 €, ab 49 € Bestellwert versandkostenfrei.", "ar": "# الشحن والدفع\n\n**TODO – durch Rechtstexte von Händlerbund/IT-Recht Kanzlei ersetzen**"}',
  vat_mode = 'regular',
  vat_rate = 19,
  announcement_bar = '{"text": {"de": "Kostenloser Versand ab 49 € innerhalb Deutschlands", "ar": "شحن مجاني داخل ألمانيا للطلبات من ٤٩ يورو"}, "is_active": true}',
  instagram_url = 'https://www.instagram.com/hilalheim',
  maintenance_mode = false,
  low_stock_threshold = 10
where id = 1;

-- Shipping ---------------------------------------------------------------------
insert into public.shipping_rates (id, name, price_cents, free_from_cents, countries, min_days, max_days, is_active, sort_order)
values (
  '00000000-0000-4000-8000-000000000001',
  '{"de": "DHL Standard", "ar": "DHL عادي"}',
  490, 4900, '{DE}', 2, 4, true, 0
);

-- Categories -------------------------------------------------------------------
insert into public.categories (id, slug, name, description, sort_order) values
  ('10000000-0000-4000-8000-000000000001', 'ramadan-eid',
    '{"de": "Ramadan & Eid", "ar": "رمضان والعيد"}',
    '{"de": "Kalender, Umschläge und Deko für die schönste Zeit des Jahres.", "ar": "تقاويم وأظرف وزينة لأجمل أوقات السنة."}', 10),
  ('10000000-0000-4000-8000-000000000002', 'wandkunst',
    '{"de": "Wandkunst", "ar": "فن الجدران"}',
    '{"de": "Arabische Kalligrafie, modern interpretiert.", "ar": "خط عربي بلمسة عصرية."}', 20),
  ('10000000-0000-4000-8000-000000000003', 'personalisiert',
    '{"de": "Personalisiert", "ar": "مخصّص"}',
    '{"de": "Einzelstücke mit eurem Namen – auf Deutsch und Arabisch.", "ar": "قطع فريدة باسمكم – بالألمانية والعربية."}', 30);

-- GPSR placeholder used for all seed products (must be completed before going live)
-- Manufacturer: name, postal address, email.

-- 1) Dein Name in zwei Schriften ------------------------------------------------
insert into public.products (
  id, slug, title, subtitle, description, category_id, status, is_featured, season_tag,
  delivery_time_text, is_personalized, personalization_config,
  gpsr_manufacturer, gpsr_responsible_person, gpsr_safety_info, seo_title, seo_description
) values (
  '20000000-0000-4000-8000-000000000001',
  'dein-name-in-zwei-schriften',
  '{"de": "Dein Name in zwei Schriften", "ar": "اسمك بخطّين"}',
  '{"de": "Personalisiertes Namensposter auf Deutsch und Arabisch", "ar": "ملصق اسم مخصّص بالألمانية والعربية"}',
  '{"de": "Dein Name – einmal in lateinischer Schrift, einmal in arabischer Kalligrafie. Ruhig gesetzt auf sandfarbenem Grund, gedruckt auf mattem Premium-Papier.\n\n- Format 30 × 40 cm\n- Optional mit Holzrahmen\n- Wird für dich auf Bestellung gefertigt", "ar": "اسمك – مرةً بالحروف اللاتينية ومرةً بالخط العربي. بتنسيقٍ هادئ على خلفية رملية، مطبوع على ورق فاخر غير لامع.\n\n- مقاس ٣٠ × ٤٠ سم\n- مع إطار خشبي اختياريًا\n- يُصنع خصيصًا لك عند الطلب"}',
  '10000000-0000-4000-8000-000000000003', 'active', true, 'evergreen',
  '{"de": "5–8 Werktage (Fertigung auf Bestellung)", "ar": "٥–٨ أيام عمل (يُصنع عند الطلب)"}',
  true,
  '[
    {"key": "name_latin", "label": {"de": "Name in lateinischer Schrift", "ar": "الاسم بالحروف اللاتينية"}, "maxLength": 20, "required": true, "script": "latin"},
    {"key": "name_arabic", "label": {"de": "Name in arabischer Schrift", "ar": "الاسم بالحروف العربية"}, "maxLength": 20, "required": true, "script": "arabic"}
  ]',
  'TODO – Hersteller (Name, Postanschrift, E-Mail) ergänzen', null,
  '{"de": "TODO – Sicherheitshinweise ergänzen. Papierprodukt, nicht für Kinder unter 3 Jahren geeignet (Rahmen mit Glas/Acryl).", "ar": "TODO"}',
  '{"de": "Personalisiertes Namensposter Deutsch & Arabisch | Hilal & Heim", "ar": "ملصق اسم مخصّص بالألمانية والعربية | هلال وبيت"}',
  '{"de": "Dein Name in lateinischer Schrift und arabischer Kalligrafie – als Poster oder gerahmt, 30×40 cm.", "ar": "اسمك بالحروف اللاتينية والخط العربي – ملصق أو مع إطار، ٣٠×٤٠ سم."}'
);

insert into public.product_variants (product_id, sku, name, price_cents, stock, weight_grams, fulfillment_provider, provider_product_uid, sort_order) values
  ('20000000-0000-4000-8000-000000000001', 'HH-NAME-P3040', '{"de": "Poster 30×40 cm", "ar": "ملصق ٣٠×٤٠ سم"}', 2990, null, 150, 'gelato', null, 0),
  ('20000000-0000-4000-8000-000000000001', 'HH-NAME-F3040', '{"de": "30×40 cm, gerahmt", "ar": "٣٠×٤٠ سم، مع إطار"}', 6490, null, 1500, 'gelato', null, 1);

-- 2) Ramadan-Kalender zum Befüllen ------------------------------------------------
insert into public.products (
  id, slug, title, subtitle, description, category_id, status, is_featured, season_tag,
  delivery_time_text, is_personalized, personalization_config,
  gpsr_manufacturer, gpsr_responsible_person, gpsr_safety_info, seo_title, seo_description
) values (
  '20000000-0000-4000-8000-000000000002',
  'ramadan-kalender-zum-befuellen',
  '{"de": "Ramadan-Kalender zum Befüllen", "ar": "تقويم رمضان للتعبئة"}',
  '{"de": "Wiederverwendbares Set mit Namensbanner", "ar": "طقم قابل لإعادة الاستخدام مع لافتة بالاسم"}',
  '{"de": "30 kleine Taschen zum Befüllen, ein Banner mit dem Namen deines Kindes und eine ruhige Gestaltung, die jedes Jahr wieder Freude macht.\n\n- 30 Stofftaschen mit Zahlen\n- Personalisiertes Namensbanner\n- Wiederverwendbar", "ar": "٣٠ جيبًا صغيرًا للتعبئة، ولافتة باسم طفلك، وتصميم هادئ يُفرح كل عام من جديد.\n\n- ٣٠ جيبًا قماشيًا مرقّمًا\n- لافتة مخصّصة بالاسم\n- قابل لإعادة الاستخدام"}',
  '10000000-0000-4000-8000-000000000001', 'active', true, 'ramadan',
  '{"de": "2–5 Werktage", "ar": "٢–٥ أيام عمل"}',
  true,
  '[
    {"key": "child_name", "label": {"de": "Name des Kindes", "ar": "اسم الطفل"}, "maxLength": 16, "required": true, "script": "both"}
  ]',
  'TODO – Hersteller (Name, Postanschrift, E-Mail) ergänzen', null,
  '{"de": "TODO – Sicherheitshinweise ergänzen. Enthält Kleinteile – nicht für Kinder unter 3 Jahren geeignet.", "ar": "TODO"}',
  '{"de": "Ramadan-Kalender zum Befüllen mit Namen | Hilal & Heim", "ar": "تقويم رمضان للتعبئة مع الاسم | هلال وبيت"}',
  '{"de": "Wiederverwendbarer Ramadan-Countdown mit 30 Taschen und personalisiertem Namensbanner.", "ar": "عدّ تنازلي لرمضان قابل لإعادة الاستخدام مع ٣٠ جيبًا ولافتة بالاسم."}'
);

insert into public.product_variants (product_id, sku, name, price_cents, stock, weight_grams, fulfillment_provider, sort_order) values
  ('20000000-0000-4000-8000-000000000002', 'HH-RAMKAL-SET', '{"de": "Set mit Namensbanner", "ar": "طقم مع لافتة بالاسم"}', 3490, 100, 600, 'self', 0);

-- 3) Eidi-Umschläge Set -------------------------------------------------------------
insert into public.products (
  id, slug, title, subtitle, description, category_id, status, is_featured, season_tag,
  delivery_time_text, is_personalized, personalization_config,
  gpsr_manufacturer, gpsr_responsible_person, gpsr_safety_info, seo_title, seo_description
) values (
  '20000000-0000-4000-8000-000000000003',
  'eidi-umschlaege-set',
  '{"de": "Eidi-Umschläge Set", "ar": "طقم أظرف العيدية"}',
  '{"de": "6 Umschläge + 6 Karten", "ar": "٦ أظرف + ٦ بطاقات"}',
  '{"de": "Für die Eidi der Kleinen und Großen: sechs Umschläge mit goldener Prägung und sechs passende Karten für persönliche Worte.", "ar": "لعيدية الصغار والكبار: ستة أظرف بطباعة ذهبية وست بطاقات مطابقة لكلماتك الشخصية."}',
  '10000000-0000-4000-8000-000000000001', 'active', false, 'eid',
  '{"de": "2–5 Werktage", "ar": "٢–٥ أيام عمل"}',
  false, '[]',
  'TODO – Hersteller (Name, Postanschrift, E-Mail) ergänzen', null,
  '{"de": "TODO – Sicherheitshinweise ergänzen.", "ar": "TODO"}',
  '{"de": "Eidi-Umschläge Set mit Karten | Hilal & Heim", "ar": "طقم أظرف العيدية مع بطاقات | هلال وبيت"}',
  '{"de": "6 edle Eidi-Umschläge und 6 Karten für Eid al-Fitr und Eid al-Adha.", "ar": "٦ أظرف عيدية أنيقة و٦ بطاقات لعيد الفطر وعيد الأضحى."}'
);

insert into public.product_variants (product_id, sku, name, price_cents, stock, weight_grams, fulfillment_provider, sort_order) values
  ('20000000-0000-4000-8000-000000000003', 'HH-EIDI-6', '{"de": "6 Umschläge + 6 Karten", "ar": "٦ أظرف + ٦ بطاقات"}', 1290, 300, 120, 'self', 0);

-- 4) Sukoon Wandkunst ---------------------------------------------------------------
insert into public.products (
  id, slug, title, subtitle, description, category_id, status, is_featured, season_tag,
  delivery_time_text, is_personalized, personalization_config,
  gpsr_manufacturer, gpsr_responsible_person, gpsr_safety_info, seo_title, seo_description
) values (
  '20000000-0000-4000-8000-000000000004',
  'sukoon-wandkunst',
  '{"de": "Sukoon Wandkunst", "ar": "لوحة سُكون الجدارية"}',
  '{"de": "Kalligrafie-Print – „Sukoon“ bedeutet Ruhe", "ar": "طباعة بالخط العربي – «سُكون» تعني الطمأنينة"}',
  '{"de": "Das arabische Wort سُكون (Sukoon) bedeutet Ruhe und Gelassenheit. Gesetzt in klassischer Kalligrafie auf warmem Sandton – für einen Ort zum Durchatmen.", "ar": "كلمة «سُكون» تعني الهدوء والطمأنينة. بخطٍ عربي كلاسيكي على لونٍ رملي دافئ – لركنٍ تتنفس فيه."}',
  '10000000-0000-4000-8000-000000000002', 'active', true, 'evergreen',
  '{"de": "4–7 Werktage (Fertigung auf Bestellung)", "ar": "٤–٧ أيام عمل (يُصنع عند الطلب)"}',
  false, '[]',
  'TODO – Hersteller (Name, Postanschrift, E-Mail) ergänzen', null,
  '{"de": "TODO – Sicherheitshinweise ergänzen.", "ar": "TODO"}',
  '{"de": "Sukoon – arabische Kalligrafie Wandkunst | Hilal & Heim", "ar": "سُكون – لوحة خط عربي | هلال وبيت"}',
  '{"de": "Arabische Kalligrafie „Sukoon“ (Ruhe) als Poster oder gerahmt.", "ar": "الخط العربي «سُكون» كملصق أو مع إطار."}'
);

insert into public.product_variants (product_id, sku, name, price_cents, stock, weight_grams, fulfillment_provider, provider_product_uid, sort_order) values
  ('20000000-0000-4000-8000-000000000004', 'HH-SUKOON-P3040', '{"de": "Poster 30×40 cm", "ar": "ملصق ٣٠×٤٠ سم"}', 3490, null, 150, 'gelato', null, 0),
  ('20000000-0000-4000-8000-000000000004', 'HH-SUKOON-F3040', '{"de": "30×40 cm, gerahmt", "ar": "٣٠×٤٠ سم، مع إطار"}', 6990, null, 1500, 'gelato', null, 1);

-- 5) Familienkalender Feb 2027–Jan 2028 -------------------------------------------
insert into public.products (
  id, slug, title, subtitle, description, category_id, status, is_featured, season_tag,
  visible_until, delivery_time_text, is_personalized, personalization_config,
  gpsr_manufacturer, gpsr_responsible_person, gpsr_safety_info, seo_title, seo_description
) values (
  '20000000-0000-4000-8000-000000000005',
  'familienkalender-2027-2028',
  '{"de": "Familienkalender Feb 2027–Jan 2028", "ar": "تقويم العائلة فبراير ٢٠٢٧ – يناير ٢٠٢٨"}',
  '{"de": "Gregorianisch & Hidschri, mit Platz für die ganze Familie", "ar": "ميلادي وهجري، مع مساحة لكل أفراد العائلة"}',
  '{"de": "Zwölf Monate von Februar 2027 bis Januar 2028 mit gregorianischen und Hidschri-Daten, Ramadan und Eid markiert, und Spalten für bis zu fünf Familienmitglieder.", "ar": "اثنا عشر شهرًا من فبراير ٢٠٢٧ حتى يناير ٢٠٢٨ بالتاريخين الميلادي والهجري، مع تمييز رمضان والعيد، وأعمدة لما يصل إلى خمسة أفراد من العائلة."}',
  '10000000-0000-4000-8000-000000000001', 'active', false, 'ramadan',
  '2028-01-31',
  '{"de": "4–7 Werktage (Fertigung auf Bestellung)", "ar": "٤–٧ أيام عمل (يُصنع عند الطلب)"}',
  false, '[]',
  'TODO – Hersteller (Name, Postanschrift, E-Mail) ergänzen', null,
  '{"de": "TODO – Sicherheitshinweise ergänzen.", "ar": "TODO"}',
  '{"de": "Familienkalender 2027/2028 mit Hidschri-Daten | Hilal & Heim", "ar": "تقويم العائلة ٢٠٢٧/٢٠٢٨ بالتاريخ الهجري | هلال وبيت"}',
  '{"de": "Familienplaner Februar 2027 bis Januar 2028 mit Ramadan, Eid und Hidschri-Daten.", "ar": "مخطط عائلي من فبراير ٢٠٢٧ إلى يناير ٢٠٢٨ مع رمضان والعيد والتاريخ الهجري."}'
);

insert into public.product_variants (product_id, sku, name, price_cents, stock, weight_grams, fulfillment_provider, provider_product_uid, sort_order) values
  ('20000000-0000-4000-8000-000000000005', 'HH-FAMKAL-2728', '{"de": "Wandkalender", "ar": "تقويم حائط"}', 2790, null, 400, 'gelato', null, 0);
