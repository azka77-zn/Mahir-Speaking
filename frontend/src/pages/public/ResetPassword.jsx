
import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export default function ResetPassword() {
  const { resetPassword, setActiveTab } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">

        {success ? (
          <div className="text-center">
            <div className="text-green-600 text-4xl mb-4">✓</div>

            <h2 className="text-2xl font-bold text-gray-800 mb-3">
              Password Berhasil Diubah
            </h2>

            <p className="text-gray-600 mb-6">
              Password kamu sudah berhasil diperbarui. Silakan login
              menggunakan password baru.
            </p>

            <button
              onClick={() => setActiveTab('login')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-semibold"
            >
              Kembali ke Login
            </button>
          </div>
        ) : (
          <>
            <h2 className="text-2xl font-bold text-gray-800 text-center mb-2">
              Buat Password Baru
            </h2>

            <p className="text-gray-500 text-center mb-6">
              Masukkan password baru untuk akun Mahir Speaking kamu.
            </p>

            {!token && (
              <p className="text-red-600 text-sm text-center mb-4">
                Link reset password tidak ditemukan.
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password Baru
                </label>

                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password baru"
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Konfirmasi Password
                </label>

                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Masukkan ulang password"
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>

              {message && (
                <p className="text-red-600 text-sm">{message}</p>
              )}

              <button
                type="submit"
                disabled={loading || !token}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white py-3 rounded-lg font-semibold"
              >
                {loading ? 'Menyimpan...' : 'Ubah Password'}
              </button>
            </form>

            <button
              onClick={() => setActiveTab('login')}
              className="w-full text-blue-600 hover:underline text-sm mt-5"
            >
              Kembali ke Login
            </button>
          </>
        )}
      </div>
    </div>
  );
}
