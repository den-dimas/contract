USE contract;

INSERT INTO organizations (company_name, plan_tier, max_seats) VALUES ('Formosa Build Co.', 'growth', 10);
SET @org = LAST_INSERT_ID();

INSERT INTO users (org_id, email, name, password_hash, role) VALUES (@org, 'dimas@demo.contract', 'Dimas', '8d3ec15a83c0de1986545fc1bc0161ca:a62e1023d0a1a86f80fab543158a3b44129e7f5b3d92d36b158f72157d97295826c013a0a7e564295bd76c164fe0b7608952c2e7e7ce1a82979f34178e8bca11', 'admin');
SET @u_dimas = LAST_INSERT_ID();
INSERT INTO users (org_id, email, name, password_hash, role) VALUES (@org, 'hank@demo.contract', 'Hank', '205fc9b6c648a3c4613c51f0d5b830cb:ca7acbd4c67b2fc22433f818ef0694b7d24718819ae09e049d90fe694529ba202aa21974331a5214471ff436e397819bdce436673d797cf216c4660ab72c93a6', 'pm');
SET @u_hank = LAST_INSERT_ID();
INSERT INTO users (org_id, email, name, password_hash, role) VALUES (@org, 'mei@demo.contract', 'Mei', '86392709cc13658a1dc328d23a4a3649:7fda16b3dbdceca9faaaca66894e9b5bfb03b913ef980b491ce7d414e6879ec87c463f4f4675075919d59f678b32d686080955e7d7bbecc603667c5c75c83cc6', 'inspector');
SET @u_mei = LAST_INSERT_ID();

INSERT INTO suppliers (org_id, company_name, license_no, trade_name, phone, email, address, description, status, qualification, created_at) VALUES (@org, 'Taipei Ready-Mix Concrete Co.', 'TW-RMC-20418', 'Taipei Ready-Mix', '02-2755-3010', 'sales@taipeiconcrete.demo', 'No. 128, Sec. 4, Zhongxiao E. Rd., Da-an Dist., Taipei City', 'Ready-mix concrete C20 to C50 with own mixer fleet and 24h dispatch in Taipei.', 'active', 'preferred', DATE_SUB(NOW(), INTERVAL 2880 HOUR));
SET @s1 = LAST_INSERT_ID();
INSERT INTO suppliers (org_id, company_name, license_no, trade_name, phone, email, address, description, status, qualification, created_at) VALUES (@org, 'Formosa Steel & Rebar Ltd.', 'TW-STL-31772', 'Formosa Steel', '03-385-2288', 'sales@formosasteel.demo', 'No. 56, Gongye 3rd Rd., Dayuan Dist., Taoyuan City', 'Rebar, wire mesh and H-beam from certified mills with mill test papers.', 'active', 'preferred', DATE_SUB(NOW(), INTERVAL 2808 HOUR));
SET @s2 = LAST_INSERT_ID();
INSERT INTO suppliers (org_id, company_name, license_no, trade_name, phone, email, address, description, status, qualification, created_at) VALUES (@org, 'Banqiao Timber & Formwork', 'TW-TMB-10953', 'Banqiao Timber', '02-2960-7741', 'sales@banqiaotimber.demo', 'No. 33, Minsheng Rd., Banqiao Dist., New Taipei City', 'Formwork plywood and carpentry crews. Fast delivery inside New Taipei.', 'active', 'preferred', DATE_SUB(NOW(), INTERVAL 2736 HOUR));
SET @s3 = LAST_INSERT_ID();
INSERT INTO suppliers (org_id, company_name, license_no, trade_name, phone, email, address, description, status, qualification, created_at) VALUES (@org, 'Zhongli Aggregate Supply', 'TW-AGG-55021', 'Zhongli Aggregate', '03-452-9086', 'office@zhongliagg.demo', 'No. 210, Zhongzheng Rd., Zhongli Dist., Taoyuan City', 'Crushed stone, river sand and block. Also small excavators.', 'active', 'qualified', DATE_SUB(NOW(), INTERVAL 2664 HOUR));
SET @s4 = LAST_INSERT_ID();
INSERT INTO suppliers (org_id, company_name, license_no, trade_name, phone, email, address, description, status, qualification, created_at) VALUES (@org, 'Taichung Masonry Works', 'TW-MSN-40286', 'Taichung Masonry', '04-2358-1167', 'info@tcmasonry.demo', 'No. 77, Sec. 2, Wenxin Rd., Xitun Dist., Taichung City', 'Red clay brick and hollow block. Long distance, low price.', 'active', 'qualified', DATE_SUB(NOW(), INTERVAL 2592 HOUR));
SET @s5 = LAST_INSERT_ID();
INSERT INTO suppliers (org_id, company_name, license_no, trade_name, phone, email, address, description, status, qualification, created_at) VALUES (@org, 'Sanchong Heavy Equipment Rental', 'TW-EQP-77310', 'Sanchong Heavy', '02-2989-5532', 'rent@sanchongheavy.demo', 'No. 9, Chongxin Rd., Sanchong Dist., New Taipei City', 'Mobile cranes, pump trucks and excavators with licensed operators.', 'active', 'qualified', DATE_SUB(NOW(), INTERVAL 2520 HOUR));
SET @s6 = LAST_INSERT_ID();
INSERT INTO suppliers (org_id, company_name, license_no, trade_name, phone, email, address, description, status, qualification, created_at) VALUES (@org, 'Nangang Labour Crew Services', 'TW-LBR-62044', 'Nangang Crews', '02-2786-4419', 'crew@nangangcrew.demo', 'No. 18, Jingmao 2nd Rd., Nangang Dist., Taipei City', 'Rebar fixing and formwork carpentry crews. New on the platform.', 'active', 'unvetted', DATE_SUB(NOW(), INTERVAL 2448 HOUR));
SET @s7 = LAST_INSERT_ID();
INSERT INTO suppliers (org_id, company_name, license_no, trade_name, phone, email, address, description, status, qualification, created_at) VALUES (@org, 'Longtan Quick Materials', 'TW-TRD-88135', 'Longtan Quick', '03-489-3320', 'quick@longtanmat.demo', 'No. 402, Zhongfeng Rd., Longtan Dist., Taoyuan City', 'General trader with low prices on steel, plywood and aggregate.', 'active', 'unvetted', DATE_SUB(NOW(), INTERVAL 2376 HOUR));
SET @s8 = LAST_INSERT_ID();
INSERT INTO suppliers (org_id, company_name, license_no, trade_name, phone, email, address, description, status, qualification, created_at) VALUES (@org, 'Budget Mix Concrete', 'TW-RMC-90277', 'Budget Mix', '02-2288-6150', 'hello@budgetmix.demo', 'No. 5, Zhongshan Rd., Tucheng Dist., New Taipei City', 'Cheap concrete and aggregate. Blocked after repeated late and short deliveries.', 'active', 'blocked', DATE_SUB(NOW(), INTERVAL 2304 HOUR));
SET @s9 = LAST_INSERT_ID();
INSERT INTO suppliers (org_id, company_name, license_no, trade_name, phone, email, address, description, status, qualification, created_at) VALUES (@org, 'Old Harbor Trading', 'TW-TRD-19902', 'Old Harbor', '04-2656-0091', 'old@oldharbor.demo', 'No. 60, Zhongshan Rd., Qingshui Dist., Taichung City', 'Closed its construction trade line. Kept for records.', 'inactive', 'unvetted', DATE_SUB(NOW(), INTERVAL 2232 HOUR));
SET @s10 = LAST_INSERT_ID();

INSERT INTO users (org_id, supplier_id, email, name, password_hash, role) VALUES (@org, @s1, 'sales@taipeiconcrete.demo', 'Taipei Ready-Mix Sales', '47d5d9ebbaf1d06a555d19b55172d79e:243f6b5e0fef524509fadf2e22bfa78d293a2ec5d22e63cf12e448a97c8328307d6dbc4b978eb45e6c1cc510e4b353409a2ee339e02271409d73e3b374a39ba0', 'supplier');
SET @su1 = LAST_INSERT_ID();
INSERT INTO users (org_id, supplier_id, email, name, password_hash, role) VALUES (@org, @s2, 'sales@formosasteel.demo', 'Formosa Steel Sales', 'dd2a83f8ec19a6a18589fd79ca931bb1:e2aee62182ee799ba01c083256e1f955b4eb45af467614b5e5a6a0c755c472d7f455939311ec4538b8194b5a0c5c17dc68ec29962d764a77cb19933831ce09ad', 'supplier');
SET @su2 = LAST_INSERT_ID();
INSERT INTO users (org_id, supplier_id, email, name, password_hash, role) VALUES (@org, @s3, 'sales@banqiaotimber.demo', 'Banqiao Timber Sales', 'a37b17b53dd771c562352b0775d705e5:b249ae37d17ba25020423ba4a4a359a6c43fd60943365e4e67ecc8433f7f47a2cd8dfafe55176acd82d2783276ea090dbbb99e03e8bace8b852e6c9b23a5ff24', 'supplier');
SET @su3 = LAST_INSERT_ID();

INSERT INTO supplier_notes (supplier_id, note) VALUES (@s1, 'Pays attention to pour schedule');
INSERT INTO supplier_notes (supplier_id, note) VALUES (@s1, 'Reliable on night pours');
INSERT INTO supplier_notes (supplier_id, note) VALUES (@s2, 'Provides mill test papers');
INSERT INTO supplier_notes (supplier_id, note) VALUES (@s3, 'Quick response on weekends');
INSERT INTO supplier_notes (supplier_id, note) VALUES (@s6, 'Operators hold valid crane licenses');
INSERT INTO supplier_notes (supplier_id, note) VALUES (@s7, 'Safety record not yet checked');
INSERT INTO supplier_notes (supplier_id, note) VALUES (@s9, 'Three late deliveries in a row');
INSERT INTO supplier_notes (supplier_id, note) VALUES (@s9, 'Trucks arrived short of volume');

INSERT INTO supplier_invites (supplier_id, created_by_user_id, token_hash, expires_at, created_at) VALUES (@s4, @u_hank, SHA2('demo-invite-zhongli', 256), DATE_ADD(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 48 HOUR));

INSERT INTO supplier_catalogs (supplier_id, material_id, unit_price, capacity, delivery_rate_km, lead_time_days, min_order_qty, note, is_listed) VALUES
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 2650, 3000, 45, 1, 10, 'Includes standard slump test', TRUE),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C40'), 2900, 2000, 45, 1, 10, NULL, TRUE),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Concrete pump truck'), 19500, 20, 60, 2, 1, 'Boom 42m', TRUE),
  (@s9, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 2300, 1500, 45, 2, 5, NULL, TRUE),
  (@s9, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C40'), 2600, 1000, 45, 2, 5, NULL, TRUE),
  (@s9, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 480, 4000, 30, 2, 20, NULL, TRUE),
  (@s8, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 2550, 800, 45, 2, 10, 'Subject to plant availability', TRUE),
  (@s8, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C40'), 2850, 500, 45, 2, 10, NULL, TRUE),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 21800, 800, 38, 3, 5, 'Mill test paper included', TRUE),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Structural steel H-beam'), 32500, 400, 38, 7, 5, 'Cut to length on request', TRUE),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Wire mesh 6mm'), 390, 6000, 38, 3, 100, NULL, TRUE),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar fixing crew'), 4800, 150, 5, 4, 10, NULL, TRUE),
  (@s8, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 21200, 300, 38, 5, 10, NULL, TRUE),
  (@s8, (SELECT id FROM master_materials WHERE standard_name = 'Wire mesh 6mm'), 375, 2000, 38, 5, 100, NULL, TRUE),
  (@s8, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 470, 3000, 22, 4, 50, NULL, TRUE),
  (@s8, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 495, 2000, 30, 3, 20, NULL, TRUE),
  (@s8, (SELECT id FROM master_materials WHERE standard_name = 'River sand'), 620, 800, 30, 3, 10, 'Stock list under review', FALSE),
  (@s10, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 21000, 200, 38, 6, 10, 'Account inactive', TRUE),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 495, 5000, 22, 2, 20, 'Phenolic film faced', TRUE),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork carpentry crew'), 700, 3000, 5, 5, 100, NULL, TRUE),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 510, 6000, 30, 2, 20, NULL, TRUE),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'River sand'), 640, 2500, 30, 2, 10, NULL, TRUE),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Concrete hollow block'), 29, 50000, 18, 3, 1000, NULL, TRUE),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Excavator with operator'), 11800, 6, 60, 2, 3, NULL, TRUE),
  (@s5, (SELECT id FROM master_materials WHERE standard_name = 'Red clay brick'), 5.8, 400000, 18, 7, 5000, 'Pallet of 1,000', TRUE),
  (@s5, (SELECT id FROM master_materials WHERE standard_name = 'Concrete hollow block'), 27, 120000, 18, 7, 2000, NULL, TRUE),
  (@s6, (SELECT id FROM master_materials WHERE standard_name = 'Mobile crane 50t rental'), 28500, 5, 60, 3, 1, 'Operator and rigger included', TRUE),
  (@s6, (SELECT id FROM master_materials WHERE standard_name = 'Concrete pump truck'), 18500, 8, 60, 2, 1, NULL, TRUE),
  (@s6, (SELECT id FROM master_materials WHERE standard_name = 'Excavator with operator'), 12500, 10, 60, 2, 3, NULL, TRUE),
  (@s7, (SELECT id FROM master_materials WHERE standard_name = 'Rebar fixing crew'), 4600, 100, 5, 5, 10, NULL, TRUE),
  (@s7, (SELECT id FROM master_materials WHERE standard_name = 'Formwork carpentry crew'), 680, 2500, 5, 5, 100, NULL, TRUE);

INSERT INTO projects (org_id, created_by_user_id, name, location, tax_rate, created_at) VALUES (@org, @u_hank, 'Xinyi Office Tower', 'No. 100, Songzhi Rd., Xinyi Dist., Taipei City', 0.05, DATE_SUB(NOW(), INTERVAL 2400 HOUR));
SET @p1 = LAST_INSERT_ID();
INSERT INTO project_requirements (project_id, material_id, required_quantity) VALUES
  (@p1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 2400),
  (@p1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C40'), 800),
  (@p1, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 420),
  (@p1, (SELECT id FROM master_materials WHERE standard_name = 'Structural steel H-beam'), 160),
  (@p1, (SELECT id FROM master_materials WHERE standard_name = 'Wire mesh 6mm'), 1500),
  (@p1, (SELECT id FROM master_materials WHERE standard_name = 'Concrete pump truck'), 24),
  (@p1, (SELECT id FROM master_materials WHERE standard_name = 'Mobile crane 50t rental'), 18),
  (@p1, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 900);
INSERT INTO project_supplier_distances (project_id, supplier_id, distance_km) VALUES
  (@p1, @s1, 9),
  (@p1, @s2, 42),
  (@p1, @s3, 14),
  (@p1, @s4, 55),
  (@p1, @s5, 165),
  (@p1, @s6, 18),
  (@p1, @s7, 7),
  (@p1, @s8, 60),
  (@p1, @s9, 16),
  (@p1, @s10, 170);
INSERT INTO projects (org_id, created_by_user_id, name, location, tax_rate, created_at) VALUES (@org, @u_hank, 'Taoyuan Warehouse', 'Dayuan Industrial Zone, Dayuan Dist., Taoyuan City', 0.05, DATE_SUB(NOW(), INTERVAL 2280 HOUR));
SET @p2 = LAST_INSERT_ID();
INSERT INTO project_requirements (project_id, material_id, required_quantity) VALUES
  (@p2, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 450),
  (@p2, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C40'), 300),
  (@p2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 90),
  (@p2, (SELECT id FROM master_materials WHERE standard_name = 'Structural steel H-beam'), 120),
  (@p2, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 800),
  (@p2, (SELECT id FROM master_materials WHERE standard_name = 'River sand'), 300),
  (@p2, (SELECT id FROM master_materials WHERE standard_name = 'Excavator with operator'), 14);
INSERT INTO project_supplier_distances (project_id, supplier_id, distance_km) VALUES
  (@p2, @s1, 38),
  (@p2, @s2, 12),
  (@p2, @s3, 30),
  (@p2, @s4, 18),
  (@p2, @s5, 130),
  (@p2, @s6, 33),
  (@p2, @s7, 40),
  (@p2, @s8, 22),
  (@p2, @s9, 32),
  (@p2, @s10, 135);
INSERT INTO projects (org_id, created_by_user_id, name, location, tax_rate, created_at) VALUES (@org, @u_dimas, 'Banqiao Social Housing', 'Section 3, Wenhua Rd., Banqiao Dist., New Taipei City', 0.05, DATE_SUB(NOW(), INTERVAL 2160 HOUR));
SET @p3 = LAST_INSERT_ID();
INSERT INTO project_requirements (project_id, material_id, required_quantity) VALUES
  (@p3, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 1800),
  (@p3, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 310),
  (@p3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 2400),
  (@p3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork carpentry crew'), 1200),
  (@p3, (SELECT id FROM master_materials WHERE standard_name = 'Red clay brick'), 90000),
  (@p3, (SELECT id FROM master_materials WHERE standard_name = 'Concrete hollow block'), 40000),
  (@p3, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 500),
  (@p3, (SELECT id FROM master_materials WHERE standard_name = 'Wire mesh 6mm'), 900);
INSERT INTO project_supplier_distances (project_id, supplier_id, distance_km) VALUES
  (@p3, @s1, 12),
  (@p3, @s2, 28),
  (@p3, @s3, 4),
  (@p3, @s4, 40),
  (@p3, @s5, 150),
  (@p3, @s6, 8),
  (@p3, @s7, 14),
  (@p3, @s8, 45),
  (@p3, @s9, 6),
  (@p3, @s10, 155);

INSERT INTO rfqs (org_id, project_id, created_by_user_id, title, notes, due_at, needed_by, status, created_at) VALUES (@org, @p1, @u_hank, 'Rebar and wire mesh for levels 1 to 8', 'Deliver in two lots. Mill test papers needed.', DATE_SUB(NOW(), INTERVAL 1920 HOUR), DATE_ADD(CURDATE(), INTERVAL -70 DAY), 'awarded', DATE_SUB(NOW(), INTERVAL 2064 HOUR));
SET @r_r1 = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r1, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 120);
SET @i_r1_rebar = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r1, (SELECT id FROM master_materials WHERE standard_name = 'Wire mesh 6mm'), 400);
SET @i_r1_mesh = LAST_INSERT_ID();
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r1, @s2, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 2064 HOUR), DATE_SUB(NOW(), INTERVAL 2040 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r1, @s8, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 2064 HOUR), DATE_SUB(NOW(), INTERVAL 2040 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r1, @s10, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 2064 HOUR), DATE_SUB(NOW(), INTERVAL 2016 HOUR));
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r1, @s2, @su2, 9000, 4, DATE_ADD(CURDATE(), INTERVAL -60 DAY), 'Two lots, mill papers included', 'awarded', DATE_SUB(NOW(), INTERVAL 2016 HOUR));
SET @q_r1_2 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r1_2, @i_r1_rebar, 21500);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r1_2, @i_r1_mesh, 380);
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r1, @s8, @u_hank, 12000, 6, DATE_ADD(CURDATE(), INTERVAL -60 DAY), 'Lot size may vary', 'lost', DATE_SUB(NOW(), INTERVAL 1992 HOUR));
SET @q_r1_8 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r1_8, @i_r1_rebar, 21300);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r1_8, @i_r1_mesh, 380);
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r1, @s10, @u_hank, 7000, 7, DATE_ADD(CURDATE(), INTERVAL -60 DAY), NULL, 'lost', DATE_SUB(NOW(), INTERVAL 1968 HOUR));
SET @q_r1_10 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r1_10, @i_r1_rebar, 21100);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r1_10, @i_r1_mesh, 385);

INSERT INTO rfqs (org_id, project_id, created_by_user_id, title, notes, due_at, needed_by, status, created_at) VALUES (@org, @p2, @u_hank, 'Concrete for warehouse slab and columns', 'Pour in 5 days. Slump 15 cm.', DATE_SUB(NOW(), INTERVAL 1368 HOUR), DATE_ADD(CURDATE(), INTERVAL -50 DAY), 'awarded', DATE_SUB(NOW(), INTERVAL 1488 HOUR));
SET @r_r2 = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r2, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C40'), 300);
SET @i_r2_c40 = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r2, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 450);
SET @i_r2_c30 = LAST_INSERT_ID();
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r2, @s1, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 1488 HOUR), DATE_SUB(NOW(), INTERVAL 1464 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r2, @s9, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 1488 HOUR), DATE_SUB(NOW(), INTERVAL 1464 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r2, @s8, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 1488 HOUR), DATE_SUB(NOW(), INTERVAL 1440 HOUR));
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r2, @s1, @su1, 6000, 1, DATE_ADD(CURDATE(), INTERVAL -45 DAY), 'Own fleet, on time guarantee', 'lost', DATE_SUB(NOW(), INTERVAL 1440 HOUR));
SET @q_r2_1 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r2_1, @i_r2_c40, 2880);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r2_1, @i_r2_c30, 2640);
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r2, @s9, @u_hank, 3500, 2, DATE_ADD(CURDATE(), INTERVAL -45 DAY), NULL, 'awarded', DATE_SUB(NOW(), INTERVAL 1416 HOUR));
SET @q_r2_9 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r2_9, @i_r2_c40, 2550);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r2_9, @i_r2_c30, 2250);
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r2, @s8, @u_hank, 5000, 3, DATE_ADD(CURDATE(), INTERVAL -45 DAY), NULL, 'lost', DATE_SUB(NOW(), INTERVAL 1416 HOUR));
SET @q_r2_8 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r2_8, @i_r2_c40, 2850);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r2_8, @i_r2_c30, 2550);

INSERT INTO rfqs (org_id, project_id, created_by_user_id, title, notes, due_at, needed_by, status, created_at) VALUES (@org, @p3, @u_dimas, 'Formwork plywood and carpentry crew, block A', 'Crew starts after rebar is signed off.', DATE_SUB(NOW(), INTERVAL 816 HOUR), DATE_ADD(CURDATE(), INTERVAL -28 DAY), 'awarded', DATE_SUB(NOW(), INTERVAL 960 HOUR));
SET @r_r3 = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 900);
SET @i_r3_ply = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork carpentry crew'), 1200);
SET @i_r3_fcrew = LAST_INSERT_ID();
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r3, @s3, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 960 HOUR), DATE_SUB(NOW(), INTERVAL 936 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r3, @s7, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 960 HOUR), DATE_SUB(NOW(), INTERVAL 936 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r3, @s8, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 960 HOUR), DATE_SUB(NOW(), INTERVAL 912 HOUR));
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r3, @s3, @su3, 4500, 3, DATE_ADD(CURDATE(), INTERVAL -20 DAY), 'Crew of 12, plywood from stock', 'awarded', DATE_SUB(NOW(), INTERVAL 888 HOUR));
SET @q_r3_3 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r3_3, @i_r3_ply, 490);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r3_3, @i_r3_fcrew, 690);
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r3, @s7, @u_hank, 3000, 5, DATE_ADD(CURDATE(), INTERVAL -20 DAY), NULL, 'lost', DATE_SUB(NOW(), INTERVAL 864 HOUR));
SET @q_r3_7 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r3_7, @i_r3_ply, 485);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r3_7, @i_r3_fcrew, 675);
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r3, @s8, @u_hank, 6000, 5, DATE_ADD(CURDATE(), INTERVAL -20 DAY), 'Cannot supply crew', 'withdrawn', DATE_SUB(NOW(), INTERVAL 840 HOUR));
SET @q_r3_8 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r3_8, @i_r3_ply, 468);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r3_8, @i_r3_fcrew, 700);

INSERT INTO rfqs (org_id, project_id, created_by_user_id, title, notes, due_at, needed_by, status, created_at) VALUES (@org, @p3, @u_dimas, 'Hollow block for partition walls', 'Cancelled because the design changed to precast panels.', DATE_SUB(NOW(), INTERVAL 408 HOUR), NULL, 'cancelled', DATE_SUB(NOW(), INTERVAL 528 HOUR));
SET @r_r4 = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r4, (SELECT id FROM master_materials WHERE standard_name = 'Concrete hollow block'), 20000);
SET @i_r4_block = LAST_INSERT_ID();
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r4, @s5, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 528 HOUR), DATE_SUB(NOW(), INTERVAL 504 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r4, @s4, 'declined', 'Not enough stock this month', DATE_SUB(NOW(), INTERVAL 528 HOUR), DATE_SUB(NOW(), INTERVAL 504 HOUR));
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r4, @s5, @u_hank, 8000, 7, DATE_ADD(CURDATE(), INTERVAL -10 DAY), NULL, 'withdrawn', DATE_SUB(NOW(), INTERVAL 480 HOUR));
SET @q_r4_5 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r4_5, @i_r4_block, 26.5);

INSERT INTO rfqs (org_id, project_id, created_by_user_id, title, notes, due_at, needed_by, status, created_at) VALUES (@org, @p1, @u_hank, 'Rebar and H-beam for levels 9 to 14', 'Please quote delivered price. Need before the next pour.', DATE_ADD(NOW(), INTERVAL 20 HOUR), DATE_ADD(CURDATE(), INTERVAL 18 DAY), 'open', DATE_SUB(NOW(), INTERVAL 72 HOUR));
SET @r_r5 = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r5, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 80);
SET @i_r5_rebar = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r5, (SELECT id FROM master_materials WHERE standard_name = 'Structural steel H-beam'), 40);
SET @i_r5_hbeam = LAST_INSERT_ID();
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r5, @s2, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 72 HOUR), DATE_SUB(NOW(), INTERVAL 48 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r5, @s8, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 72 HOUR), DATE_SUB(NOW(), INTERVAL 48 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r5, @s7, 'viewed', NULL, DATE_SUB(NOW(), INTERVAL 72 HOUR), DATE_SUB(NOW(), INTERVAL 24 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r5, @s5, 'declined', 'We do not stock steel', DATE_SUB(NOW(), INTERVAL 72 HOUR), DATE_SUB(NOW(), INTERVAL 48 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r5, @s6, 'invited', NULL, DATE_SUB(NOW(), INTERVAL 48 HOUR), NULL);
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r5, @s2, @su2, 6500, 4, DATE_ADD(CURDATE(), INTERVAL 14 DAY), 'Price held for 14 days', 'submitted', DATE_SUB(NOW(), INTERVAL 48 HOUR));
SET @q_r5_2 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r5_2, @i_r5_rebar, 21700);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r5_2, @i_r5_hbeam, 32300);
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r5, @s8, @u_hank, 9000, 7, DATE_ADD(CURDATE(), INTERVAL 7 DAY), NULL, 'submitted', DATE_SUB(NOW(), INTERVAL 24 HOUR));
SET @q_r5_8 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r5_8, @i_r5_rebar, 21150);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r5_8, @i_r5_hbeam, 31800);

INSERT INTO rfqs (org_id, project_id, created_by_user_id, title, notes, due_at, needed_by, status, created_at) VALUES (@org, @p2, @u_hank, 'Crushed stone and river sand for floor base', 'Dump trucks only, no mixed loads.', DATE_ADD(NOW(), INTERVAL 120 HOUR), DATE_ADD(CURDATE(), INTERVAL 25 DAY), 'open', DATE_SUB(NOW(), INTERVAL 24 HOUR));
SET @r_r6 = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r6, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 500);
SET @i_r6_stone = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r6, (SELECT id FROM master_materials WHERE standard_name = 'River sand'), 300);
SET @i_r6_sand = LAST_INSERT_ID();
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r6, @s4, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 24 HOUR), DATE_SUB(NOW(), INTERVAL 24 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r6, @s8, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 24 HOUR), DATE_SUB(NOW(), INTERVAL 0 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r6, @s5, 'viewed', NULL, DATE_SUB(NOW(), INTERVAL 24 HOUR), DATE_SUB(NOW(), INTERVAL 0 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r6, @s3, 'declined', 'Outside our trade', DATE_SUB(NOW(), INTERVAL 24 HOUR), DATE_SUB(NOW(), INTERVAL 24 HOUR));
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r6, @s6, 'invited', NULL, DATE_SUB(NOW(), INTERVAL 24 HOUR), NULL);
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r6, @s4, @u_hank, 4500, 2, DATE_ADD(CURDATE(), INTERVAL 10 DAY), NULL, 'submitted', DATE_SUB(NOW(), INTERVAL 24 HOUR));
SET @q_r6_4 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r6_4, @i_r6_stone, 505);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r6_4, @i_r6_sand, 635);
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r6, @s8, @u_hank, 5500, 3, DATE_ADD(CURDATE(), INTERVAL 5 DAY), 'Sand quality to be confirmed', 'submitted', DATE_SUB(NOW(), INTERVAL 0 HOUR));
SET @q_r6_8 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r6_8, @i_r6_stone, 490);
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r6_8, @i_r6_sand, 615);

INSERT INTO rfqs (org_id, project_id, created_by_user_id, title, notes, due_at, needed_by, status, created_at) VALUES (@org, @p1, @u_dimas, 'C40 concrete for core walls, levels 9 to 14', 'Pour in two batches. Pump truck is booked by us.', DATE_ADD(NOW(), INTERVAL 72 HOUR), DATE_ADD(CURDATE(), INTERVAL 14 DAY), 'open', DATE_SUB(NOW(), INTERVAL 6 HOUR));
SET @r_r7 = LAST_INSERT_ID();
INSERT INTO rfq_items (rfq_id, material_id, quantity) VALUES (@r_r7, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C40'), 800);
SET @i_r7_c40 = LAST_INSERT_ID();
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r7, @s1, 'invited', NULL, DATE_SUB(NOW(), INTERVAL 6 HOUR), NULL);
INSERT INTO rfq_invites (rfq_id, supplier_id, status, decline_reason, invited_at, viewed_at) VALUES (@r_r7, @s8, 'quoted', NULL, DATE_SUB(NOW(), INTERVAL 6 HOUR), DATE_SUB(NOW(), INTERVAL 4 HOUR));
INSERT INTO quotes (rfq_id, supplier_id, submitted_by_user_id, delivery_fee, lead_time_days, valid_until, note, status, submitted_at) VALUES (@r_r7, @s8, @u_hank, 12000, 4, DATE_ADD(CURDATE(), INTERVAL 10 DAY), 'Price by phone', 'submitted', DATE_SUB(NOW(), INTERVAL 3 HOUR));
SET @q_r7_8 = LAST_INSERT_ID();
INSERT INTO quote_lines (quote_id, rfq_item_id, unit_price) VALUES (@q_r7_8, @i_r7_c40, 2980);
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@su1, 'New RFQ from Formosa Build Co.: C40 concrete for core walls, levels 9 to 14', CONCAT('/portal/rfqs/', @r_r7), NULL, DATE_SUB(NOW(), INTERVAL 6 HOUR));

INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p1, @s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), NULL, @q_r1_2, @u_hank, 120, 2717924.23, 'delivered', DATE_SUB(NOW(), INTERVAL 1872 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 5, 5, 5, 'On time and complete', DATE_SUB(NOW(), INTERVAL 1704 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p1, @s2, (SELECT id FROM master_materials WHERE standard_name = 'Wire mesh 6mm'), NULL, @q_r1_2, @u_hank, 400, 160125.77, 'delivered', DATE_SUB(NOW(), INTERVAL 1872 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 5, 4, 5, 'Perfect lot, clean paperwork', DATE_SUB(NOW(), INTERVAL 1704 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p2, @s9, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C40'), NULL, @q_r2_9, @u_hank, 300, 804831.65, 'delivered', DATE_SUB(NOW(), INTERVAL 1320 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 1, 2, 2, 'Late and short', DATE_SUB(NOW(), INTERVAL 1152 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p2, @s9, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), NULL, @q_r2_9, @u_hank, 450, 1065218.35, 'delivered', DATE_SUB(NOW(), INTERVAL 1320 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 2, 2, 3, 'Quality below spec', DATE_SUB(NOW(), INTERVAL 1152 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p3, @s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), NULL, @q_r3_3, @u_dimas, 900, 464692.02, 'delivered', DATE_SUB(NOW(), INTERVAL 720 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 5, 4, 5, 'Perfect lot, clean paperwork', DATE_SUB(NOW(), INTERVAL 552 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p3, @s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork carpentry crew'), NULL, @q_r3_3, @u_dimas, 1200, 872482.98, 'delivered', DATE_SUB(NOW(), INTERVAL 720 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 4, 5, 4, 'Minor delay but fine', DATE_SUB(NOW(), INTERVAL 552 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p1, @s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s1 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30')), NULL, @u_hank, 600, 1669925.25, 'delivered', DATE_SUB(NOW(), INTERVAL 1680 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 5, 4, 5, 'On time and complete', DATE_SUB(NOW(), INTERVAL 1512 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p1, @s6, (SELECT id FROM master_materials WHERE standard_name = 'Concrete pump truck'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s6 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Concrete pump truck')), NULL, @u_dimas, 6, 117684, 'delivered', DATE_SUB(NOW(), INTERVAL 1656 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 4, 4, 5, 'Minor delay but fine', DATE_SUB(NOW(), INTERVAL 1488 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p1, @s6, (SELECT id FROM master_materials WHERE standard_name = 'Mobile crane 50t rental'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s6 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Mobile crane 50t rental')), NULL, @u_hank, 4, 120834, 'placed', DATE_SUB(NOW(), INTERVAL 72 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p1, @s5, (SELECT id FROM master_materials WHERE standard_name = 'Concrete hollow block'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s5 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Concrete hollow block')), NULL, @u_hank, 8000, 229918.5, 'delivered', DATE_SUB(NOW(), INTERVAL 1152 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 4, 5, 4, 'Minor delay but fine', DATE_SUB(NOW(), INTERVAL 984 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p1, @s6, (SELECT id FROM master_materials WHERE standard_name = 'Excavator with operator'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s6 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Excavator with operator')), NULL, @u_hank, 8, 106134, 'delivered', DATE_SUB(NOW(), INTERVAL 216 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p1, @s9, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s9 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm')), NULL, @u_hank, 300, 151704, 'delivered', DATE_SUB(NOW(), INTERVAL 1584 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 2, 1, 2, 'Quality below spec', DATE_SUB(NOW(), INTERVAL 1416 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p1, @s7, (SELECT id FROM master_materials WHERE standard_name = 'Rebar fixing crew'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s7 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Rebar fixing crew')), NULL, @u_hank, 60, 289836.75, 'delivered', DATE_SUB(NOW(), INTERVAL 1248 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 4, 3, 4, 'Good overall', DATE_SUB(NOW(), INTERVAL 1080 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p2, @s4, (SELECT id FROM master_materials WHERE standard_name = 'River sand'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s4 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'River sand')), NULL, @u_hank, 150, 101367, 'delivered', DATE_SUB(NOW(), INTERVAL 792 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 4, 3, 4, 'Minor delay but fine', DATE_SUB(NOW(), INTERVAL 624 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p2, @s2, (SELECT id FROM master_materials WHERE standard_name = 'Structural steel H-beam'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s2 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Structural steel H-beam')), NULL, @u_hank, 60, 2047978.8, 'placed', DATE_SUB(NOW(), INTERVAL 96 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p2, @s4, (SELECT id FROM master_materials WHERE standard_name = 'Excavator with operator'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s4 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Excavator with operator')), NULL, @u_hank, 10, 125034, 'delivered', DATE_SUB(NOW(), INTERVAL 960 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 4, 4, 3, 'Minor delay but fine', DATE_SUB(NOW(), INTERVAL 792 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p2, @s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s4 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm')), NULL, @u_hank, 400, 214767, 'delivered', DATE_SUB(NOW(), INTERVAL 336 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p3, @s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s1 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30')), NULL, @u_dimas, 500, 1391817, 'delivered', DATE_SUB(NOW(), INTERVAL 624 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 5, 5, 4, 'Good service', DATE_SUB(NOW(), INTERVAL 456 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p3, @s5, (SELECT id FROM master_materials WHERE standard_name = 'Red clay brick'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s5 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Red clay brick')), NULL, @u_dimas, 40000, 246435, 'delivered', DATE_SUB(NOW(), INTERVAL 576 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 4, 4, 5, 'Good overall', DATE_SUB(NOW(), INTERVAL 408 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p3, @s5, (SELECT id FROM master_materials WHERE standard_name = 'Concrete hollow block'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s5 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Concrete hollow block')), NULL, @u_dimas, 15000, 428085, 'placed', DATE_SUB(NOW(), INTERVAL 120 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p3, @s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s2 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm')), NULL, @u_dimas, 100, 2290117.2, 'delivered', DATE_SUB(NOW(), INTERVAL 696 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 5, 4, 5, 'Good service', DATE_SUB(NOW(), INTERVAL 528 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p3, @s8, (SELECT id FROM master_materials WHERE standard_name = 'Wire mesh 6mm'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s8 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Wire mesh 6mm')), NULL, @u_dimas, 600, 238045.5, 'delivered', DATE_SUB(NOW(), INTERVAL 480 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 3, 2, 3, 'Some issues on site', DATE_SUB(NOW(), INTERVAL 312 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p3, @s6, (SELECT id FROM master_materials WHERE standard_name = 'Concrete pump truck'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s6 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Concrete pump truck')), NULL, @u_dimas, 3, 58779, 'placed', DATE_SUB(NOW(), INTERVAL 48 HOUR));
INSERT INTO orders (project_id, supplier_id, material_id, catalog_id, quote_id, placed_by_user_id, quantity, total_landed_cost, status, created_at) VALUES (@p3, @s9, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), (SELECT id FROM supplier_catalogs WHERE supplier_id = @s9 AND material_id = (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm')), NULL, @u_dimas, 250, 126189, 'delivered', DATE_SUB(NOW(), INTERVAL 864 HOUR));
INSERT INTO ratings (order_id, created_by_user_id, punctuality_score, quantity_score, quality_score, comment, created_at) VALUES (LAST_INSERT_ID(), @u_mei, 1, 2, 2, 'Quality below spec', DATE_SUB(NOW(), INTERVAL 696 HOUR));

UPDATE rfqs SET awarded_quote_id = @q_r1_2 WHERE id = @r_r1;
UPDATE rfqs SET awarded_quote_id = @q_r2_9 WHERE id = @r_r2;
UPDATE rfqs SET awarded_quote_id = @q_r3_3 WHERE id = @r_r3;

INSERT INTO price_history (supplier_id, material_id, quantity, unit_price, discount_pct, total_price, transacted_on, note) VALUES
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 20, 2460, 0, 49200, DATE_SUB(CURDATE(), INTERVAL 335 DAY), 'Contract purchase'),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 35, 2495, 0, 87325, DATE_SUB(CURDATE(), INTERVAL 308 DAY), NULL),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 50, 2531, 0, 126550, DATE_SUB(CURDATE(), INTERVAL 281 DAY), NULL),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 65, 2516, 0, 163540, DATE_SUB(CURDATE(), INTERVAL 254 DAY), 'Contract purchase'),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 80, 2552, 0, 204160, DATE_SUB(CURDATE(), INTERVAL 215 DAY), NULL),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 95, 2537, 0, 241015, DATE_SUB(CURDATE(), INTERVAL 188 DAY), NULL),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 110, 2573, 2, 277369.4, DATE_SUB(CURDATE(), INTERVAL 161 DAY), 'Contract purchase'),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 125, 2609, 2, 319602.5, DATE_SUB(CURDATE(), INTERVAL 134 DAY), NULL),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 140, 2593, 2, 355759.6, DATE_SUB(CURDATE(), INTERVAL 95 DAY), NULL),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 20, 2630, 0, 52600, DATE_SUB(CURDATE(), INTERVAL 68 DAY), 'Contract purchase'),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 35, 2613, 0, 91455, DATE_SUB(CURDATE(), INTERVAL 41 DAY), NULL),
  (@s1, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 50, 2650, 0, 132500, DATE_SUB(CURDATE(), INTERVAL 14 DAY), NULL);
INSERT INTO price_history (supplier_id, material_id, quantity, unit_price, discount_pct, total_price, transacted_on, note) VALUES
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 50, 20482, 0, 1024100, DATE_SUB(CURDATE(), INTERVAL 335 DAY), 'Contract purchase'),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 65, 20363, 0, 1323595, DATE_SUB(CURDATE(), INTERVAL 308 DAY), NULL),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 80, 20655, 0, 1652400, DATE_SUB(CURDATE(), INTERVAL 281 DAY), NULL),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 95, 20948, 0, 1990060, DATE_SUB(CURDATE(), INTERVAL 254 DAY), 'Contract purchase'),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 110, 20825, 2, 2244935, DATE_SUB(CURDATE(), INTERVAL 215 DAY), NULL),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 125, 21121, 2, 2587322.5, DATE_SUB(CURDATE(), INTERVAL 188 DAY), NULL),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 140, 20994, 2, 2880376.8, DATE_SUB(CURDATE(), INTERVAL 161 DAY), 'Contract purchase'),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 20, 21291, 0, 425820, DATE_SUB(CURDATE(), INTERVAL 134 DAY), NULL),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 35, 21590, 0, 755650, DATE_SUB(CURDATE(), INTERVAL 95 DAY), NULL),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 50, 21459, 0, 1072950, DATE_SUB(CURDATE(), INTERVAL 68 DAY), 'Contract purchase'),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 65, 21759, 0, 1414335, DATE_SUB(CURDATE(), INTERVAL 41 DAY), NULL),
  (@s2, (SELECT id FROM master_materials WHERE standard_name = 'Rebar 12mm'), 80, 21626, 0, 1730080, DATE_SUB(CURDATE(), INTERVAL 14 DAY), NULL);
INSERT INTO price_history (supplier_id, material_id, quantity, unit_price, discount_pct, total_price, transacted_on, note) VALUES
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 80, 453, 0, 36240, DATE_SUB(CURDATE(), INTERVAL 335 DAY), 'Contract purchase'),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 95, 460, 0, 43700, DATE_SUB(CURDATE(), INTERVAL 308 DAY), NULL),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 110, 459, 2, 49480.2, DATE_SUB(CURDATE(), INTERVAL 281 DAY), NULL),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 125, 466, 2, 57085, DATE_SUB(CURDATE(), INTERVAL 254 DAY), 'Contract purchase'),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 140, 473, 2, 64895.6, DATE_SUB(CURDATE(), INTERVAL 215 DAY), NULL),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 20, 471, 0, 9420, DATE_SUB(CURDATE(), INTERVAL 188 DAY), NULL),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 35, 479, 0, 16765, DATE_SUB(CURDATE(), INTERVAL 161 DAY), 'Contract purchase'),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 50, 477, 0, 23850, DATE_SUB(CURDATE(), INTERVAL 134 DAY), NULL),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 65, 484, 0, 31460, DATE_SUB(CURDATE(), INTERVAL 95 DAY), NULL),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 80, 492, 0, 39360, DATE_SUB(CURDATE(), INTERVAL 68 DAY), 'Contract purchase'),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 95, 489, 0, 46455, DATE_SUB(CURDATE(), INTERVAL 41 DAY), NULL),
  (@s3, (SELECT id FROM master_materials WHERE standard_name = 'Formwork plywood 18mm'), 110, 497, 2, 53576.6, DATE_SUB(CURDATE(), INTERVAL 14 DAY), NULL);
INSERT INTO price_history (supplier_id, material_id, quantity, unit_price, discount_pct, total_price, transacted_on, note) VALUES
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 110, 474, 2, 51097.2, DATE_SUB(CURDATE(), INTERVAL 335 DAY), 'Contract purchase'),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 125, 472, 2, 57820, DATE_SUB(CURDATE(), INTERVAL 308 DAY), NULL),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 140, 479, 2, 65718.8, DATE_SUB(CURDATE(), INTERVAL 281 DAY), NULL),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 20, 477, 0, 9540, DATE_SUB(CURDATE(), INTERVAL 254 DAY), 'Contract purchase'),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 35, 485, 0, 16975, DATE_SUB(CURDATE(), INTERVAL 215 DAY), NULL),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 50, 492, 0, 24600, DATE_SUB(CURDATE(), INTERVAL 188 DAY), NULL),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 65, 490, 0, 31850, DATE_SUB(CURDATE(), INTERVAL 161 DAY), 'Contract purchase'),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 80, 497, 0, 39760, DATE_SUB(CURDATE(), INTERVAL 134 DAY), NULL),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 95, 495, 0, 47025, DATE_SUB(CURDATE(), INTERVAL 95 DAY), NULL),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 110, 503, 2, 54223.4, DATE_SUB(CURDATE(), INTERVAL 68 DAY), 'Contract purchase'),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 125, 510, 2, 62475, DATE_SUB(CURDATE(), INTERVAL 41 DAY), NULL),
  (@s4, (SELECT id FROM master_materials WHERE standard_name = 'Crushed stone 20mm'), 140, 508, 2, 69697.6, DATE_SUB(CURDATE(), INTERVAL 14 DAY), NULL);
INSERT INTO price_history (supplier_id, material_id, quantity, unit_price, discount_pct, total_price, transacted_on, note) VALUES
  (@s9, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 140, 2250, 2, 308700, DATE_SUB(CURDATE(), INTERVAL 155 DAY), 'Contract purchase'),
  (@s9, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 20, 2278, 0, 45560, DATE_SUB(CURDATE(), INTERVAL 128 DAY), NULL),
  (@s9, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 35, 2261, 0, 79135, DATE_SUB(CURDATE(), INTERVAL 101 DAY), NULL),
  (@s9, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 50, 2289, 0, 114450, DATE_SUB(CURDATE(), INTERVAL 74 DAY), 'Contract purchase'),
  (@s9, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 65, 2272, 0, 147680, DATE_SUB(CURDATE(), INTERVAL 35 DAY), NULL),
  (@s9, (SELECT id FROM master_materials WHERE standard_name = 'Ready-mix concrete C30'), 80, 2300, 0, 184000, DATE_SUB(CURDATE(), INTERVAL 8 DAY), NULL);

INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@u_hank, 'Formosa Steel & Rebar Ltd. sent a quote for Rebar and H-beam for levels 9 to 14', CONCAT('/rfqs/', @r_r5, ''), NULL, DATE_SUB(NOW(), INTERVAL 48 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@u_hank, 'Longtan Quick Materials sent a quote for Rebar and H-beam for levels 9 to 14', CONCAT('/rfqs/', @r_r5, ''), NULL, DATE_SUB(NOW(), INTERVAL 24 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@u_hank, 'Zhongli Aggregate Supply sent a quote for Crushed stone and river sand', CONCAT('/rfqs/', @r_r6, ''), NULL, DATE_SUB(NOW(), INTERVAL 24 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@u_hank, 'Taichung Masonry Works declined: We do not stock steel', CONCAT('/rfqs/', @r_r5, ''), DATE_SUB(NOW(), INTERVAL 24 HOUR), DATE_SUB(NOW(), INTERVAL 48 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@u_hank, 'Rebar and H-beam for levels 9 to 14 closes in less than a day', CONCAT('/rfqs/', @r_r5, ''), NULL, DATE_SUB(NOW(), INTERVAL 0 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@u_dimas, 'Longtan Quick Materials sent a quote for Crushed stone and river sand', CONCAT('/rfqs/', @r_r6, ''), NULL, DATE_SUB(NOW(), INTERVAL 0 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@u_dimas, 'Budget Mix Concrete was blocked from new orders', CONCAT('/suppliers/', @s9, ''), DATE_SUB(NOW(), INTERVAL 456 HOUR), DATE_SUB(NOW(), INTERVAL 480 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@u_dimas, 'Hollow block for partition walls was cancelled', CONCAT('/rfqs/', @r_r4, ''), DATE_SUB(NOW(), INTERVAL 384 HOUR), DATE_SUB(NOW(), INTERVAL 408 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@u_mei, 'Excavator order at Xinyi Office Tower was delivered. Please rate it', CONCAT('/projects/', @p1, ''), NULL, DATE_SUB(NOW(), INTERVAL 192 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@u_mei, 'Crushed stone order at Taoyuan Warehouse was delivered. Please rate it', CONCAT('/projects/', @p2, ''), NULL, DATE_SUB(NOW(), INTERVAL 312 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@su1, 'You are invited to quote: Concrete for warehouse slab and columns', '/portal', DATE_SUB(NOW(), INTERVAL 1464 HOUR), DATE_SUB(NOW(), INTERVAL 1488 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@su2, 'You are invited to quote: Rebar and H-beam for levels 9 to 14', '/portal', NULL, DATE_SUB(NOW(), INTERVAL 72 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@su2, 'Your quote for Rebar and wire mesh for levels 1 to 8 won', '/portal', DATE_SUB(NOW(), INTERVAL 1896 HOUR), DATE_SUB(NOW(), INTERVAL 1920 HOUR));
INSERT INTO notifications (user_id, message, link, read_at, created_at) VALUES (@su3, 'Your quote for Formwork plywood and carpentry crew, block A won', '/portal', DATE_SUB(NOW(), INTERVAL 648 HOUR), DATE_SUB(NOW(), INTERVAL 672 HOUR));
