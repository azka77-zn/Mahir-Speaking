
import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function ResetPassword() {
  const { resetPassword, setActiveTab } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);

  const token = new URLSearchParams(window.location.search).get('token');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!token) {
      setMessage('Link reset password tidak valid atau sudah kedaluwarsa.');
      return;
    }

    if (password.length < 8) {
      setMessage('Password minimal 8 karakter.');
      return;
    }

    if (password !== confirmPassword) {
      setMessage('Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);

    try {
      const result = await resetPassword({ token, newPassword: password });

      if (result?.success) {
        setSuccess(true);
      } else {
        setMessage(
          result?.message ||
          result?.error ||
          'Gagal mengubah password. Silakan coba lagi.'
        );
      }
    } catch (error) {
      setMessage('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative isolate flex min-h-[68vh] items-center justify-center overflow-hidden bg-gradient-to-br from-brand-50 via-slate-50 to-white px-4 py-12 sm:py-16">
      <div className="pointer-events-none absolute -left-24 top-8 h-64 w-64 rounded-full bg-brand/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-lime/10 blur-3xl" />

      <div className="relative w-full max-w-md">
        <div className="mb-5 flex justify-center">
          <img src="/MP.png" alt="Mahir Speaking" className="h-11 w-auto object-contain" />
        </div>

        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-6 shadow-bento sm:rounded-4xl sm:p-9">
          {success ? (
            <div className="py-2 text-center" role="status">
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <p className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-700">
                Berhasil diperbarui
              </p>
              <h1 className="font-stinger text-2xl font-black text-slate-900 sm:text-3xl">
                Password Berhasil Diubah
              </h1>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
                Password kamu sudah diperbarui. Silakan masuk menggunakan password baru.
              </p>

              <button
                type="button"
                onClick={() => setActiveTab('login')}
                className="mt-7 flex w-full items-center justify-center gap-2 rounded-2xl border border-brand/20 bg-brand py-3.5 text-xs font-black text-lime shadow-glow transition-all hover:bg-royal focus:outline-none focus:ring-4 focus:ring-brand/20"
              >
                <ArrowLeft className="h-4 w-4" />
                Kembali ke Login
              </button>
            </div>
          ) : (
            <>
              <div className="mb-7 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-100 bg-brand-50 text-brand">
                  <LockKeyhole className="h-6 w-6" />
                </div>
                <p className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-brand">
                  Pemulihan akun
                </p>
                <h1 className="font-stinger text-2xl font-black text-slate-900 sm:text-3xl">
                  Buat Password Baru
                </h1>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Buat password baru untuk melanjutkan belajar di Mahir Speaking.
                </p>
              </div>

              {!token ? (
                <div className="space-y-5">
                  <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700" role="alert">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                    <div>
                      <p className="text-sm font-extrabold">Link reset tidak valid</p>
                      <p className="mt-1 text-xs leading-5 text-red-600">
                        Token reset tidak ditemukan. Minta link reset baru jika link sebelumnya sudah kedaluwarsa.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('login')}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-brand/20 bg-brand py-3.5 text-xs font-black text-lime shadow-glow transition-all hover:bg-royal focus:outline-none focus:ring-4 focus:ring-brand/20"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Kembali ke Login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="space-y-2">
                    <label htmlFor="reset-password" className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                      Password Baru
                    </label>
                    <div className="relative">
                      <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="reset-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Masukkan password baru"
                        autoComplete="new-password"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-10 pr-12 text-sm font-semibold text-slate-800 outline-none transition focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? 'Sembunyikan password baru' : 'Tampilkan password baru'}
                        aria-pressed={showPassword}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-slate-400">Gunakan minimal 8 karakter.</p>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="confirm-reset-password" className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                      Konfirmasi Password
                    </label>
                    <div className="relative">
                      <ShieldCheck className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="confirm-reset-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Masukkan ulang password"
                        autoComplete="new-password"
                        className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3.5 pl-10 pr-12 text-sm font-semibold text-slate-800 outline-none transition focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((visible) => !visible)}
                        aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}
                        aria-pressed={showConfirmPassword}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:text-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {message && (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-bold text-red-700" role="alert">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{message}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || !token}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-brand/20 bg-brand py-3.5 text-xs font-black text-lime shadow-glow transition-all hover:bg-royal focus:outline-none focus:ring-4 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Menyimpan password...
                      </>
                    ) : (
                      'Ubah Password'
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('login')}
                    className="flex w-full items-center justify-center gap-2 py-2 text-xs font-bold text-slate-500 transition hover:text-brand focus:outline-none focus:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Kembali ke Login
                  </button>
                </form>
              )}
            </>
          )}
        </div>

        {!success && token && (
          <p className="mt-5 text-center text-[11px] font-medium text-slate-400">
            Jangan bagikan link reset ini kepada siapa pun.
          </p>
        )}
      </div>
    </section>
  );
}
