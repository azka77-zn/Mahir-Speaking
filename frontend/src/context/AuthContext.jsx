import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService, userService } from '../services/api';

// Konteks Autentikasi (AuthContext): Mengelola status otorisasi masuk, token sesi, dan profil pengguna.
const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  // Menyimpan informasi profil pengguna dan tab aktif ke dalam localStorage agar sesi tetap terjaga saat halaman dimuat ulang.
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('mahir_user');
    if (savedUser) {
      try { return JSON.parse(savedUser); } catch (e) { return null; }
    }
    return null;
  });

  const [token, setToken] = useState(localStorage.getItem('mahir_token') || null);
  const [loading, setLoading] = useState(true);

  // Mengelola status tampilan modal selamat datang yang muncul selama 5 detik setelah proses login.
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [welcomeUserName, setWelcomeUserName] = useState('');

  const triggerWelcome = (name) => {
    setWelcomeUserName(name || 'Teman Mahir');
    setShowWelcomeModal(true);
  };

  const closeWelcomeModal = () => {
    setShowWelcomeModal(false);
  };

const [activeTab, setActiveTabState] = useState(() => {
  if (window.location.pathname === '/reset-password') {
    return 'reset-password';
  }

  return localStorage.getItem('mahir_active_tab') || 'home';
});

  const setActiveTab = (tab) => {
    if (tab === activeTab) return;

    window.history.pushState(
      { mahirActiveTab: tab },
      '',
      window.location.href
    );

    localStorage.setItem('mahir_active_tab', tab);
    setActiveTabState(tab);
  };
  useEffect(() => {
  // Menyimpan halaman awal ke riwayat browser
  window.history.replaceState(
    { mahirActiveTab: activeTab },
    '',
    window.location.href
  );

  // Menangani tombol Back dan Forward browser
  const handlePopState = (event) => {
    const tab = event.state?.mahirActiveTab || 'home';

    localStorage.setItem('mahir_active_tab', tab);
    setActiveTabState(tab);
  };

  window.addEventListener('popstate', handlePopState);

  return () => {
    window.removeEventListener('popstate', handlePopState);
  };
}, []);

  // Sinkronisasi data profil pengguna dengan server backend setiap kali token otentikasi diperbarui.
  useEffect(() => {
    if (token) {
      userService.getProfile()
        .then(data => {
          if (data.success && data.user) {
            const saved = JSON.parse(localStorage.getItem('mahir_user') || '{}');
            
            // Menyelaraskan daftar pelajaran yang telah diselesaikan dari database ke state lokal.
            const completedUnits = Array.isArray(data.completedLessons)
              ? data.completedLessons.map(l => l.lesson_id)
              : (saved.completed_units || []);

            const mergedUser = {
              ...saved,
              ...data.user,
              completed_units: completedUnits
            };
            setUser(mergedUser);
            localStorage.setItem('mahir_user', JSON.stringify(mergedUser));
          }
        })
        .catch(() => {
          const savedUser = localStorage.getItem('mahir_user');
          if (savedUser) {
            try { setUser(JSON.parse(savedUser)); } catch (e) { }
          }
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  // Fungsi Login: Melakukan otentikasi masuk pengguna menggunakan email dan kata sandi.
  const login = async (emailOrCredentials, password) => {
    try {
      const credentials = typeof emailOrCredentials === 'object'
        ? emailOrCredentials
        : { email: emailOrCredentials, password };

      const data = await authService.login(credentials);
      if (data.success && data.user) {
        const targetTab = data.user.role === 'admin' ? 'admin-portal' : data.user.role === 'tutor' ? 'tutor-dashboard' : 'lms';
        localStorage.setItem('mahir_token', data.token || 'mock-jwt-token');
        localStorage.setItem('mahir_user', JSON.stringify(data.user));
        localStorage.setItem('mahir_active_tab', targetTab);
        setToken(data.token || 'mock-jwt-token');
        setUser(data.user);
        setActiveTabState(targetTab);
        triggerWelcome(data.user.full_name);
        return { success: true, user: data.user };
      }
      return { success: false, error: data.error || data.message || 'Login gagal. Cek email dan kata sandi Anda.' };
    } catch (err) {
      console.error('Login error:', err);
      return { success: false, error: 'Terjadi kesalahan sistem saat login.' };
    }
  };

  // Fungsi Registrasi: Mendaftarkan akun siswa baru dan langsung masuk ke halaman utama secara otomatis.
  const register = async (userData) => {
    try {
      const data = await authService.register(userData);
      if (data.success && data.user) {
        const targetTab = data.user.role === 'admin' ? 'admin-portal' : data.user.role === 'tutor' ? 'tutor-dashboard' : 'lms';
        localStorage.setItem('mahir_token', data.token || 'mock-jwt-token');
        localStorage.setItem('mahir_user', JSON.stringify(data.user));
        localStorage.setItem('mahir_active_tab', targetTab);
        setToken(data.token || 'mock-jwt-token');
        setUser(data.user);
        setActiveTabState(targetTab);
        triggerWelcome(data.user.full_name || userData.full_name);
        return { success: true, user: data.user };
      }
      return { success: false, error: data.error || data.message || 'Pendaftaran gagal.' };
    } catch (err) {
      console.error('Register error:', err);
      return { success: false, error: 'Terjadi kesalahan jaringan saat pendaftaran.' };
    }
  };

  // Fungsi Reset Kata Sandi: Mengajukan pemulihan kata sandi bagi pengguna yang lupa sandinya.
  const resetPassword = async (resetData) => {
    try {
      const data = await authService.resetPassword(resetData);
      return data;
    } catch (err) {
      return { success: false, error: 'Gagal mereset kata sandi.' };
    }
  };

  // Fungsi Logout: Menghapus data autentikasi dari localStorage dan memulihkan aplikasi ke halaman awal.
  const logout = () => {
    localStorage.removeItem('mahir_token');
    localStorage.removeItem('mahir_user');
    localStorage.removeItem('mahir_active_tab');
    setToken(null);
    setUser(null);
    setActiveTab('home');
  };

  // Memperbarui informasi biodata profil pengguna secara lokal.
  const updateUserProfile = (updatedUser) => {
    setUser(prev => {
      const nextUser = { ...prev, ...updatedUser };
      localStorage.setItem('mahir_user', JSON.stringify(nextUser));

      try {
        const registered = JSON.parse(localStorage.getItem('mahir_registered_users') || '[]');
        const idx = registered.findIndex(u => (nextUser.email && u.email?.toLowerCase() === nextUser.email?.toLowerCase()) || (nextUser.id && u.id === nextUser.id));
        if (idx !== -1) {
          registered[idx] = { ...registered[idx], ...nextUser };
        } else if (nextUser.email) {
          registered.push(nextUser);
        }
        localStorage.setItem('mahir_registered_users', JSON.stringify(registered));
      } catch (e) {
        console.error('Error syncing mahir_registered_users:', e);
      }

      return nextUser;
    });
  };

  // Menambahkan akumulasi poin XP pengguna secara lokal dan menyinkronkannya ke server backend.
  const addXpAndPoints = async (xp) => {
    let nextXp = 0;

    setUser(prev => {
      if (!prev) return prev;
      nextXp = (prev.xp || 0) + xp;
      const updated = {
        ...prev,
        xp: nextXp
      };
      localStorage.setItem('mahir_user', JSON.stringify(updated));

      // Menyelaraskan data XP baru ke daftar penyimpanan lokal
      try {
        const registered = JSON.parse(localStorage.getItem('mahir_registered_users') || '[]');
        const idx = registered.findIndex(u => u.email?.toLowerCase() === prev.email?.toLowerCase());
        if (idx !== -1) {
          registered[idx] = { ...registered[idx], ...updated };
          localStorage.setItem('mahir_registered_users', JSON.stringify(registered));
        }
      } catch (e) {
        console.error('Error syncing local registered users:', e);
      }

      return updated;
    });

    // Mengirim pembaruan data XP ke server database backend secara asinkron
    try {
      const res = await userService.addXp(xp);
      if (res.success && res.xp !== undefined) {
        setUser(prev => {
          if (!prev) return prev;
          const updated = {
            ...prev,
            xp: res.xp
          };
          localStorage.setItem('mahir_user', JSON.stringify(updated));

          try {
            const registered = JSON.parse(localStorage.getItem('mahir_registered_users') || '[]');
            const idx = registered.findIndex(u => u.email?.toLowerCase() === prev.email?.toLowerCase());
            if (idx !== -1) {
              registered[idx] = { ...registered[idx], ...updated };
              localStorage.setItem('mahir_registered_users', JSON.stringify(registered));
            }
          } catch (e) {}

          return updated;
        });
      }
    } catch (err) {
      console.error('Failed to sync XP to backend:', err);
    }
  };

  // Otorisasi masuk menggunakan modul integrasi Google OAuth.
  const googleLogin = async (customUser, customToken) => {
    const googleUser = customUser || {
      id: 999,
      full_name: 'Siswa Google Active',
      email: 'student.google@mahirspeaking.com',
      whatsapp: '6281572120190',
      role: 'student',
      admin_type: null,
      avatar: null,
      xp: 2450,
      package_id: 1,
      package_name: 'Standard Pro',
      is_trial: true
    };

    const targetTab = googleUser.role === 'admin' ? 'admin-portal' : googleUser.role === 'tutor' ? 'tutor-dashboard' : 'lms';

    const tokenToUse = customToken || ('mock-user-' + btoa(JSON.stringify({
      id: googleUser.id,
      email: googleUser.email,
      role: googleUser.role || 'student',
      username: googleUser.username || googleUser.email.split('@')[0],
      full_name: googleUser.full_name
    })));

    setToken(tokenToUse);
    setUser(googleUser);
    localStorage.setItem('mahir_token', tokenToUse);
    localStorage.setItem('mahir_user', JSON.stringify(googleUser));
    localStorage.setItem('mahir_active_tab', targetTab);
    setActiveTabState(targetTab);

    triggerWelcome(googleUser.full_name);

    return { success: true, user: googleUser };
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      activeTab,
      setActiveTab,
      showWelcomeModal,
      welcomeUserName,
      closeWelcomeModal,
      triggerWelcome,
      login,
      register,
      resetPassword,
      googleLogin,
      logout,
      updateUserProfile,
      addXpAndPoints
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    return {
      user: null,
      token: null,
      loading: false,
      activeTab: 'home',
      setActiveTab: () => { },
      showWelcomeModal: false,
      welcomeUserName: '',
      closeWelcomeModal: () => { },
      triggerWelcome: () => { },
      login: async () => ({ success: false }),
      register: async () => ({ success: false }),
      resetPassword: async () => ({ success: false }),
      googleLogin: async () => ({ success: false }),
      logout: () => { },
      updateUserProfile: () => { },
      addXpAndPoints: () => { }
    };
  }
  return context;
};
