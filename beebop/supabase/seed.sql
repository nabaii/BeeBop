-- ─────────────────────────────────────────────────────────────────────────────
-- BeeBop — Seed Data: Nigerian Food Commodities
-- All prices in NGN. Run after initial_schema migration.
-- ─────────────────────────────────────────────────────────────────────────────

insert into products
  (name, category, unit, price_per_unit, minimum_order_quantity, stock_level, is_available, is_seasonal, season_start_month, season_end_month, description)
values

-- ─── Vegetables ───────────────────────────────────────────────────────────────
  (
    'Fresh Tomatoes', 'vegetables', 'kg',
    950.00, 5, 500, true, true, 11, 3,
    'Fresh plum tomatoes sourced from Jos and Kaduna farms. Best for stews, soups, and sauces.'
  ),
  (
    'Tomatoes (Crate)', 'vegetables', 'crate',
    6500.00, 1, 80, true, true, 11, 3,
    'Full crate (~18kg) of grade-A plum tomatoes. Ideal for restaurants and large-volume buyers.'
  ),
  (
    'Red Onions', 'vegetables', 'kg',
    600.00, 5, 800, true, false, null, null,
    'Large red onions from Sokoto and Kebbi. Available year-round. Strong flavour, firm texture.'
  ),
  (
    'Onions (50kg Bag)', 'vegetables', 'bag',
    22000.00, 1, 40, true, false, null, null,
    '50kg bag of red onions. Best value for bulk buyers — restaurants, hotels, and caterers.'
  ),
  (
    'Tatashe (Red Bell Pepper)', 'vegetables', 'kg',
    1100.00, 3, 300, true, true, 10, 2,
    'Sweet red bell peppers (tatashe) used in jollof rice, stews, and sauces.'
  ),
  (
    'Scotch Bonnet Pepper', 'vegetables', 'kg',
    1300.00, 2, 250, true, false, null, null,
    'Hot scotch bonnet peppers. Essential for Nigerian soups and pepper soup.'
  ),
  (
    'Fresh Ginger', 'vegetables', 'kg',
    700.00, 3, 200, true, false, null, null,
    'Fresh ginger root from Kaduna farms. Used in soups, spice blends, and beverages.'
  ),
  (
    'Garlic', 'vegetables', 'kg',
    2200.00, 2, 150, true, false, null, null,
    'Fresh garlic bulbs. Aromatic base for sauces, stews, and marinades.'
  ),
  (
    'Carrot', 'vegetables', 'kg',
    400.00, 5, 300, true, false, null, null,
    'Fresh carrots from Jos plateau. Used in salads, stews, and side dishes.'
  ),
  (
    'Cabbage', 'vegetables', 'piece',
    600.00, 5, 200, true, false, null, null,
    'Large green cabbage heads. Great for coleslaw, stir-fries, and soups.'
  ),
  (
    'Cucumber', 'vegetables', 'crate',
    4500.00, 1, 60, true, false, null, null,
    'Crate of fresh cucumbers (~50 pieces). Popular in salads and garnishes.'
  ),
  (
    'Sweet Potato', 'vegetables', 'kg',
    350.00, 5, 400, true, false, null, null,
    'Orange-flesh sweet potatoes. Boiled, fried, or used in porridge.'
  ),

-- ─── Leafy Greens ─────────────────────────────────────────────────────────────
  (
    'Ugwu (Fluted Pumpkin Leaf)', 'leafy greens', 'bunch',
    300.00, 10, 150, true, false, null, null,
    'Fresh ugu leaves. Key ingredient in egusi soup, edikaikong, and vegetable soups.'
  ),
  (
    'Waterleaf', 'leafy greens', 'bunch',
    200.00, 10, 120, true, false, null, null,
    'Tender waterleaf. Used in edikaikong and native soups. High water content, cook quickly.'
  ),
  (
    'Efo Tete (African Spinach)', 'leafy greens', 'bunch',
    250.00, 10, 100, true, false, null, null,
    'Fresh African spinach. Used in efo riro and other Yoruba vegetable soups.'
  ),

-- ─── Grains & Staples ─────────────────────────────────────────────────────────
  (
    'Rice — Local (50kg Bag)', 'grains', 'bag',
    48000.00, 1, 100, true, false, null, null,
    'Parboiled local Nigerian rice (50kg). Long grain, great for jollof and fried rice.'
  ),
  (
    'Rice — Ofada (5kg)', 'grains', 'bag',
    4500.00, 2, 50, true, false, null, null,
    'Aromatic Ofada rice (5kg bag). Indigenous variety with distinctive nutty flavour.'
  ),
  (
    'Garri — White (50kg Bag)', 'grains', 'bag',
    28000.00, 1, 80, true, false, null, null,
    'White garri (cassava flakes, 50kg). Sourced from Ogun and Ondo states. Fine grind.'
  ),
  (
    'Garri — Yellow (50kg Bag)', 'grains', 'bag',
    30000.00, 1, 70, true, false, null, null,
    'Yellow garri (palm-oil roasted, 50kg). Richer flavour, popular in the East.'
  ),
  (
    'Beans — Honey/Oloyin (50kg Bag)', 'grains', 'bag',
    58000.00, 1, 60, true, false, null, null,
    'Premium oloyin (honey beans, 50kg). Sweet flavour, less gassing. Used for porridge and moi moi.'
  ),
  (
    'Beans — Black-eyed Peas (50kg Bag)', 'grains', 'bag',
    52000.00, 1, 50, true, false, null, null,
    'Black-eyed peas (50kg). Classic beans for akara, moi moi, and bean porridge.'
  ),
  (
    'Semolina (25kg Bag)', 'grains', 'bag',
    18000.00, 1, 40, true, false, null, null,
    'Coarse semolina (25kg). Used for swallow — pairs with egusi, ogbono, and okra soups.'
  ),
  (
    'Wheat Flour (25kg Bag)', 'grains', 'bag',
    20000.00, 1, 60, true, false, null, null,
    'All-purpose wheat flour (25kg). Used for baking, frying batters, and thickening.'
  ),
  (
    'Corn Flour / Maize Flour (25kg Bag)', 'grains', 'bag',
    12000.00, 1, 45, true, false, null, null,
    'Fine-ground maize flour (25kg). Used for ogi (pap), tuwo masara, and akamu.'
  ),

-- ─── Tubers ───────────────────────────────────────────────────────────────────
  (
    'Yam (50kg Bag)', 'tubers', 'bag',
    35000.00, 1, 80, true, true, 8, 12,
    'Fresh puna yam (50kg bag). Sourced from Benue and Taraba. Boiled, fried, or pounded.'
  ),
  (
    'Yam (Per Tuber)', 'tubers', 'piece',
    1500.00, 5, 200, true, true, 8, 12,
    'Single large yam tuber (~2.5–3kg). Premium quality from northern farms.'
  ),
  (
    'Cassava (50kg Bag)', 'tubers', 'bag',
    8000.00, 1, 60, true, false, null, null,
    'Fresh cassava roots (50kg). Used for fufu, abacha, and tapioca production.'
  ),
  (
    'Cocoyam (Ede)', 'tubers', 'kg',
    400.00, 5, 100, true, true, 9, 1,
    'Fresh cocoyam tubers. Used in ofe akwu, oha soup, and as a swallow base.'
  ),
  (
    'Plantain (Bunch)', 'tubers', 'bunch',
    3500.00, 2, 50, true, false, null, null,
    'Fresh plantain bunch (~10–14 fingers). Ripe or unripe — boiled, fried, or roasted.'
  ),
  (
    'Plantain (Crate)', 'tubers', 'crate',
    10000.00, 1, 30, true, false, null, null,
    'Full crate of plantain (~60 fingers). Best value for high-volume buyers.'
  ),

-- ─── Proteins ─────────────────────────────────────────────────────────────────
  (
    'Broiler Chicken (Live Weight)', 'protein', 'kg',
    3200.00, 10, 200, true, false, null, null,
    'Farm-fresh broiler chicken, live weight. Cleaned and dressed on request.'
  ),
  (
    'Catfish (Fresh)', 'protein', 'kg',
    3000.00, 5, 100, true, false, null, null,
    'Fresh live catfish (point-and-kill). Sourced from fish farms in Ogun and Lagos.'
  ),
  (
    'Titus Fish (Frozen)', 'protein', 'kg',
    2500.00, 5, 80, true, false, null, null,
    'Frozen Atlantic mackerel (Titus). Popular for pepper soup and frying.'
  ),
  (
    'Stockfish (Panla)', 'protein', 'kg',
    5500.00, 3, 60, true, false, null, null,
    'Dried stockfish (panla variety). Key ingredient in egusi soup and native dishes.'
  ),
  (
    'Crayfish (Ground)', 'protein', 'kg',
    4500.00, 2, 80, true, false, null, null,
    'Sun-dried ground crayfish. Adds rich umami to soups and stews.'
  ),
  (
    'Crayfish (Whole)', 'protein', 'kg',
    4000.00, 2, 60, true, false, null, null,
    'Whole dried crayfish. Can be ground to preference.'
  ),
  (
    'Goat Meat', 'protein', 'kg',
    3800.00, 5, 50, true, false, null, null,
    'Fresh goat meat (bone-in). Sourced from northern Nigeria. For pepper soup and assorted.'
  ),

-- ─── Oils & Condiments ────────────────────────────────────────────────────────
  (
    'Palm Oil (25 Litre Keg)', 'oils', 'litre',
    1400.00, 5, 120, true, false, null, null,
    'Premium red palm oil — 25L keg. Sourced from Cross River and Edo. Deep red colour.'
  ),
  (
    'Groundnut Oil (25 Litre Keg)', 'oils', 'litre',
    2100.00, 5, 80, true, false, null, null,
    'Pure groundnut (peanut) oil — 25L keg. Light flavour, high smoke point for frying.'
  ),
  (
    'Vegetable Oil (25 Litre Keg)', 'oils', 'litre',
    1600.00, 5, 100, true, false, null, null,
    'Refined vegetable cooking oil — 25L keg. Multipurpose for frying and cooking.'
  ),
  (
    'Locust Beans (Iru/Dawadawa)', 'condiments', 'kg',
    2000.00, 2, 80, true, false, null, null,
    'Fermented locust beans. Adds depth and umami to soups. Available dry or fresh.'
  ),
  (
    'Ogiri (Fermented Castor Seed)', 'condiments', 'kg',
    1800.00, 2, 40, true, false, null, null,
    'Traditional fermented ogiri. Key seasoning for Igbo soups — ofe onugbu, ofe akwu.'
  ),

-- ─── Dry Goods ────────────────────────────────────────────────────────────────
  (
    'Egusi (Melon Seeds) — Ground', 'dry goods', 'kg',
    2800.00, 3, 150, true, false, null, null,
    'Ground melon seeds (egusi). Essential for egusi soup — Nigeria''s most popular soup.'
  ),
  (
    'Ogbono (Wild Mango Seed)', 'dry goods', 'kg',
    3500.00, 2, 80, true, true, 6, 10,
    'Dried ogbono seeds, ground or whole. Makes the classic draw soup.'
  ),
  (
    'Oha Leaves (Dried)', 'dry goods', 'kg',
    1500.00, 1, 50, true, true, 3, 7,
    'Dried oha (ora) leaves from Enugu and Anambra. Key ingredient in oha soup.'
  ),
  (
    'Dry Pepper Mix (Suya Spice)', 'dry goods', 'kg',
    1200.00, 2, 60, true, false, null, null,
    'Pre-blended suya spice mix (yaji). Contains groundnuts, ginger, kuli-kuli, and spices.'
  ),
  (
    'Uziza Leaves (Dried)', 'dry goods', 'kg',
    2000.00, 1, 40, true, false, null, null,
    'Dried uziza leaves. Spicy and aromatic — used in pepper soup and nsala soup.'
  ),

-- ─── Fruits ───────────────────────────────────────────────────────────────────
  (
    'Pineapple (Crate)', 'fruits', 'crate',
    8000.00, 1, 30, true, true, 3, 8,
    'Fresh pineapples — full crate (~12 medium fruits). From Ogun and Lagos farms.'
  ),
  (
    'Watermelon', 'fruits', 'piece',
    2500.00, 3, 40, true, true, 11, 4,
    'Large ripe watermelons (~5–7kg each). Refreshing, great for juice bars.'
  ),
  (
    'Banana (Bunch)', 'fruits', 'bunch',
    1800.00, 3, 60, true, false, null, null,
    'Yellow ripe banana bunches (~14–16 fingers). Eaten fresh or used in smoothies.'
  );
