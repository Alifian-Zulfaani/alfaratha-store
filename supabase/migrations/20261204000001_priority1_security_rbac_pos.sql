-- Priority 1 Security, RBAC, Privilege Lockdown & POS Harga Jamaah Migration
-- 1. Promote primary owner account (Alifian Zulfaani) to Supervisor per Option 1A.
-- 2. Add explicit `is_grosir_fixed` flag on `product_variants` to prevent double discounting.
-- 3. Lock table/column privileges (`staff_profiles`, `product_variants`, audit tables) against self-escalation & anon HPP reads.
-- 4. Enforce role-based RLS (`Kasir`, `Admin Gudang`, `Supervisor`) across inventory, CMS, and storage.
-- 5. Harden all POS/inventory RPCs as SECURITY DEFINER with strict role verification and synced Jamaah discount rules (>= 20 eligible units, -20%).

-- ==========================================
-- 1. ACCOUNT ROLE PROMOTION (OPTION 1A)
-- ==========================================
update public.staff_profiles
set
  role = 'Supervisor',
  updated_at = now()
where id = '11111111-1111-4111-8111-111111111101';

-- ==========================================
-- 2. WHOLESALE FIXED-PRICE VARIANT FLAG
-- ==========================================
alter table public.product_variants
  add column if not exists is_grosir_fixed boolean not null default false;

update public.product_variants
set
  is_grosir_fixed = true,
  updated_at = now()
where id in (
  'pkt-barokah-jamaah',
  'pkt-madinah-jamaah',
  'hampers-100pcs',
  'zamzam-botol-100pcs',
  'botol-kosong-100pcs',
  'khalas-10kg',
  'tunis-5kg-algeria',
  'mesir-10kg-golden',
  'mesir-10kg-akram'
);

-- ==========================================
-- 3. PRIVATE RBAC HELPER FUNCTIONS
-- ==========================================
create schema if not exists private;

create or replace function private.has_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.staff_profiles sp
    where sp.id = (select auth.uid())
      and sp.role = any(allowed_roles)
  );
$$;

revoke all on function private.is_staff() from public, anon;
grant execute on function private.is_staff() to authenticated;

revoke all on function private.has_role(text[]) from public, anon;
grant execute on function private.has_role(text[]) to authenticated;

-- ==========================================
-- 4. ANTI-ESCALATION & COST PROTECTION TRIGGERS
-- ==========================================
create or replace function public.guard_staff_profile_immutable_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    if new.id is distinct from old.id
       or new.username is distinct from old.username
       or new.email is distinct from old.email
       or new.role is distinct from old.role then
      raise exception 'Perubahan role atau identitas inti akun staff tidak diizinkan melalui aplikasi.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_staff_profile_immutable on public.staff_profiles;
create trigger trg_guard_staff_profile_immutable
  before update on public.staff_profiles
  for each row
  execute function public.guard_staff_profile_immutable_columns();

create or replace function public.guard_variant_sensitive_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    if new.stock is distinct from old.stock then
      raise exception 'Perubahan stok hanya diizinkan melalui prosedur transaksi atau penyesuaian stok.';
    end if;
    if new.cost_price is distinct from old.cost_price
       and not (select private.has_role(array['Supervisor'])) then
      raise exception 'Hanya Supervisor yang berhak mengubah harga modal (HPP).';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_variant_sensitive on public.product_variants;
create trigger trg_guard_variant_sensitive
  before update on public.product_variants
  for each row
  execute function public.guard_variant_sensitive_columns();

-- ==========================================
-- 5. LEAST-PRIVILEGE TABLE & COLUMN GRANTS
-- ==========================================
revoke all on public.staff_profiles from public, anon, authenticated;
grant select on public.staff_profiles to authenticated;
grant update (name, branch, updated_at) on public.staff_profiles to authenticated;

revoke all on public.products from public, anon, authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

revoke all on public.product_variants from public, anon, authenticated;
grant select (
  id, product_id, sku, label, price, original_price,
  stock, min_stock, storage_location, expired_date,
  is_grosir_fixed, sort_order, created_at, updated_at
) on public.product_variants to anon;
grant select on public.product_variants to authenticated;
grant insert, delete on public.product_variants to authenticated;
grant update (
  sku, label, price, cost_price, original_price,
  min_stock, storage_location, expired_date,
  is_grosir_fixed, sort_order, updated_at
) on public.product_variants to authenticated;

revoke all on public.transactions, public.transaction_items, public.stock_logs from public, anon, authenticated;
grant select on public.transactions, public.transaction_items, public.stock_logs to authenticated;

revoke all on public.package_bundles, public.testimonials, public.faqs, public.site_contents from public, anon, authenticated;
grant select on public.package_bundles, public.testimonials, public.faqs, public.site_contents to anon, authenticated;
grant insert, update, delete on public.package_bundles, public.testimonials, public.faqs, public.site_contents to authenticated;

-- ==========================================
-- 6. ROLE-BASED RLS POLICIES (INVENTORY, AUDIT, CMS, STORAGE)
-- ==========================================
-- Products: Read public, Write Supervisor & Admin Gudang, Delete Supervisor only
drop policy if exists products_insert_staff on public.products;
create policy products_insert_staff
  on public.products for insert
  to authenticated
  with check ((select private.has_role(array['Supervisor', 'Admin Gudang'])));

drop policy if exists products_update_staff on public.products;
create policy products_update_staff
  on public.products for update
  to authenticated
  using ((select private.has_role(array['Supervisor', 'Admin Gudang'])))
  with check ((select private.has_role(array['Supervisor', 'Admin Gudang'])));

drop policy if exists products_delete_staff on public.products;
create policy products_delete_staff
  on public.products for delete
  to authenticated
  using ((select private.has_role(array['Supervisor'])));

-- Product Variants: Read public, Write Supervisor & Admin Gudang, Delete Supervisor only
drop policy if exists variants_insert_staff on public.product_variants;
create policy variants_insert_staff
  on public.product_variants for insert
  to authenticated
  with check ((select private.has_role(array['Supervisor', 'Admin Gudang'])));

drop policy if exists variants_update_staff on public.product_variants;
create policy variants_update_staff
  on public.product_variants for update
  to authenticated
  using ((select private.has_role(array['Supervisor', 'Admin Gudang'])))
  with check ((select private.has_role(array['Supervisor', 'Admin Gudang'])));

drop policy if exists variants_delete_staff on public.product_variants;
create policy variants_delete_staff
  on public.product_variants for delete
  to authenticated
  using ((select private.has_role(array['Supervisor'])));

-- Audit Tables: Lock out direct client INSERT (mutations only through SECURITY DEFINER RPCs)
drop policy if exists transactions_select_staff on public.transactions;
create policy transactions_select_staff
  on public.transactions for select
  to authenticated
  using ((select private.has_role(array['Kasir', 'Admin Gudang', 'Supervisor'])));

drop policy if exists transaction_items_select_staff on public.transaction_items;
create policy transaction_items_select_staff
  on public.transaction_items for select
  to authenticated
  using ((select private.has_role(array['Kasir', 'Admin Gudang', 'Supervisor'])));

drop policy if exists stock_logs_select_staff on public.stock_logs;
create policy stock_logs_select_staff
  on public.stock_logs for select
  to authenticated
  using ((select private.has_role(array['Admin Gudang', 'Supervisor'])));

drop policy if exists transactions_insert_staff on public.transactions;
drop policy if exists transaction_items_insert_staff on public.transaction_items;
drop policy if exists stock_logs_insert_staff on public.stock_logs;

-- CMS Tables: Supervisor only for INSERT / UPDATE / DELETE
drop policy if exists package_bundles_insert_staff on public.package_bundles;
create policy package_bundles_insert_staff
  on public.package_bundles for insert
  to authenticated
  with check ((select private.has_role(array['Supervisor'])));

drop policy if exists package_bundles_update_staff on public.package_bundles;
create policy package_bundles_update_staff
  on public.package_bundles for update
  to authenticated
  using ((select private.has_role(array['Supervisor'])))
  with check ((select private.has_role(array['Supervisor'])));

drop policy if exists package_bundles_delete_staff on public.package_bundles;
create policy package_bundles_delete_staff
  on public.package_bundles for delete
  to authenticated
  using ((select private.has_role(array['Supervisor'])));

drop policy if exists testimonials_insert_staff on public.testimonials;
create policy testimonials_insert_staff
  on public.testimonials for insert
  to authenticated
  with check ((select private.has_role(array['Supervisor'])));

drop policy if exists testimonials_update_staff on public.testimonials;
create policy testimonials_update_staff
  on public.testimonials for update
  to authenticated
  using ((select private.has_role(array['Supervisor'])))
  with check ((select private.has_role(array['Supervisor'])));

drop policy if exists testimonials_delete_staff on public.testimonials;
create policy testimonials_delete_staff
  on public.testimonials for delete
  to authenticated
  using ((select private.has_role(array['Supervisor'])));

drop policy if exists faqs_insert_staff on public.faqs;
create policy faqs_insert_staff
  on public.faqs for insert
  to authenticated
  with check ((select private.has_role(array['Supervisor'])));

drop policy if exists faqs_update_staff on public.faqs;
create policy faqs_update_staff
  on public.faqs for update
  to authenticated
  using ((select private.has_role(array['Supervisor'])))
  with check ((select private.has_role(array['Supervisor'])));

drop policy if exists faqs_delete_staff on public.faqs;
create policy faqs_delete_staff
  on public.faqs for delete
  to authenticated
  using ((select private.has_role(array['Supervisor'])));

drop policy if exists site_contents_insert_staff on public.site_contents;
create policy site_contents_insert_staff
  on public.site_contents for insert
  to authenticated
  with check ((select private.has_role(array['Supervisor'])));

drop policy if exists site_contents_update_staff on public.site_contents;
create policy site_contents_update_staff
  on public.site_contents for update
  to authenticated
  using ((select private.has_role(array['Supervisor'])))
  with check ((select private.has_role(array['Supervisor'])));

drop policy if exists site_contents_delete_staff on public.site_contents;
create policy site_contents_delete_staff
  on public.site_contents for delete
  to authenticated
  using ((select private.has_role(array['Supervisor'])));

-- Storage Media Bucket Policies: Supervisor full access; Admin Gudang limited to `products/*`
drop policy if exists store_media_insert_staff on storage.objects;
create policy store_media_insert_staff
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'store-media'
    and (
      (select private.has_role(array['Supervisor']))
      or ((select private.has_role(array['Admin Gudang'])) and name like 'products/%')
    )
  );

drop policy if exists store_media_update_staff on storage.objects;
create policy store_media_update_staff
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'store-media'
    and (
      (select private.has_role(array['Supervisor']))
      or ((select private.has_role(array['Admin Gudang'])) and name like 'products/%')
    )
  )
  with check (
    bucket_id = 'store-media'
    and (
      (select private.has_role(array['Supervisor']))
      or ((select private.has_role(array['Admin Gudang'])) and name like 'products/%')
    )
  );

drop policy if exists store_media_delete_staff on storage.objects;
create policy store_media_delete_staff
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'store-media'
    and (select private.has_role(array['Supervisor']))
  );

-- ==========================================
-- 7. SECURITY DEFINER RPCS WITH RBAC & SYNCED POS DISCOUNT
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

  -- Pass 1: Lock variants deterministically and separate eligible regular units from fixed grosir SKUs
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

    if not coalesce(v_item.is_grosir_fixed, false) then
      v_eligible_subtotal := v_eligible_subtotal + (v_item.unit_price * v_item.req_qty);
      v_eligible_qty := v_eligible_qty + v_item.req_qty;
    end if;
  end loop;

  if v_total_qty = 0 then
    raise exception 'Produk tidak ditemukan di database.';
  end if;

  -- Consistent discount rules:
  -- - Pre-discounted fixed-grosir variants never receive extra percentage discount.
  -- - Regular items receive -20% ONLY when total eligible regular units >= 20.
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
    pricing_mode, subtotal, discount, total, payment_method, cash_received, change_amount, notes
  )
  values (
    v_invoice_number, v_now, v_staff_id, v_cashier_name, v_customer_name,
    nullif(btrim(coalesce(p_customer_phone, '')), ''),
    p_pricing_mode, v_subtotal, v_discount, v_total, p_payment_method, v_cash_received, v_change_amount, v_notes
  )
  returning id into v_trx_id;

  -- Pass 2: Deduct stock, insert line items (with true cost_price snapshot), and record stock logs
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
      pr.name as product_name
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
      unit_price, cost_price, quantity, line_total
    )
    values (
      v_trx_id, v_item.product_id, v_item.variant_id, v_item.sku, v_item.product_name, v_item.variant_label,
      v_item.unit_price, v_item.cost_price, v_item.req_qty, (v_item.unit_price * v_item.req_qty)
    );

    insert into public.stock_logs (
      created_at, product_id, variant_id, sku, product_name, variant_label,
      type, delta, stock_before, stock_after, reason, staff_id, staff_name
    )
    values (
      v_now, v_item.product_id, v_item.variant_id, v_item.sku, v_item.product_name, v_item.variant_label,
      'penjualan', -v_item.req_qty, v_item.stock_before, (v_item.stock_before - v_item.req_qty),
      'Penjualan POS (' || v_invoice_number || ')', v_staff_id, v_cashier_name
    );

    v_items_snapshot := v_items_snapshot || jsonb_build_object(
      'productId', v_item.product_id,
      'variantId', v_item.variant_id,
      'sku', v_item.sku,
      'productName', v_item.product_name,
      'variantLabel', v_item.variant_label,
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
  v_variant_label text;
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

  select pv.sku, pr.name, pv.label, pv.stock
  into v_sku, v_product_name, v_variant_label, v_stock_before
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
    type, delta, stock_before, stock_after, reason, staff_id, staff_name
  )
  values (
    v_now, p_product_id, p_variant_id, v_sku, v_product_name, v_variant_label,
    p_type, p_delta, v_stock_before, v_stock_after,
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
      type, delta, stock_before, stock_after, reason, staff_id, staff_name
    )
    values (
      v_now, p_id, p_variant_id, upper(btrim(p_sku)), btrim(p_name),
      coalesce(nullif(btrim(coalesce(p_variant_label, '')), ''), 'Kemasan 500 gr'),
      'restock', p_stock, 0, p_stock, 'Penambahan SKU Produk Baru', v_staff_id, v_staff_name
    );
  end if;

  return jsonb_build_object('productId', p_id, 'variantId', p_variant_id);
end;
$$;

drop function if exists public.add_product_variant(
  text, text, text, text, integer, integer, integer, integer, text, date
);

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

  select p.name
  into v_product_name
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
      type, delta, stock_before, stock_after, reason, staff_id, staff_name
    )
    values (
      v_now, p_product_id, btrim(p_variant_id), v_clean_sku, v_product_name, v_clean_label,
      'restock', v_clean_stock, 0, v_clean_stock, 'Penambahan Varian SKU Baru',
      v_staff_id, v_staff_name
    );
  end if;

  return jsonb_build_object(
    'productId', p_product_id,
    'variantId', btrim(p_variant_id),
    'sku', v_clean_sku
  );
end;
$$;

create or replace function public.delete_product_variant(
  p_product_id text,
  p_variant_id text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_staff_id uuid;
  v_staff_role text;
  v_default_idx integer;
  v_variant_count integer;
  v_remaining_count integer;
  v_target_exists boolean;
  v_now timestamptz := now();
begin
  select sp.id, sp.role
  into v_staff_id, v_staff_role
  from public.staff_profiles sp
  where sp.id = (select auth.uid());

  if v_staff_id is null or v_staff_role <> 'Supervisor' then
    raise exception 'Akses ditolak: hanya Supervisor yang berhak menghapus varian produk.';
  end if;

  select p.default_variant_index
  into v_default_idx
  from public.products p
  where p.id = p_product_id
  for update of p;

  if not found then
    raise exception 'Produk induk tidak ditemukan.';
  end if;

  perform 1
  from public.product_variants pv
  where pv.product_id = p_product_id
  for update of pv;

  select
    count(*)::integer,
    coalesce(bool_or(pv.id = p_variant_id), false)
  into v_variant_count, v_target_exists
  from public.product_variants pv
  where pv.product_id = p_product_id;

  if not v_target_exists then
    raise exception 'Varian produk tidak ditemukan.';
  end if;

  if v_variant_count <= 1 then
    raise exception 'Produk minimal harus memiliki 1 varian aktif. Gunakan Hapus Produk untuk menghapus seluruh produk.';
  end if;

  delete from public.product_variants
  where id = p_variant_id
    and product_id = p_product_id;

  v_remaining_count := v_variant_count - 1;

  update public.products
  set
    default_variant_index = case
      when v_default_idx < 0 or v_default_idx >= v_remaining_count then 0
      else v_default_idx
    end,
    updated_at = v_now
  where id = p_product_id;

  return jsonb_build_object(
    'productId', p_product_id,
    'deletedVariantId', p_variant_id,
    'remainingVariants', v_remaining_count
  );
end;
$$;

-- Restrict RPC execution strictly to authenticated sessions (never anon or public)
revoke all on function public.process_pos_checkout(text, text, text, text, integer, text, jsonb) from public, anon;
grant execute on function public.process_pos_checkout(text, text, text, text, integer, text, jsonb) to authenticated;

revoke all on function public.adjust_variant_stock(text, text, integer, text, text) from public, anon;
grant execute on function public.adjust_variant_stock(text, text, integer, text, text) to authenticated;

revoke all on function public.create_product_with_variant(text, text, text, text, text, text, text, text, text, text, integer, integer, integer, integer, text, date) from public, anon;
grant execute on function public.create_product_with_variant(text, text, text, text, text, text, text, text, text, text, integer, integer, integer, integer, text, date) to authenticated;

revoke all on function public.add_product_variant(text, text, text, text, integer, integer, integer, integer, text, date, boolean) from public, anon;
grant execute on function public.add_product_variant(text, text, text, text, integer, integer, integer, integer, text, date, boolean) to authenticated;

revoke all on function public.delete_product_variant(text, text) from public, anon;
grant execute on function public.delete_product_variant(text, text) to authenticated;
