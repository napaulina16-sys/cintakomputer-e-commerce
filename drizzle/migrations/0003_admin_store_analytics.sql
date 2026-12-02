CREATE TABLE public.product_financials (
 product_id uuid PRIMARY KEY REFERENCES public.products(id) ON DELETE CASCADE,
 unit_cost numeric CHECK (unit_cost >= 0), updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.product_financials TO authenticated;
GRANT ALL ON public.product_financials TO service_role;
ALTER TABLE public.product_financials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin product financials" ON public.product_financials FOR ALL TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE TABLE public.order_financials (
 order_id uuid PRIMARY KEY REFERENCES public.orders(id) ON DELETE CASCADE,
 payment_status text NOT NULL DEFAULT 'unknown' CHECK (payment_status IN ('unknown','pending','paid','refunded')),
 actual_shipping numeric CHECK (actual_shipping >= 0), other_costs numeric CHECK (other_costs >= 0),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.order_financials TO authenticated;
GRANT ALL ON public.order_financials TO service_role;
ALTER TABLE public.order_financials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin order financials" ON public.order_financials FOR ALL TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE TABLE public.order_item_financials (
 order_item_id uuid PRIMARY KEY REFERENCES public.order_items(id) ON DELETE CASCADE,
 unit_cost numeric CHECK (unit_cost >= 0), category_snapshot text NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.order_item_financials TO authenticated;
GRANT ALL ON public.order_item_financials TO service_role;
ALTER TABLE public.order_item_financials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin item financials" ON public.order_item_financials FOR ALL TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin'))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()),'admin')));
INSERT INTO public.product_financials(product_id) SELECT id FROM public.products;
INSERT INTO public.order_financials(order_id) SELECT id FROM public.orders;
INSERT INTO public.order_item_financials(order_item_id,category_snapshot) SELECT i.id,coalesce(p.category,'Tidak diketahui') FROM public.order_items i LEFT JOIN public.products p ON p.id=i.product_id;
CREATE FUNCTION public.snapshot_order_financials() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_TABLE_NAME='orders' THEN
  INSERT INTO public.order_financials(order_id,payment_status) VALUES(NEW.id,'pending');
 ELSE
  INSERT INTO public.order_item_financials(order_item_id,unit_cost,category_snapshot)
  SELECT NEW.id,f.unit_cost,p.category FROM public.products p LEFT JOIN public.product_financials f ON f.product_id=p.id WHERE p.id=NEW.product_id;
 END IF;
 RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.snapshot_order_financials() FROM public,anon,authenticated;
CREATE TRIGGER snapshot_order_financials AFTER INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.snapshot_order_financials();
CREATE TRIGGER snapshot_item_financials AFTER INSERT ON public.order_items FOR EACH ROW EXECUTE FUNCTION public.snapshot_order_financials();
CREATE TABLE public.store_visits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), visitor_id uuid NOT NULL, user_id uuid,
 visited_at timestamptz NOT NULL DEFAULT now(), visit_day date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Makassar')::date,
 slot bigint NOT NULL DEFAULT floor(extract(epoch FROM now())/1800), UNIQUE(visitor_id,slot)
);
GRANT SELECT ON public.store_visits TO authenticated;
GRANT ALL ON public.store_visits TO service_role;
ALTER TABLE public.store_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin reads visits" ON public.store_visits FOR SELECT TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()),'admin')));
CREATE INDEX store_visits_day_idx ON public.store_visits(visit_day,visitor_id);
CREATE INDEX store_visits_user_idx ON public.store_visits(user_id);
CREATE FUNCTION public.record_store_visit(_visitor_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF _visitor_id IS NULL THEN RETURN; END IF;
 IF (SELECT count(*) FROM public.store_visits WHERE visitor_id=_visitor_id AND visit_day=(now() AT TIME ZONE 'Asia/Makassar')::date)>=48 THEN RETURN; END IF;
 INSERT INTO public.store_visits(visitor_id,user_id) VALUES(_visitor_id,(SELECT auth.uid())) ON CONFLICT(visitor_id,slot) DO UPDATE SET user_id=coalesce(store_visits.user_id,excluded.user_id);
END; $$;
REVOKE EXECUTE ON FUNCTION public.record_store_visit(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.record_store_visit(uuid) TO anon,authenticated;
CREATE FUNCTION public.admin_analytics(_days integer) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=public AS $$
DECLARE v_start timestamptz;
BEGIN
 IF NOT coalesce((SELECT public.has_role((SELECT auth.uid()),'admin')),false) THEN RAISE EXCEPTION 'Akses khusus Admin' USING ERRCODE='42501'; END IF;
 IF _days NOT IN (7,30,90,365) THEN RAISE EXCEPTION 'Rentang tidak valid'; END IF;
 v_start:=(((now() AT TIME ZONE 'Asia/Makassar')::date-(_days-1))::timestamp AT TIME ZONE 'Asia/Makassar');
 RETURN jsonb_build_object(
 'today',(now() AT TIME ZONE 'Asia/Makassar')::date,
 'products',coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'category',p.category,'stock',p.stock,'unit_cost',f.unit_cost) ORDER BY p.name) FROM public.products p LEFT JOIN public.product_financials f ON f.product_id=p.id),'[]'::jsonb),
 'orders',coalesce((SELECT jsonb_agg(jsonb_build_object('id',o.id,'invoice',o.invoice_number,'day',(o.created_at AT TIME ZONE 'Asia/Makassar')::date,'status',o.status,'payment_method',o.payment_method,'subtotal',o.subtotal,'total',o.total,'payment_status',coalesce(f.payment_status,'unknown'),'actual_shipping',f.actual_shipping,'other_costs',f.other_costs,'items',coalesce((SELECT jsonb_agg(jsonb_build_object('id',i.id,'product_id',i.product_id,'name',i.product_name,'quantity',i.quantity,'price',i.price,'unit_cost',x.unit_cost,'category',coalesce(x.category_snapshot,'Tidak diketahui'))) FROM public.order_items i LEFT JOIN public.order_item_financials x ON x.order_item_id=i.id WHERE i.order_id=o.id),'[]'::jsonb)) ORDER BY o.created_at DESC) FROM public.orders o LEFT JOIN public.order_financials f ON f.order_id=o.id WHERE o.created_at>=v_start),'[]'::jsonb),
 'visits',coalesce((SELECT jsonb_agg(to_jsonb(v) ORDER BY day) FROM (SELECT visit_day AS day,count(*) AS total,count(DISTINCT visitor_id) AS unique_visitors,count(DISTINCT user_id) AS logged_in FROM public.store_visits WHERE visited_at>=v_start GROUP BY visit_day) v),'[]'::jsonb)
 );
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_analytics(integer) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.admin_analytics(integer) TO authenticated;
