-- Atomic RPCs for Multi-Variant Product Management (Add Variant & Delete Single Variant)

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
  p_expired_date date
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_staff_id uuid;
  v_staff_name text;
  v_product_name text;
  v_clean_sku text;
  v_clean_label text;
  v_clean_stock integer;
  v_next_sort integer;
  v_now timestamptz := now();
begin
  select sp.id, sp.name
  into v_staff_id, v_staff_name
  from public.staff_profiles sp
  where sp.id = (select auth.uid());

  if v_staff_id is null then
    raise exception 'Sesi staff tidak valid atau akses ditolak.';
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

  insert into public.product_variants (
    id, product_id, sku, label, price, cost_price,
    stock, min_stock, storage_location, expired_date, sort_order
  )
  values (
    btrim(p_variant_id),
    p_product_id,
    v_clean_sku,
    v_clean_label,
    greatest(0, coalesce(p_price, 0)),
    greatest(0, coalesce(p_cost_price, 0)),
    v_clean_stock,
    greatest(1, coalesce(p_min_stock, 5)),
    p_storage_location,
    coalesce(p_expired_date, '2027-08-31'::date),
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
security invoker
set search_path = ''
as $$
declare
  v_staff_id uuid;
  v_default_idx integer;
  v_variant_count integer;
  v_remaining_count integer;
  v_target_exists boolean;
  v_now timestamptz := now();
begin
  select sp.id
  into v_staff_id
  from public.staff_profiles sp
  where sp.id = (select auth.uid());

  if v_staff_id is null then
    raise exception 'Sesi staff tidak valid atau akses ditolak.';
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

revoke execute on function public.add_product_variant(text, text, text, text, integer, integer, integer, integer, text, date) from public, anon;
grant execute on function public.add_product_variant(text, text, text, text, integer, integer, integer, integer, text, date) to authenticated;

revoke execute on function public.delete_product_variant(text, text) from public, anon;
grant execute on function public.delete_product_variant(text, text) to authenticated;
