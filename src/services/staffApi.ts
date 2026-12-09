import { supabase } from '../lib/supabase';
import { StaffUser } from '../types';

interface DbStaffProfileRow {
  id: string;
  username: string;
  email: string;
  name: string;
  role: StaffUser['role'];
  branch: string;
}

function mapStaffRow(row: DbStaffProfileRow): StaffUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    name: row.name,
    role: row.role,
    branch: row.branch,
  };
}

export function resolveStaffEmail(identifier: string): string {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) return '';
  return normalized.includes('@') ? normalized : `${normalized}@alfaratha.store`;
}

export async function fetchStaffProfileById(userId: string): Promise<StaffUser | null> {
  const { data, error } = await supabase
    .from('staff_profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapStaffRow(data as DbStaffProfileRow);
}

export async function updateStaffProfileInDb(
  userId: string,
  updates: { name: string; branch: string }
): Promise<{ ok: boolean; user?: StaffUser; error?: string }> {
  const { data, error } = await supabase
    .from('staff_profiles')
    .update({
      name: updates.name.trim(),
      branch: updates.branch.trim(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)
    .select('*')
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: error?.message || 'Gagal menyimpan perubahan profil.',
    };
  }

  return { ok: true, user: mapStaffRow(data as DbStaffProfileRow) };
}
