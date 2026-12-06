import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Lock, Mail, ArrowRight, Sparkles, ArrowLeft, ShieldCheck, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { BrandLogo } from '../components/ui/BrandLogo';
import { canRoleAccessPath, getDefaultRouteForRole } from '../utils/rbac';

const DEV_DEMO_EMAIL = import.meta.env.DEV
  ? (import.meta.env.VITE_DEMO_EMAIL || '').trim()
  : '';
const DEV_DEMO_PASSWORD = import.meta.env.DEV
  ? (import.meta.env.VITE_DEMO_PASSWORD || '').trim()
  : '';
const SHOW_DEV_QUICK_FILL =
  import.meta.env.DEV &&
  import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true' &&
  Boolean(DEV_DEMO_EMAIL && DEV_DEMO_PASSWORD);

export const LoginPage: React.FC = () => {
  const { login, currentUser, isAuthLoading, ensureAuthSession } = useStore();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    void ensureAuthSession();
  }, [ensureAuthSession]);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const requestedPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '';

  useEffect(() => {
    if (!isAuthLoading && currentUser) {
      const target =
        requestedPath && canRoleAccessPath(currentUser.role, requestedPath)
          ? requestedPath
          : getDefaultRouteForRole(currentUser.role);
      navigate(target, { replace: true });
    }
  }, [currentUser, isAuthLoading, navigate, requestedPath]);

  const handleFillDemo = () => {
    if (!SHOW_DEV_QUICK_FILL) return;
    setIdentifier(DEV_DEMO_EMAIL);
    setPassword(DEV_DEMO_PASSWORD);
    setError('');
    toast.info('Kredensial akun pengembangan lokal telah diisi.', {
      title: 'Akun Dev Siap',
      replaceKey: 'auth-demo',
      durationMs: 2400,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError('');
    setIsSubmitting(true);

    try {
      const result = await login(identifier, password);
      if (!result.ok) {
        const msg = result.error || 'Gagal masuk ke sistem.';
        setError(msg);
        toast.error(msg, { title: 'Login Gagal' });
        return;
      }

      toast.success('Sesi staff aktif. Mengarahkan ke workspace...', {
        title: 'Login Berhasil',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAF9] text-[#18221E] flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between pt-2">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#52605A] hover:text-[#18221E] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Etalase Toko</span>
        </Link>

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#E6EFEA] text-[#2C5246] text-[11px] font-semibold">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Internal POS &amp; Inventori</span>
        </div>
      </div>

      {/* Centered Login Card */}
      <main className="w-full max-w-md mx-auto my-8">
        <div className="bg-white border border-[#E2E8E5] shadow-[0_4px_20px_-2px_rgba(24,34,30,0.05)] p-6 sm:p-8">
          {/* Brand Header */}
          <div className="flex flex-col items-start mb-6 pb-5 border-b border-[#E2E8E5]">
            <div className="flex items-center gap-3 mb-3">
              <BrandLogo alt="Logo Alfaratha Store" size="lg" surface="light" />
              <div>
                <h1 className="font-headline text-xl text-[#18221E] font-semibold leading-tight">
                  Portal Staff Alfaratha
                </h1>
                <p className="text-xs text-[#52605A]">
                  Masuk ke sistem kasir &amp; manajemen stok toko
                </p>
              </div>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div
              role="alert"
              className="mb-5 p-3 bg-[#FFF5F5] border border-[#BA1A1A]/30 text-[#93000A] text-xs flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Dev-only Quick Fill (strictly excluded from production bundles) */}
          {SHOW_DEV_QUICK_FILL && (
            <div className="mb-5 p-3.5 bg-[#F1F5F3] border border-[#E2E8E5] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3A6B5C]">
                  Akun Dev Lokal
                </p>
                <p className="text-xs text-[#52605A] truncate mt-0.5">
                  {DEV_DEMO_EMAIL}
                </p>
              </div>
              <button
                type="button"
                onClick={handleFillDemo}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-[#E6EFEA] border border-[#3A6B5C]/40 text-[#2C5246] text-xs font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Isi Akun Dev</span>
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1.5"
              >
                Email atau Username Staff
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7E8E87] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="kasir@alfaratha.store"
                  className="w-full h-11 pl-10 pr-3 bg-[#F8FAF9] border border-[#E2E8E5] focus:border-[#3A6B5C] focus:bg-white text-sm text-[#18221E] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#52605A] mb-1.5"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#7E8E87] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 pl-10 pr-10 bg-[#F8FAF9] border border-[#E2E8E5] focus:border-[#3A6B5C] focus:bg-white text-sm text-[#18221E] focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  aria-pressed={showPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7E8E87] hover:text-[#18221E] transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-[#3A6B5C] hover:bg-[#2E5649] disabled:bg-[#7E8E87] disabled:cursor-not-allowed text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer mt-2"
            >
              <span>{isSubmitting ? 'Memverifikasi Akun...' : 'Masuk ke Terminal Kasir'}</span>
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#E2E8E5] text-[11px] text-[#52605A] flex items-center justify-between">
            <span>Alfaratha Store</span>
            <span className="font-mono text-[#18221E]">Sistem Kasir &amp; Stok</span>
          </div>
        </div>
      </main>

      {/* Bottom Legal */}
      <footer className="text-center text-xs text-[#52605A] pb-2">
        © {new Date().getFullYear()} Alfaratha Store • Kurma Pilihan &amp; Oleh-Oleh Haji Umroh
      </footer>
    </div>
  );
};
