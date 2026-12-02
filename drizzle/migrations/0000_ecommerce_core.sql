CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, address, updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- user_roles
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE POLICY "Own or admin read profiles" ON public.profiles FOR SELECT TO authenticated
  USING ((select auth.uid()) = id OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Own update profile" ON public.profiles FOR UPDATE TO authenticated
  USING ((select auth.uid()) = id) WITH CHECK ((select auth.uid()) = id);
CREATE POLICY "Own or admin read roles" ON public.user_roles FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM public, anon, authenticated;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- products
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(trim(name)) > 0),
  description text NOT NULL DEFAULT '',
  price numeric(14,2) NOT NULL CHECK (price >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  category text NOT NULL,
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX products_category_idx ON public.products (category);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads products" ON public.products FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admin inserts products" ON public.products FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin updates products" ON public.products FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin deletes products" ON public.products FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- promo codes (only admins read directly; users validate through check_promo)
CREATE TABLE public.promo_codes (
  code text PRIMARY KEY,
  description text NOT NULL DEFAULT '',
  discount_type text NOT NULL CHECK (discount_type IN ('percent', 'fixed', 'free_shipping')),
  discount_value numeric(14,2) NOT NULL DEFAULT 0 CHECK (discount_value >= 0),
  min_spend numeric(14,2) NOT NULL DEFAULT 0,
  max_discount numeric(14,2),
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.promo_codes TO authenticated;
GRANT ALL ON public.promo_codes TO service_role;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin reads promos" ON public.promo_codes FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin inserts promos" ON public.promo_codes FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin updates promos" ON public.promo_codes FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin deletes promos" ON public.promo_codes FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

-- cart
CREATE TABLE public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);
CREATE INDEX cart_items_product_idx ON public.cart_items (product_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cart_items TO authenticated;
GRANT ALL ON public.cart_items TO service_role;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own cart select" ON public.cart_items FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Own cart insert" ON public.cart_items FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own cart update" ON public.cart_items FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Own cart delete" ON public.cart_items FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- orders
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'menunggu_pembayaran'
    CHECK (status IN ('menunggu_pembayaran', 'diproses', 'dikirim', 'selesai', 'dibatalkan')),
  recipient_name text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL,
  notes text NOT NULL DEFAULT '',
  courier text NOT NULL CHECK (courier IN ('reguler', 'ekspres', 'instan')),
  payment_method text NOT NULL CHECK (payment_method IN ('transfer_bank', 'ewallet', 'cod')),
  subtotal numeric(14,2) NOT NULL,
  discount numeric(14,2) NOT NULL DEFAULT 0,
  shipping_cost numeric(14,2) NOT NULL DEFAULT 0,
  total numeric(14,2) NOT NULL,
  promo_code text,
  tracking_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_created_idx ON public.orders (user_id, created_at DESC);
CREATE INDEX orders_created_idx ON public.orders (created_at DESC);
GRANT SELECT ON public.orders TO authenticated;
GRANT UPDATE (status, tracking_number, updated_at) ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own or admin read orders" ON public.orders FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admin updates orders" ON public.orders FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  price numeric(14,2) NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0)
);
CREATE INDEX order_items_order_idx ON public.order_items (order_id);
CREATE INDEX order_items_product_idx ON public.order_items (product_id);
GRANT SELECT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own or admin read order items" ON public.order_items FOR SELECT TO authenticated
  USING (order_id IN (SELECT id FROM public.orders));

-- restore stock when an order is cancelled
CREATE OR REPLACE FUNCTION public.restore_stock_on_cancel()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'dibatalkan' AND OLD.status <> 'dibatalkan' THEN
    UPDATE public.products p SET stock = p.stock + oi.quantity
    FROM public.order_items oi WHERE oi.order_id = NEW.id AND oi.product_id = p.id;
  END IF;
  IF OLD.status = 'dibatalkan' AND NEW.status <> 'dibatalkan' THEN
    RAISE EXCEPTION 'Pesanan yang dibatalkan tidak bisa diaktifkan kembali';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.restore_stock_on_cancel() FROM public, anon, authenticated;
CREATE TRIGGER orders_status_change BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.restore_stock_on_cancel();

-- pricing rules (shared by check_promo and place_order)
CREATE OR REPLACE FUNCTION public.shipping_cost_for(_courier text)
RETURNS numeric LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE _courier WHEN 'reguler' THEN 15000 WHEN 'ekspres' THEN 30000 WHEN 'instan' THEN 50000 END::numeric
$$;

CREATE OR REPLACE FUNCTION public.check_promo(_code text, _subtotal numeric, _courier text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v public.promo_codes%ROWTYPE;
  v_ship numeric := COALESCE(public.shipping_cost_for(_courier), 0);
  v_disc numeric := 0;
BEGIN
  IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Silakan masuk terlebih dahulu'; END IF;
  SELECT * INTO v FROM public.promo_codes WHERE upper(code) = upper(trim(_code));
  IF NOT FOUND OR NOT v.is_active THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Kode promo tidak ditemukan atau tidak aktif');
  END IF;
  IF v.expires_at IS NOT NULL AND v.expires_at < now() THEN
    RETURN jsonb_build_object('valid', false, 'message', 'Kode promo sudah kedaluwarsa');
  END IF;
  IF _subtotal < v.min_spend THEN
    RETURN jsonb_build_object('valid', false, 'message',
      'Minimal belanja Rp ' || to_char(v.min_spend, 'FM999G999G999') || ' untuk kode ini');
  END IF;
  IF v.discount_type = 'percent' THEN
    v_disc := round(_subtotal * v.discount_value / 100);
    IF v.max_discount IS NOT NULL THEN v_disc := LEAST(v_disc, v.max_discount); END IF;
  ELSIF v.discount_type = 'fixed' THEN
    v_disc := LEAST(v.discount_value, _subtotal);
  ELSE
    v_disc := v_ship;
  END IF;
  RETURN jsonb_build_object('valid', true, 'code', v.code, 'type', v.discount_type,
    'discount', v_disc, 'description', v.description, 'message', 'Kode promo berhasil dipakai');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.check_promo(text, numeric, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.check_promo(text, numeric, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.place_order(
  _recipient_name text, _phone text, _address text, _notes text,
  _courier text, _payment_method text, _promo_code text
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user uuid := auth.uid();
  v_item record;
  v_subtotal numeric := 0;
  v_ship numeric;
  v_disc numeric := 0;
  v_promo jsonb;
  v_order_id uuid;
  v_invoice text;
  v_count int := 0;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Silakan masuk terlebih dahulu'; END IF;
  IF length(trim(COALESCE(_recipient_name, ''))) = 0 THEN RAISE EXCEPTION 'Nama penerima wajib diisi'; END IF;
  IF trim(COALESCE(_phone, '')) !~ '^[0-9+ -]{8,16}$' THEN RAISE EXCEPTION 'Nomor HP tidak valid'; END IF;
  IF length(trim(COALESCE(_address, ''))) < 10 THEN RAISE EXCEPTION 'Alamat lengkap wajib diisi (min. 10 karakter)'; END IF;
  v_ship := public.shipping_cost_for(_courier);
  IF v_ship IS NULL THEN RAISE EXCEPTION 'Pilih layanan kurir'; END IF;
  IF _payment_method NOT IN ('transfer_bank', 'ewallet', 'cod') THEN RAISE EXCEPTION 'Pilih metode pembayaran'; END IF;

  FOR v_item IN
    SELECT ci.quantity, p.id, p.name, p.price, p.stock
    FROM public.cart_items ci JOIN public.products p ON p.id = ci.product_id
    WHERE ci.user_id = v_user FOR UPDATE OF p
  LOOP
    IF v_item.quantity > v_item.stock THEN
      RAISE EXCEPTION 'Stok "%" tidak cukup (tersisa %)', v_item.name, v_item.stock;
    END IF;
    v_subtotal := v_subtotal + v_item.price * v_item.quantity;
    v_count := v_count + 1;
  END LOOP;
  IF v_count = 0 THEN RAISE EXCEPTION 'Keranjang masih kosong'; END IF;

  IF _promo_code IS NOT NULL AND length(trim(_promo_code)) > 0 THEN
    v_promo := public.check_promo(_promo_code, v_subtotal, _courier);
    IF NOT (v_promo->>'valid')::boolean THEN RAISE EXCEPTION '%', v_promo->>'message'; END IF;
    v_disc := (v_promo->>'discount')::numeric;
  END IF;

  v_invoice := 'INV-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 6));
  INSERT INTO public.orders (invoice_number, user_id, recipient_name, phone, address, notes, courier,
    payment_method, subtotal, discount, shipping_cost, total, promo_code)
  VALUES (v_invoice, v_user, trim(_recipient_name), trim(_phone), trim(_address), COALESCE(trim(_notes), ''),
    _courier, _payment_method, v_subtotal, v_disc, v_ship, GREATEST(v_subtotal + v_ship - v_disc, 0),
    CASE WHEN v_promo IS NULL THEN NULL ELSE v_promo->>'code' END)
  RETURNING id INTO v_order_id;

  INSERT INTO public.order_items (order_id, product_id, product_name, price, quantity)
  SELECT v_order_id, p.id, p.name, p.price, ci.quantity
  FROM public.cart_items ci JOIN public.products p ON p.id = ci.product_id WHERE ci.user_id = v_user;

  UPDATE public.products p SET stock = p.stock - ci.quantity, updated_at = now()
  FROM public.cart_items ci WHERE ci.user_id = v_user AND ci.product_id = p.id;

  DELETE FROM public.cart_items WHERE user_id = v_user;
  RETURN jsonb_build_object('order_id', v_order_id, 'invoice_number', v_invoice);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.place_order(text, text, text, text, text, text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, text, text, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.cancel_my_order(_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.orders SET status = 'dibatalkan'
  WHERE id = _order_id AND user_id = (select auth.uid()) AND status = 'menunggu_pembayaran';
  IF NOT FOUND THEN RAISE EXCEPTION 'Pesanan tidak bisa dibatalkan'; END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.cancel_my_order(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cancel_my_order(uuid) TO authenticated;

-- seed
INSERT INTO public.products (name, description, price, stock, category, image_url) VALUES
 ('ASUS Vivobook 14 (Ryzen 5, 16GB, 512GB)', 'Laptop ringan 1,4 kg untuk kuliah dan kerja. Layar 14" FHD, baterai tahan hingga 8 jam.', 8499000, 15, 'Laptop', 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&q=80'),
 ('MacBook Air M2 13"', 'Chip Apple M2, RAM 8GB, SSD 256GB. Tipis, senyap tanpa kipas, layar Liquid Retina.', 15999000, 8, 'Laptop', 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&q=80'),
 ('PC Gaming Ryzen 7 + RTX 4060', 'Rakitan siap main: Ryzen 7 5700X, RTX 4060 8GB, RAM 16GB, SSD NVMe 1TB, casing RGB.', 17250000, 5, 'PC Rakitan', 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?w=800&q=80'),
 ('MSI GeForce RTX 4060 Ventus 2X 8GB', 'Kartu grafis hemat daya dengan DLSS 3, cocok untuk gaming 1080p rata kanan.', 5199000, 12, 'Komponen', 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&q=80'),
 ('Monitor 27" IPS 165Hz', 'Panel IPS QHD 2560x1440, 165Hz, 1ms, mendukung FreeSync. Warna akurat untuk desain dan game.', 3899000, 10, 'Monitor', 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800&q=80'),
 ('Keyboard Mekanikal TKL Hot-swap', 'Switch linear, keycap PBT, lampu RGB, koneksi USB-C dan Bluetooth.', 899000, 30, 'Aksesoris', 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800&q=80'),
 ('Mouse Gaming Wireless 26K DPI', 'Bobot 63 gram, sensor 26.000 DPI, baterai hingga 70 jam.', 649000, 40, 'Aksesoris', 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=800&q=80'),
 ('Headset Over-Ear Noise Cancelling', 'ANC aktif, baterai 30 jam, mikrofon jernih untuk rapat online.', 1299000, 20, 'Aksesoris', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80'),
 ('SSD NVMe 1TB Gen4', 'Kecepatan baca hingga 7.000 MB/s. Cocok untuk upgrade laptop dan PC.', 1349000, 25, 'Komponen', NULL),
 ('Router WiFi 6 AX3000', 'Dual-band, 4 antena, jangkauan luas untuk rumah dan kantor kecil.', 1099000, 0, 'Jaringan', NULL);

INSERT INTO public.promo_codes (code, description, discount_type, discount_value, min_spend, max_discount, expires_at) VALUES
 ('HEMAT10', 'Diskon 10% maks. Rp 500.000, min. belanja Rp 1.000.000', 'percent', 10, 1000000, 500000, NULL),
 ('POTONG50K', 'Potongan Rp 50.000, min. belanja Rp 500.000', 'fixed', 50000, 500000, NULL, NULL),
 ('GRATISONGKIR', 'Gratis ongkir semua kurir, min. belanja Rp 300.000', 'free_shipping', 0, 300000, NULL, NULL),
 ('LAMA2025', 'Promo lama (sudah kedaluwarsa)', 'fixed', 100000, 0, NULL, '2025-12-31');