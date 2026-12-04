-- Priority 2 Migration:
-- 1. Fix process_pos_checkout transactions column name (`cashier_id`) & left-join missing variant validation.
-- 2. Add transaction void metadata (`status`, `voided_at`, `voided_by`, `voided_by_name`, `void_reason`) & atomic `void_pos_transaction` RPC (Supervisor only).
-- 3. Add historical `cost_price` & `category` snapshots to `stock_logs` and `category` snapshot to `transaction_items` + backfill.
-- 4. Add atomic `update_product_with_variant` RPC (Admin Gudang & Supervisor, Supervisor-only cost_price).
-- 5. Add generic `set_updated_at_timestamp` triggers & ensure all tables sit cleanly in `supabase_realtime`.

-- ==========================================
-- 1. SCHEMA ADDITIONS & BACKFILLS
-- ==========================================
alter table public.transactions
  add column if not exists status text not null default 'completed'
    check (status in ('completed', 'voided')),
  add column if not exists voided_at timestamptz,
  add column if not exists voided_by uuid references public.staff_profiles(id) on delete set null,
  add column if not exists voided_by_name text,
  add column if not exists void_reason text;

create index if not exists transactions_status_created_idx
  on public.transactions (status, created_at desc);

alter table public.transaction_items
  add column if not exists category text;

update public.transaction_items ti
set category = pr.category
from public.products pr
where ti.product_id = pr.id
  and ti.category is null;

alter table public.stock_logs
  add column if not exists cost_price integer not null default 0
    check (cost_price >= 0),
  add column if not exists category text;

update public.stock_logs sl
set cost_price = pv.cost_price
from public.product_variants pv
where sl.variant_id = pv.id
  and sl.cost_price = 0;

update public.stock_logs sl
set category = pr.category
from public.products pr
where sl.product_id = pr.id
  and sl.category is null;

-- ==========================================
-- 2. UPDATED_AT TRIGGERS
-- ==========================================
create or replace function public.set_updated_at_timestamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at_timestamp();

create or replace trigger trg_product_variants_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at_timestamp();

create or replace trigger trg_staff_profiles_updated_at
  before update on public.staff_profiles
  for each row execute function public.set_updated_at_timestamp();

create or replace trigger trg_package_bundles_updated_at
  before update on public.package_bundles
  for each row execute function public.set_updated_at_timestamp();

create or replace trigger trg_testimonials_updated_at
  before update on public.testimonials
  for each row execute function public.set_updated_at_timestamp();

create or replace trigger trg_faqs_updated_at
  before update on public.faqs
  for each row execute function public.set_updated_at_timestamp();

create or replace trigger trg_site_contents_updated_at
  before update on public.site_contents
  for each row execute function public.set_updated_at_timestamp();

-- ==========================================
-- 3. PROCESS POS CHECKOUT (FIXED `cashier_id` + ITEM SNAPSHOTS)
-- ==========================================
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
security definer
set search_path = ''
as $$
declare
  v_staff_id uuid;
  v_cashier_name text;
  v_staff_role text;
  v_invoice_number text;
  v_trx_id uuid;
  v_now timestamptz := now();
  v_subtotal integer := 0;
  v_total_qty integer := 0;
  v_eligible_qty integer := 0;
  v_eligible_subtotal integer := 0;
  v_discount_rate numeric := 0;
  v_discount integer := 0;
  v_total integer := 0;
  v_cash_received integer;
  v_change_amount integer := 0;
  v_customer_name text;
  v_notes text;
  v_missing_variant_id text;
  v_expected_groups integer := 0;
  v_locked_groups integer := 0;
  v_item record;
  v_items_snapshot jsonb := '[]'::jsonb;
begin
  select sp.id, sp.name, sp.role
  into v_staff_id, v_cashier_name, v_staff_role
  from public.staff_profiles sp
  where sp.id = (select auth.uid());

  if v_staff_id is null or v_staff_role not in ('Kasir', 'Admin Gudang', 'Supervisor') then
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

  -- Pre-validate that every requested (product_id, variant_id) exists before locking
  select
    count(distinct coalesce(el->>'product_id', '') || '::' || coalesce(el->>'variant_id', ''))::integer,
    max(case when pv.id is null or pr.id is null then coalesce(el->>'variant_id', 'unknown') else null end)
  into v_expected_groups, v_missing_variant_id
  from jsonb_array_elements(p_items) as el
  left join public.product_variants pv
    on pv.id = (el->>'variant_id')::text
   and pv.product_id = (el->>'product_id')::text
  left join public.products pr
    on pr.id = pv.product_id;

  if v_missing_variant_id is not null then
    raise exception 'Varian produk "%" tidak ditemukan di database.', v_missing_variant_id;
  end if;

  -- Pass 1: Lock existing variants deterministically (INNER JOIN required with FOR UPDATE OF pv)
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
      pv.cost_price as cost_price,
      pv.is_grosir_fixed as is_grosir_fixed,
      pv.stock as current_stock,
      pr.name as product_name,
      pr.category as product_category
    from req
    join public.product_variants pv on pv.id = req.variant_id and pv.product_id = req.product_id
    join public.products pr on pr.id = pv.product_id
    order by pv.id asc
    for update of pv
  loop
    v_locked_groups := v_locked_groups + 1;

    if v_item.req_qty is null or v_item.req_qty <= 0 then
      raise exception 'Jumlah pembelian untuk "%" tidak valid.', v_item.product_name;
    end if;

    if v_item.current_stock < v_item.req_qty then
      raise exception 'Stok "% (%)" tidak mencukupi. Tersisa % unit.',
        v_item.product_name, v_item.variant_label, v_item.current_stock;
    end if;

    v_subtotal := v_subtotal + (v_item.unit_price * v_item.req_qty);
    v_total_qty := v_total_qty + v_item.req_qty;

    if not coalesce(v_item.is_grosir_fixed, false) then
      v_eligible_subtotal := v_eligible_subtotal + (v_item.unit_price * v_item.req_qty);
      v_eligible_qty := v_eligible_qty + v_item.req_qty;
    end if;
  end loop;

  if v_total_qty = 0 or v_locked_groups <> v_expected_groups then
    raise exception 'Sebagian varian produk di keranjang tidak lagi ditemukan di database.';
  end if;

  if p_pricing_mode = 'jamaah' and v_eligible_qty >= 20 then
    v_discount_rate := 0.20;
    v_discount := round(v_eligible_subtotal * v_discount_rate)::integer;
  end if;

  v_total := greatest(0, v_subtotal - v_discount);
  v_cash_received := case
    when p_payment_method = 'cash' then coalesce(p_cash_received, 0)
    else v_total
  end;

  if p_payment_method = 'cash' and v_cash_received < v_total then
    raise exception 'Uang tunai diterima kurang dari total tagihan (Kurang Rp %).', (v_total - v_cash_received);
  end if;

  if p_payment_method = 'cash' then
    v_change_amount := greatest(0, v_cash_received - v_total);
  end if;

  v_customer_name := coalesce(nullif(btrim(coalesce(p_customer_name, '')), ''), 'Pelanggan Walk-In');
  v_notes := nullif(btrim(coalesce(p_notes, '')), '');
  v_invoice_number := 'INV-' || to_char(v_now at time zone 'Asia/Jakarta', 'YYMMDD') || '-' ||
    lpad((floor(random() * 900) + 100)::text, 3, '0') ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 2));

  insert into public.transactions (
    invoice_number, created_at, cashier_id, cashier_name, customer_name, customer_phone,
    pricing_mode, subtotal, discount, total, payment_method, cash_received, change_amount, notes, status
  )
  values (
    v_invoice_number, v_now, v_staff_id, v_cashier_name, v_customer_name,
    nullif(btrim(coalesce(p_customer_phone, '')), ''),
    p_pricing_mode, v_subtotal, v_discount, v_total, p_payment_method, v_cash_received, v_change_amount, v_notes, 'completed'
  )
  returning id into v_trx_id;

  -- Pass 2: Deduct stock, insert line items + category + cost_price snapshot, insert stock logs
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
      pv.cost_price as cost_price,
      pv.stock as stock_before,
      pr.name as product_name,
      pr.category as product_category
    from req
    join public.product_variants pv on pv.id = req.variant_id and pv.product_id = req.product_id
    join public.products pr on pr.id = pv.product_id
    order by pv.id asc
  loop
    update public.product_variants
    set stock = stock - v_item.req_qty,
        updated_at = v_now
    where id = v_item.variant_id;

    insert into public.transaction_items (
      transaction_id, product_id, variant_id, sku, product_name, variant_label,
      category, unit_price, cost_price, quantity, line_total
    )
    values (
      v_trx_id, v_item.product_id, v_item.variant_id, v_item.sku, v_item.product_name, v_item.variant_label,
      v_item.product_category, v_item.unit_price, v_item.cost_price, v_item.req_qty, (v_item.unit_price * v_item.req_qty)
    );

    insert into public.stock_logs (
      created_at, product_id, variant_id, sku, product_name, variant_label,
      category, cost_price, type, delta, stock_before, stock_after, reason, staff_id, staff_name
    )
    values (
      v_now, v_item.product_id, v_item.variant_id, v_item.sku, v_item.product_name, v_item.variant_label,
      v_item.product_category, v_item.cost_price, 'penjualan', -v_item.req_qty, v_item.stock_before,
      (v_item.stock_before - v_item.req_qty), 'Penjualan POS (' || v_invoice_number || ')', v_staff_id, v_cashier_name
    );

    v_items_snapshot := v_items_snapshot || jsonb_build_object(
      'productId', v_item.product_id,
      'variantId', v_item.variant_id,
      'sku', v_item.sku,
      'productName', v_item.product_name,
      'variantLabel', v_item.variant_label,
      'category', v_item.product_category,
      'unitPrice', v_item.unit_price,
      'costPrice', case when v_staff_role = 'Supervisor' then v_item.cost_price else 0 end,
      'quantity', v_item.req_qty,
      'lineTotal', (v_item.unit_price * v_item.req_qty)
    );
  end loop;

  return jsonb_build_object(
    'id', v_trx_id::text,
    'invoiceNumber', v_invoice_number,
    'timestamp', v_now,
    'cashierId', v_staff_id::text,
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
    'notes', v_notes,
    'status', 'completed'
  );
end;
$$;

-- ==========================================
-- 4. VOID POS TRANSACTION RPC (SUPERVISOR ONLY)
-- ==========================================
create or replace function public.void_pos_transaction(
  p_transaction_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staff_id uuid;
  v_staff_name text;
  v_staff_role text;
  v_trx record;
  v_item record;
  v_clean_reason text;
  v_now timestamptz := now();
  v_current_stock integer;
  v_variant_cost integer;
  v_product_cat text;
begin
  select sp.id, sp.name, sp.role
  into v_staff_id, v_staff_name, v_staff_role
  from public.staff_profiles sp
  where sp.id = (select auth.uid());

  if v_staff_id is null or v_staff_role <> 'Supervisor' then
    raise exception 'Akses ditolak: hanya Supervisor yang berhak membatalkan (void) transaksi POS.';
  end if;

  v_clean_reason := btrim(coalesce(p_reason, ''));
  if v_clean_reason = '' then
    raise exception 'Alasan pembatalan (void) transaksi wajib diisi.';
  end if;

  select t.id, t.invoice_number, t.status
  into v_trx
  from public.transactions t
  where t.id = p_transaction_id
  for update;

  if not found then
    raise exception 'Faktur transaksi tidak ditemukan.';
  end if;

  if v_trx.status = 'voided' then
    raise exception 'Faktur % sudah pernah dibatalkan sebelumnya.', v_trx.invoice_number;
  end if;

  for v_item in
    select
      ti.product_id,
      ti.variant_id,
      ti.sku,
      ti.product_name,
      ti.variant_label,
      ti.category as item_category,
      ti.cost_price as item_cost_price,
      ti.quantity
    from public.transaction_items ti
    where ti.transaction_id = p_transaction_id
    order by ti.variant_id asc
  loop
    select pv.stock, pv.cost_price, pr.category
    into v_current_stock, v_variant_cost, v_product_cat
    from public.product_variants pv
    join public.products pr on pr.id = pv.product_id
    where pv.id = v_item.variant_id
    for update of pv;

    if found then
      update public.product_variants
      set stock = v_current_stock + v_item.quantity,
          updated_at = v_now
      where id = v_item.variant_id;

      insert into public.stock_logs (
        created_at, product_id, variant_id, sku, product_name, variant_label,
        category, cost_price, type, delta, stock_before, stock_after, reason, staff_id, staff_name
      )
      values (
        v_now, v_item.product_id, v_item.variant_id, v_item.sku, v_item.product_name, v_item.variant_label,
        coalesce(v_item.item_category, v_product_cat),
        case when v_item.item_cost_price > 0 then v_item.item_cost_price else coalesce(v_variant_cost, 0) end,
        'retur', v_item.quantity, v_current_stock, (v_current_stock + v_item.quantity),
        'Pembatalan / Void Faktur (' || v_trx.invoice_number || '): ' || v_clean_reason,
        v_staff_id, v_staff_name
      );
    end if;
  end loop;

  update public.transactions
  set
    status = 'voided',
    voided_at = v_now,
    voided_by = v_staff_id,
    voided_by_name = v_staff_name,
    void_reason = v_clean_reason
  where id = p_transaction_id;

  return jsonb_build_object(
    'id', p_transaction_id::text,
    'invoiceNumber', v_trx.invoice_number,
    'status', 'voided',
    'voidedAt', v_now,
    'voidedByName', v_staff_name,
    'voidReason', v_clean_reason
  );
end;
$$;

-- ==========================================
-- 5. ATOMIC PRODUCT + VARIANT UPDATE RPC
-- ==========================================
create or replace function public.update_product_with_variant(
  p_product_id text,
  p_variant_id text,
  p_name text,
  p_category text,
  p_origin text,
  p_description text,
  p_badge_text text,
  p_image_url text,
  p_variant_label text,
  p_sku text,
  p_price integer,
  p_cost_price integer,
  p_min_stock integer,
  p_storage_location text,
  p_expired_date date,
  p_is_grosir_fixed boolean
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staff_id uuid;
  v_staff_role text;
  v_clean_sku text;
  v_clean_label text;
  v_now timestamptz := now();
begin
  select sp.id, sp.role
  into v_staff_id, v_staff_role
  from public.staff_profiles sp
  where sp.id = (select auth.uid());

  if v_staff_id is null or v_staff_role not in ('Admin Gudang', 'Supervisor') then
    raise exception 'Akses ditolak: hanya Admin Gudang atau Supervisor yang boleh mengubah produk.';
  end if;

  if p_storage_location not in ('Ruang Pendingin', 'Gudang Kering', 'Gudang Palet', 'Etalase Toko') then
    raise exception 'Lokasi penyimpanan tidak valid.';
  end if;

  if p_category not in ('kurma', 'kismis-kacang', 'cokelat-gift', 'zamzam-herbal', 'paket') then
    raise exception 'Kategori produk tidak valid.';
  end if;

  v_clean_sku := upper(btrim(coalesce(p_sku, '')));
  v_clean_label := btrim(coalesce(p_variant_label, ''));
  if btrim(coalesce(p_name, '')) = '' then
    raise exception 'Nama produk wajib diisi.';
  end if;
  if v_clean_sku = '' or v_clean_label = '' then
    raise exception 'Kode SKU dan label varian wajib diisi.';
  end if;

  perform 1 from public.products p where p.id = p_product_id for update of p;
  if not found then
    raise exception 'Produk tidak ditemukan.';
  end if;

  perform 1 from public.product_variants pv
  where pv.id = p_variant_id and pv.product_id = p_product_id
  for update of pv;
  if not found then
    raise exception 'Varian produk tidak ditemukan.';
  end if;

  update public.products
  set
    name = btrim(p_name),
    category = p_category,
    origin = btrim(p_origin),
    description = btrim(p_description),
    badge_text = coalesce(nullif(btrim(coalesce(p_badge_text, '')), ''), 'Pilihan Toko'),
    image_url = coalesce(nullif(btrim(coalesce(p_image_url, '')), ''), '/images/ajwa.webp'),
    updated_at = v_now
  where id = p_product_id;

  update public.product_variants
  set
    label = v_clean_label,
    sku = v_clean_sku,
    price = greatest(0, coalesce(p_price, 0)),
    cost_price = case
      when v_staff_role = 'Supervisor' and p_cost_price is not null
        then greatest(0, p_cost_price)
      else cost_price
    end,
    min_stock = greatest(1, coalesce(p_min_stock, 5)),
    storage_location = p_storage_location,
    expired_date = coalesce(p_expired_date, '2027-08-31'::date),
    is_grosir_fixed = coalesce(p_is_grosir_fixed, false),
    updated_at = v_now
  where id = p_variant_id and product_id = p_product_id;

  return jsonb_build_object('productId', p_product_id, 'variantId', p_variant_id);
end;
$$;

-- ==========================================
-- 6. STOCK LOG SNAPSHOTS IN INVENTORY RPCS
-- ==========================================
create or replace function public.adjust_variant_stock(
  p_product_id text,
  p_variant_id text,
  p_delta integer,
  p_type text,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staff_id uuid;
  v_staff_name text;
  v_staff_role text;
  v_sku text;
  v_product_name text;
  v_category text;
  v_variant_label text;
  v_cost_price integer;
  v_stock_before integer;
  v_stock_after integer;
  v_log_id uuid;
  v_now timestamptz := now();
begin
  select sp.id, sp.name, sp.role
  into v_staff_id, v_staff_name, v_staff_role
  from public.staff_profiles sp
  where sp.id = (select auth.uid());

  if v_staff_id is null or v_staff_role not in ('Admin Gudang', 'Supervisor') then
    raise exception 'Akses ditolak: hanya Admin Gudang atau Supervisor yang boleh menyesuaikan stok.';
  end if;

  if p_delta is null or p_delta = 0 then
    raise exception 'Jumlah penyesuaian stok tidak boleh nol.';
  end if;

  if p_type not in ('restock', 'rusak', 'retur', 'koreksi') then
    raise exception 'Jenis mutasi stok tidak valid.';
  end if;

  select pv.sku, pr.name, pr.category, pv.label, pv.cost_price, pv.stock
  into v_sku, v_product_name, v_category, v_variant_label, v_cost_price, v_stock_before
  from public.product_variants pv
  join public.products pr on pr.id = pv.product_id
  where pv.id = p_variant_id and pv.product_id = p_product_id
  for update of pv;

  if not found then
    raise exception 'Varian produk tidak ditemukan.';
  end if;

  v_stock_after := v_stock_before + p_delta;
  if v_stock_after < 0 then
    raise exception 'Stok akhir tidak boleh negatif (sisa saat ini %).', v_stock_before;
  end if;

  update public.product_variants
  set stock = v_stock_after,
      updated_at = v_now
  where id = p_variant_id;

  insert into public.stock_logs (
    created_at, product_id, variant_id, sku, product_name, variant_label,
    category, cost_price, type, delta, stock_before, stock_after, reason, staff_id, staff_name
  )
  values (
    v_now, p_product_id, p_variant_id, v_sku, v_product_name, v_variant_label,
    v_category, coalesce(v_cost_price, 0), p_type, p_delta, v_stock_before, v_stock_after,
    coalesce(nullif(btrim(coalesce(p_reason, '')), ''), 'Penyesuaian (' || p_type || ')'),
    v_staff_id, v_staff_name
  )
  returning id into v_log_id;

  return jsonb_build_object(
    'logId', v_log_id::text,
    'stockBefore', v_stock_before,
    'stockAfter', v_stock_after
  );
end;
$$;

create or replace function public.create_product_with_variant(
  p_id text,
  p_name text,
  p_category text,
  p_origin text,
  p_description text,
  p_badge_text text,
  p_image_url text,
  p_variant_id text,
  p_sku text,
  p_variant_label text,
  p_price integer,
  p_cost_price integer,
  p_stock integer,
  p_min_stock integer,
  p_storage_location text,
  p_expired_date date
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staff_id uuid;
  v_staff_name text;
  v_staff_role text;
  v_effective_cost integer;
  v_now timestamptz := now();
begin
  select sp.id, sp.name, sp.role
  into v_staff_id, v_staff_name, v_staff_role
  from public.staff_profiles sp
  where sp.id = (select auth.uid());

  if v_staff_id is null or v_staff_role not in ('Admin Gudang', 'Supervisor') then
    raise exception 'Akses ditolak: hanya Admin Gudang atau Supervisor yang boleh menambah produk.';
  end if;

  v_effective_cost := case
    when v_staff_role = 'Supervisor' then greatest(0, coalesce(p_cost_price, 0))
    else 0
  end;

  insert into public.products (
    id, name, category, origin, description, badge, badge_text,
    image_url, default_variant_index, features, rating, reviews_count, sort_order
  )
  values (
    p_id,
    btrim(p_name),
    p_category,
    coalesce(nullif(btrim(coalesce(p_origin, '')), ''), 'Timur Tengah'),
    coalesce(nullif(btrim(coalesce(p_description, '')), ''), 'Produk kurasi kualitas tinggi Alfaratha Store.'),
    'premium',
    coalesce(nullif(btrim(coalesce(p_badge_text, '')), ''), 'Produk Baru'),
    coalesce(nullif(btrim(coalesce(p_image_url, '')), ''), '/images/ajwa.webp'),
    0,
    array[
      'Kualitas Terjaga & Higienis',
      'Kemasan Rapi & Siap Kirim',
      'Tersedia di Toko Alfaratha'
    ],
    5.0,
    1,
    -1
  );

  insert into public.product_variants (
    id, product_id, sku, label, price, cost_price,
    stock, min_stock, storage_location, expired_date, is_grosir_fixed, sort_order
  )
  values (
    p_variant_id, p_id, upper(btrim(p_sku)),
    coalesce(nullif(btrim(coalesce(p_variant_label, '')), ''), 'Kemasan 500 gr'),
    greatest(0, coalesce(p_price, 0)), v_effective_cost,
    greatest(0, coalesce(p_stock, 0)), greatest(1, coalesce(p_min_stock, 5)),
    p_storage_location, coalesce(p_expired_date, '2027-08-31'::date),
    false, 0
  );

  if greatest(0, coalesce(p_stock, 0)) > 0 then
    insert into public.stock_logs (
      created_at, product_id, variant_id, sku, product_name, variant_label,
      category, cost_price, type, delta, stock_before, stock_after, reason, staff_id, staff_name
    )
    values (
      v_now, p_id, p_variant_id, upper(btrim(p_sku)), btrim(p_name),
      coalesce(nullif(btrim(coalesce(p_variant_label, '')), ''), 'Kemasan 500 gr'),
      p_category, v_effective_cost, 'restock', p_stock, 0, p_stock,
      'Penambahan SKU Produk Baru', v_staff_id, v_staff_name
    );
  end if;

  return jsonb_build_object('productId', p_id, 'variantId', p_variant_id);
end;
$$;

create or replace function public.add_product_variant(
  p_product_id text,
  p_variant_id text,
  p_sku text,
  p_variant_label text,
  p_price integer,
  p_cost_price integer,
  p_stock integer,
  p_min_stock integer,
  p_storage_location text,
  p_expired_date date,
  p_is_grosir_fixed boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staff_id uuid;
  v_staff_name text;
  v_staff_role text;
  v_product_name text;
  v_product_category text;
  v_clean_sku text;
  v_clean_label text;
  v_clean_stock integer;
  v_effective_cost integer;
  v_next_sort integer;
  v_now timestamptz := now();
begin
  select sp.id, sp.name, sp.role
  into v_staff_id, v_staff_name, v_staff_role
  from public.staff_profiles sp
  where sp.id = (select auth.uid());

  if v_staff_id is null or v_staff_role not in ('Admin Gudang', 'Supervisor') then
    raise exception 'Akses ditolak: hanya Admin Gudang atau Supervisor yang boleh menambah varian.';
  end if;

  select p.name, p.category
  into v_product_name, v_product_category
  from public.products p
  where p.id = p_product_id
  for update of p;

  if not found then
    raise exception 'Produk induk tidak ditemukan.';
  end if;

  v_clean_sku := upper(btrim(coalesce(p_sku, '')));
  if v_clean_sku = '' then
    raise exception 'Kode SKU varian wajib diisi.';
  end if;

  v_clean_label := btrim(coalesce(p_variant_label, ''));
  if v_clean_label = '' then
    raise exception 'Label varian kemasan wajib diisi.';
  end if;

  if p_storage_location not in ('Ruang Pendingin', 'Gudang Kering', 'Gudang Palet', 'Etalase Toko') then
    raise exception 'Lokasi penyimpanan tidak valid.';
  end if;

  select coalesce(max(pv.sort_order), -1) + 1
  into v_next_sort
  from public.product_variants pv
  where pv.product_id = p_product_id;

  v_clean_stock := greatest(0, coalesce(p_stock, 0));
  v_effective_cost := case
    when v_staff_role = 'Supervisor' then greatest(0, coalesce(p_cost_price, 0))
    else 0
  end;

  insert into public.product_variants (
    id, product_id, sku, label, price, cost_price,
    stock, min_stock, storage_location, expired_date, is_grosir_fixed, sort_order
  )
  values (
    btrim(p_variant_id),
    p_product_id,
    v_clean_sku,
    v_clean_label,
    greatest(0, coalesce(p_price, 0)),
    v_effective_cost,
    v_clean_stock,
    greatest(1, coalesce(p_min_stock, 5)),
    p_storage_location,
    coalesce(p_expired_date, '2027-08-31'::date),
    coalesce(p_is_grosir_fixed, false),
    v_next_sort
  );

  update public.products
  set updated_at = v_now
  where id = p_product_id;

  if v_clean_stock > 0 then
    insert into public.stock_logs (
      created_at, product_id, variant_id, sku, product_name, variant_label,
      category, cost_price, type, delta, stock_before, stock_after, reason, staff_id, staff_name
    )
    values (
      v_now, p_product_id, btrim(p_variant_id), v_clean_sku, v_product_name, v_clean_label,
      v_product_category, v_effective_cost, 'restock', v_clean_stock, 0, v_clean_stock,
      'Penambahan Varian SKU Baru', v_staff_id, v_staff_name
    );
  end if;

  return jsonb_build_object(
    'productId', p_product_id,
    'variantId', btrim(p_variant_id),
    'sku', v_clean_sku
  );
end;
$$;

-- ==========================================
-- 7. PER-TABLE REALTIME PUBLICATION ENROLLMENT & RPC GRANTS
-- ==========================================
do $$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array[
      'products', 'product_variants', 'transactions', 'stock_logs',
      'package_bundles', 'testimonials', 'faqs', 'site_contents'
    ] loop
      begin
        execute format('alter publication supabase_realtime add table public.%I', tbl);
      exception
        when duplicate_object then null;
      end;
    end loop;
  end if;
end $$;

revoke all on function public.void_pos_transaction(uuid, text) from public, anon;
grant execute on function public.void_pos_transaction(uuid, text) to authenticated;

revoke all on function public.update_product_with_variant(text, text, text, text, text, text, text, text, text, text, integer, integer, integer, text, date, boolean) from public, anon;
grant execute on function public.update_product_with_variant(text, text, text, text, text, text, text, text, text, text, integer, integer, integer, text, date, boolean) to authenticated;
