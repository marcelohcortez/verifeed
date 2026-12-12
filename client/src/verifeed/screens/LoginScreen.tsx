import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { ThemeMode } from '../types';
import { BrandLogo, Button, InputField } from '../components/ui';

interface LoginScreenProps {
  // Resolves on success, rejects with an Error whose message is shown to the user.
  onSignIn: (username: string, password: string) => Promise<void>;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onSignIn,
  theme,
  onToggleTheme,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!username.trim() || !password.trim()) {
      setError('Enter both your admin username and password.');
      return;
    }

    setLoading(true);
    try {
      await onSignIn(username.trim(), password);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Could not sign in. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#FAF9F6] dark:bg-[#0C0D10] text-[#141413] dark:text-[#F3F4F6] px-4 py-6">
      <div className="flex justify-end max-w-5xl w-full mx-auto">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="min-h-[40px] px-3 inline-flex items-center gap-2 rounded-lg border border-[#E6E4DF] dark:border-[#232730] bg-white dark:bg-[#14161B] text-xs font-medium text-[#5E5C56] dark:text-[#9CA3AF] hover:text-[#141413] dark:hover:text-[#F3F4F6] cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{theme === 'dark' ? 'Light theme' : 'Dark theme'}</span>
        </button>
      </div>

      <main className="w-full max-w-[400px] mx-auto my-auto py-8">
        <div className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-6 sm:p-8 shadow-xs">
          <div className="mb-6">
            <BrandLogo />
            <p className="mt-3 text-sm text-[#5E5C56] dark:text-[#9CA3AF] leading-relaxed">
              Sign in to review verified stories, manage sources, and trigger daily cross-checks.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3 rounded-lg border border-[#FECACA] dark:border-[#991B1B]/60 bg-[#FEF2F2] dark:bg-[#450A0A]/40 text-xs text-[#991B1B] dark:text-[#FCA5A5]"
            >
              <AlertCircle className="w-4 h-4 text-[#B91C1C] dark:text-[#F87171] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <InputField
              label="Username"
              htmlFor="login-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              required
            />

            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#141413] dark:text-[#E5E7EB]"
              >
                Password<span className="text-[#B91C1C] dark:text-[#F87171] ml-0.5">*</span>
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full min-h-[44px] md:min-h-[40px] pl-3 pr-10 py-2 text-sm rounded-lg bg-white dark:bg-[#0F1115] text-[#141413] dark:text-[#F3F4F6] placeholder:text-[#8C8982] border border-[#E6E4DF] dark:border-[#232730] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded text-[#5E5C56] hover:text-[#141413] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" loading={loading} className="w-full mt-2">
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

        </div>
      </main>

      <footer className="text-center text-xs text-[#8C8982] dark:text-[#6B7280]">
        VeriFeed · Personal News Verification
      </footer>
    </div>
  );
};
