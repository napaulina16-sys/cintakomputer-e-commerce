CREATE FUNCTION public.save_order_financials(_order_id uuid,_payment_status text,_actual_shipping numeric,_other_costs numeric,_items jsonb) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE v_item jsonb;
BEGIN
 IF NOT coalesce((SELECT public.has_role((SELECT auth.uid()),'admin')),false) THEN RAISE EXCEPTION 'Akses khusus Admin' USING ERRCODE='42501'; END IF;
 IF jsonb_typeof(_items)<>'array' OR jsonb_array_length(_items)>1000 THEN RAISE EXCEPTION 'Rincian tidak valid'; END IF;
 UPDATE public.order_financials SET payment_status=_payment_status,actual_shipping=_actual_shipping,other_costs=_other_costs,updated_at=now() WHERE order_id=_order_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Pesanan tidak ditemukan'; END IF;
 FOR v_item IN SELECT * FROM jsonb_array_elements(_items) LOOP
  IF NOT EXISTS(SELECT 1 FROM public.order_items WHERE id=(v_item->>'id')::uuid AND order_id=_order_id) THEN RAISE EXCEPTION 'Barang bukan milik pesanan'; END IF;
  UPDATE public.order_item_financials SET unit_cost=(v_item->>'unit_cost')::numeric,updated_at=now() WHERE order_item_id=(v_item->>'id')::uuid;
 END LOOP;
END; $$;
REVOKE EXECUTE ON FUNCTION public.save_order_financials(uuid,text,numeric,numeric,jsonb) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.save_order_financials(uuid,text,numeric,numeric,jsonb) TO authenticated;