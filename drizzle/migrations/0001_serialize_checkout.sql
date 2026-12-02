ALTER TABLE public.orders ADD CONSTRAINT orders_user_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id);
ALTER TABLE public.cart_items ADD CONSTRAINT cart_user_profile_fk FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

CREATE OR REPLACE FUNCTION public.lock_cart_changes() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid;
BEGIN
  IF TG_OP = 'DELETE' THEN v_user := OLD.user_id; ELSE v_user := NEW.user_id; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.lock_cart_changes() FROM public, anon, authenticated;
CREATE TRIGGER cart_changes_serialized BEFORE INSERT OR UPDATE OR DELETE ON public.cart_items FOR EACH ROW EXECUTE FUNCTION public.lock_cart_changes();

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
 v_count integer := 0;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'Silakan masuk terlebih dahulu'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
 IF length(trim(COALESCE(_recipient_name, ''))) = 0 THEN RAISE EXCEPTION 'Nama penerima wajib diisi'; END IF;
 IF trim(COALESCE(_phone, '')) !~ '^[0-9+ -]{8,16}$' THEN RAISE EXCEPTION 'Nomor HP tidak valid'; END IF;
 IF length(trim(COALESCE(_address, ''))) < 10 THEN RAISE EXCEPTION 'Alamat lengkap wajib diisi (min. 10 karakter)'; END IF;
 v_ship := public.shipping_cost_for(_courier);
 IF v_ship IS NULL THEN RAISE EXCEPTION 'Pilih layanan kurir'; END IF;
 IF COALESCE(_payment_method, '') NOT IN ('transfer_bank', 'ewallet', 'cod') THEN RAISE EXCEPTION 'Pilih metode pembayaran'; END IF;
 FOR v_item IN
  SELECT ci.quantity, p.id, p.name, p.price, p.stock
  FROM public.cart_items ci JOIN public.products p ON p.id = ci.product_id
  WHERE ci.user_id = v_user ORDER BY p.id FOR UPDATE OF p
 LOOP
  IF v_item.quantity > v_item.stock THEN RAISE EXCEPTION 'Stok "%" tidak cukup (tersisa %)', v_item.name, v_item.stock; END IF;
  v_subtotal := v_subtotal + v_item.price * v_item.quantity;
  v_count := v_count + 1;
 END LOOP;
 IF v_count = 0 THEN RAISE EXCEPTION 'Keranjang masih kosong'; END IF;
 IF _promo_code IS NOT NULL AND length(trim(_promo_code)) > 0 THEN
  v_promo := public.check_promo(_promo_code, v_subtotal, _courier);
  IF NOT (v_promo->>'valid')::boolean THEN RAISE EXCEPTION '%', v_promo->>'message'; END IF;
  v_disc := (v_promo->>'discount')::numeric;
 END IF;
 v_invoice := 'INV-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 10));
 INSERT INTO public.orders (invoice_number, user_id, recipient_name, phone, address, notes, courier,
  payment_method, subtotal, discount, shipping_cost, total, promo_code)
 VALUES (v_invoice, v_user, trim(_recipient_name), trim(_phone), trim(_address), COALESCE(trim(_notes), ''),
  _courier, _payment_method, v_subtotal, v_disc, v_ship, GREATEST(v_subtotal + v_ship - v_disc, 0),
  CASE WHEN v_promo IS NULL THEN NULL ELSE v_promo->>'code' END)
 RETURNING id INTO v_order_id;
 INSERT INTO public.order_items (order_id, product_id, product_name, price, quantity)
 SELECT v_order_id, p.id, p.name, p.price, ci.quantity FROM public.cart_items ci
 JOIN public.products p ON p.id = ci.product_id WHERE ci.user_id = v_user;
 UPDATE public.products p SET stock = p.stock - ci.quantity, updated_at = now()
 FROM public.cart_items ci WHERE ci.user_id = v_user AND ci.product_id = p.id;
 DELETE FROM public.cart_items WHERE user_id = v_user;
 RETURN jsonb_build_object('order_id', v_order_id, 'invoice_number', v_invoice);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.place_order(text,text,text,text,text,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.place_order(text,text,text,text,text,text,text) TO authenticated;