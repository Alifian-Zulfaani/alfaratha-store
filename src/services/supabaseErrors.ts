export function isMissingRpcError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === 'PGRST202' ||
    err.code === '42883' ||
    (err.message || '').toLowerCase().includes('could not find the function')
  );
}

export function mapSkuConstraintError(message: string, sku: string, suffix = ''): string {
  if (message.toLowerCase().includes('product_variants_sku_key')) {
    return `Kode SKU "${sku.trim().toUpperCase()}" sudah digunakan${suffix}.`;
  }
  return message;
}
