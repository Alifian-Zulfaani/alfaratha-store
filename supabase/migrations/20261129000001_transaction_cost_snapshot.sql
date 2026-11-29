-- Cost Price Snapshot on Transaction Items for Historical Gross Profit Accuracy

alter table public.transaction_items
  add column if not exists cost_price integer not null default 0 check (cost_price >= 0);

-- Backfill existing historical items from current variant cost_price
update public.transaction_items ti
set cost_price = pv.cost_price
from public.product_variants pv
where ti.variant_id = pv.id
  and ti.cost_price = 0;

-- Update atomic POS checkout RPC to snapshot pv.cost_price at sale time
create or replace function public.process_pos_checkout(
  p_customer_name text,
  p_customer_phone text,
  p_pricing_mode text,
  p_payment_method text,
  p_cash_received integer,
  p_notes text,
  p_items jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_staff_id uuid;
  v_cashier_name text;
  v_invoice_number text;
  v_trx_id uuid;
  v_now timestamptz := now();
  v_subtotal integer := 0;
  v_total_qty integer := 0;
  v_discount_rate numeric := 0;
  v_discount integer := 0;
  v_total integer := 0;
  v_cash_received integer;
  v_change_amount integer := 0;
  v_customer_name text;
  v_notes text;
  v_item record;
  v_items_snapshot jsonb := '[]'::jsonb;
begin
  -- Verify authenticated active staff
  select sp.id, sp.name
  into v_staff_id, v_cashier_name
  from public.staff_profiles sp
  where sp.id = (select auth.uid());

  if v_staff_id is null then
    raise exception 'Sesi staff tidak valid atau akses ditolak.';
  end if;

  if p_pricing_mode not in ('eceran', 'jamaah') then
    raise exception 'Mode harga tidak valid.';
  end if;

  if p_payment_method not in ('cash', 'qris', 'transfer', 'edc') then
    raise exception 'Metode pembayaran tidak valid.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Keranjang belanja masih kosong.';
  end if;

  -- First pass: Lock rows in deterministic variant_id order to avoid deadlocks and validate stock
  for v_item in
    with req as (
      select
        (el->>'product_id')::text as product_id,
        (el->>'variant_id')::text as variant_id,
        sum((el->>'quantity')::integer)::integer as req_qty
      from jsonb_array_elements(p_items) as el
      group by 1, 2
    )
    select
      req.product_id,
      req.variant_id,
      req.req_qty,
      pv.sku,
      pv.label as variant_label,
      pv.price as unit_price,
      pv.cost_price as unit_cost_price,
      pv.stock as current_stock,
      pr.name as product_name
    from req
    join public.product_variants pv on pv.id = req.variant_id and pv.product_id = req.product_id
    join public.products pr on pr.id = pv.product_id
    order by pv.id asc
    for update of pv
  loop
    if v_item.req_qty is null or v_item.req_qty <= 0 then
      raise exception 'Jumlah pembelian untuk "%" tidak valid.', v_item.product_name;
    end if;

    if v_item.current_stock < v_item.req_qty then
      raise exception 'Stok "% (%)" tidak mencukupi. Tersisa % unit.',
        v_item.product_name, v_item.variant_label, v_item.current_stock;
    end if;

    v_subtotal := v_subtotal + (v_item.unit_price * v_item.req_qty);
    v_total_qty := v_total_qty + v_item.req_qty;
  end loop;

  if v_total_qty = 0 then
    raise exception 'Produk tidak ditemukan di database.';
  end if;

  -- Consistent discount rules: Jamaah -15% (or -20% for >= 20 units)
  if p_pricing_mode = 'jamaah' and v_total_qty >= 1 then
    if v_total_qty >= 20 then
      v_discount_rate := 0.20;
    else
      v_discount_rate := 0.15;
    end if;
    v_discount := round(v_subtotal * v_discount_rate)::integer;
  end if;

  v_total := greatest(0, v_subtotal - v_discount);

  if p_payment_method = 'cash' then
    if coalesce(p_cash_received, 0) < v_total then
      raise exception 'Uang tunai diterima kurang dari total tagihan.';
    end if;
    v_cash_received := p_cash_received;
    v_change_amount := greatest(0, v_cash_received - v_total);
  else
    v_cash_received := v_total;
    v_change_amount := 0;
  end if;

  v_invoice_number := 'TRX-' || extract(year from v_now)::integer::text || '-' || lpad(nextval('public.pos_invoice_seq')::text, 4, '0');
  v_customer_name := coalesce(nullif(btrim(p_customer_name), ''), 'Pelanggan Walk-In');
  v_notes := nullif(btrim(coalesce(p_notes, '')), '');

  insert into public.transactions (
    invoice_number, created_at, cashier_id, cashier_name,
    customer_name, customer_phone, pricing_mode,
    subtotal, discount, total, payment_method, cash_received, change_amount, notes
  )
  values (
    v_invoice_number, v_now, v_staff_id, v_cashier_name,
    v_customer_name, nullif(btrim(coalesce(p_customer_phone, '')), ''), p_pricing_mode,
    v_subtotal, v_discount, v_total, p_payment_method, v_cash_received, v_change_amount, v_notes
  )
  returning id into v_trx_id;

  -- Second pass: Apply stock deduction, transaction items with cost snapshot, and stock logs
  for v_item in
    with req as (
      select
        (el->>'product_id')::text as product_id,
        (el->>'variant_id')::text as variant_id,
        sum((el->>'quantity')::integer)::integer as req_qty
      from jsonb_array_elements(p_items) as el
      group by 1, 2
    )
    select
      req.product_id,
      req.variant_id,
      req.req_qty,
      pv.sku,
      pv.label as variant_label,
      pv.price as unit_price,
      pv.cost_price as unit_cost_price,
      pv.stock as stock_before,
      (pv.stock - req.req_qty) as stock_after,
      pr.name as product_name
    from req
    join public.product_variants pv on pv.id = req.variant_id and pv.product_id = req.product_id
    join public.products pr on pr.id = pv.product_id
    order by pv.id asc
  loop
    update public.product_variants
    set stock = v_item.stock_after,
        updated_at = v_now
    where id = v_item.variant_id;

    insert into public.transaction_items (
      transaction_id, product_id, variant_id, sku,
      product_name, variant_label, unit_price, cost_price, quantity, line_total
    )
    values (
      v_trx_id, v_item.product_id, v_item.variant_id, v_item.sku,
      v_item.product_name, v_item.variant_label, v_item.unit_price, v_item.unit_cost_price, v_item.req_qty,
      v_item.unit_price * v_item.req_qty
    );

    insert into public.stock_logs (
      created_at, product_id, variant_id, sku,
      product_name, variant_label, type, delta,
      stock_before, stock_after, reason, staff_id, staff_name
    )
    values (
      v_now, v_item.product_id, v_item.variant_id, v_item.sku,
      v_item.product_name, v_item.variant_label, 'penjualan', -v_item.req_qty,
      v_item.stock_before, v_item.stock_after, 'Penjualan POS #' || v_invoice_number,
      v_staff_id, v_cashier_name
    );

    v_items_snapshot := v_items_snapshot || jsonb_build_object(
      'productId', v_item.product_id,
      'variantId', v_item.variant_id,
      'sku', v_item.sku,
      'productName', v_item.product_name,
      'variantLabel', v_item.variant_label,
      'unitPrice', v_item.unit_price,
      'costPrice', v_item.unit_cost_price,
      'quantity', v_item.req_qty,
      'lineTotal', v_item.unit_price * v_item.req_qty
    );
  end loop;

  return jsonb_build_object(
    'id', v_trx_id::text,
    'invoiceNumber', v_invoice_number,
    'timestamp', v_now,
    'cashierName', v_cashier_name,
    'customerName', v_customer_name,
    'customerPhone', nullif(btrim(coalesce(p_customer_phone, '')), ''),
    'pricingMode', p_pricing_mode,
    'items', v_items_snapshot,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'total', v_total,
    'paymentMethod', p_payment_method,
    'cashReceived', v_cash_received,
    'changeAmount', v_change_amount,
    'notes', v_notes
  );
end;
$$;
