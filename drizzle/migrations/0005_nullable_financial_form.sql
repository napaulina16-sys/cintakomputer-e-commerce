CREATE FUNCTION public.save_order_financial_record(_order_id uuid,_values jsonb) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
BEGIN
 PERFORM public.save_order_financials(_order_id,_values->>'payment_status',(_values->>'actual_shipping')::numeric,(_values->>'other_costs')::numeric,_values->'items');
END; $$;
REVOKE EXECUTE ON FUNCTION public.save_order_financial_record(uuid,jsonb) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.save_order_financial_record(uuid,jsonb) TO authenticated;
COMMENT ON FUNCTION public.save_order_financials(uuid,text,numeric,numeric,jsonb) IS 'Internal atomic helper; browser uses save_order_financial_record to preserve nullable amounts.';