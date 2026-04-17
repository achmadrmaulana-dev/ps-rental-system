
/*
  # Seed Default Master Data

  Inserts default data for:
  - PS Units (4 units PS4, 2 units PS5)
  - Rental Rates (hourly and packages)
  - Menu Items (food, drinks, accessories)
  - Sample Promotions
*/

-- Default PS Units
INSERT INTO ps_units (unit_name, unit_code, ps_type, status) VALUES
  ('PlayStation 4 - Unit 1', 'PS4-01', 'PS4', 'available'),
  ('PlayStation 4 - Unit 2', 'PS4-02', 'PS4', 'available'),
  ('PlayStation 4 - Unit 3', 'PS4-03', 'PS4', 'available'),
  ('PlayStation 4 - Unit 4', 'PS4-04', 'PS4', 'available'),
  ('PlayStation 5 - Unit 1', 'PS5-01', 'PS5', 'available'),
  ('PlayStation 5 - Unit 2', 'PS5-02', 'PS5', 'available'),
  ('PlayStation 3 - Unit 1', 'PS3-01', 'PS3', 'available')
ON CONFLICT (unit_code) DO NOTHING;

-- Default Rental Rates
INSERT INTO rental_rates (rate_name, rate_type, ps_type, price_per_hour, package_duration_minutes, package_price) VALUES
  ('PS3 Per Jam', 'hourly', 'PS3', 5000, 0, 0),
  ('PS4 Per Jam', 'hourly', 'PS4', 8000, 0, 0),
  ('PS5 Per Jam', 'hourly', 'PS5', 12000, 0, 0),
  ('PS4 Paket 2 Jam', 'package', 'PS4', 0, 120, 14000),
  ('PS4 Paket 3 Jam', 'package', 'PS4', 0, 180, 20000),
  ('PS5 Paket 2 Jam', 'package', 'PS5', 0, 120, 20000),
  ('PS5 Paket 3 Jam', 'package', 'PS5', 0, 180, 30000)
ON CONFLICT DO NOTHING;

-- Default Menu Items
INSERT INTO menu_items (name, category, price, cost_price, stock, min_stock, unit) VALUES
  ('Aqua Botol', 'drink', 3000, 2000, 50, 10, 'botol'),
  ('Teh Botol', 'drink', 5000, 3500, 30, 10, 'botol'),
  ('Pocari Sweat', 'drink', 7000, 5000, 20, 5, 'kaleng'),
  ('Coca Cola', 'drink', 7000, 5000, 20, 5, 'kaleng'),
  ('Kopi Sachet', 'drink', 3000, 1500, 50, 10, 'sachet'),
  ('Indomie Goreng', 'food', 5000, 3000, 30, 5, 'bungkus'),
  ('Indomie Rebus', 'food', 5000, 3000, 30, 5, 'bungkus'),
  ('Roti Tawar', 'food', 5000, 3500, 20, 5, 'bungkus'),
  ('Keripik Singkong', 'food', 5000, 3000, 30, 5, 'bungkus'),
  ('Chiki Balls', 'food', 3000, 2000, 30, 10, 'bungkus'),
  ('Permen', 'food', 500, 300, 100, 20, 'biji'),
  ('Coklat Silverqueen', 'food', 12000, 9000, 20, 5, 'batang'),
  ('Stik PS Sewa', 'accessory', 5000, 0, 10, 2, 'unit'),
  ('Headset Sewa', 'accessory', 5000, 0, 5, 1, 'unit'),
  ('Rokok Sampoerna', 'other', 25000, 22000, 20, 5, 'bungkus')
ON CONFLICT DO NOTHING;

-- Default Inventory Items
INSERT INTO inventory_items (name, category, unit, stock, min_stock, buy_price, sell_price) VALUES
  ('Token Listrik', 'utilities', 'bulan', 3, 1, 200000, 0),
  ('Kabel HDMI', 'equipment', 'pcs', 5, 2, 50000, 0),
  ('Stik PS4 Original', 'equipment', 'pcs', 8, 3, 350000, 0),
  ('Stik PS5 Original', 'equipment', 'pcs', 4, 2, 900000, 0),
  ('Thermal Paper Roll', 'supplies', 'roll', 10, 3, 8000, 0),
  ('Sabun Cuci Piring', 'supplies', 'botol', 2, 1, 15000, 0)
ON CONFLICT DO NOTHING;

-- Default Promotion
INSERT INTO promotions (promo_name, promo_code, discount_type, discount_value, min_transaction, is_active) VALUES
  ('Diskon Member 10%', 'MEMBER10', 'percentage', 10, 10000, true),
  ('Diskon Weekend 5%', 'WEEKEND5', 'percentage', 5, 20000, true),
  ('Potongan 5000', 'HEMAT5K', 'fixed', 5000, 25000, true)
ON CONFLICT (promo_code) DO NOTHING;
