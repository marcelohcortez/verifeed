import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { Button, InputField } from '../components/ui';

interface AdminScreenProps {
  username: string;
  // Rejects with an Error whose message is shown under the form.
  onUpdate: (change: { currentPassword: string; username?: string; newPassword?: string }) => Promise<void>;
  onSignOut: () => void;
}

const card = 'bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-5 sm:p-6 space-y-4';
const heading = 'font-serif text-lg font-semibold text-[#141413] dark:text-[#F3F4F6]';
const note = 'text-xs text-[#5E5C56] dark:text-[#9CA3AF]';

function errorText(error: unknown) {
  if (!(error instanceof Error)) return 'Could not save. Try again.';
  // Input validation errors arrive as a JSON list; show the first message.
  try { const parsed = JSON.parse(error.message); if (Array.isArray(parsed) && parsed[0]?.message) return String(parsed[0].message); } catch { /* plain message */ }
  return error.message;
}

export const AdminScreen: React.FC<AdminScreenProps> = ({ username, onUpdate, onSignOut }) => {
  const [newUsername, setNewUsername] = useState('');
  const [usernamePassword, setUsernamePassword] = useState('');
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [saving, setSaving] = useState<'username' | 'password' | null>(null);

  const submitUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    setUsernameError(null);
    if (newUsername.trim().length < 3) return setUsernameError('Username needs at least 3 characters.');
    if (!usernamePassword) return setUsernameError('Enter your current password.');
    setSaving('username');
    try {
      await onUpdate({ currentPassword: usernamePassword, username: newUsername.trim() });
      setNewUsername('');
      setUsernamePassword('');
    } catch (error) {
      setUsernameError(errorText(error));
    } finally {
      setSaving(null);
    }
  };

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!currentPassword) return setPasswordError('Enter your current password.');
    if (newPassword.length < 10) return setPasswordError('New password needs at least 10 characters.');
    if (newPassword !== confirmPassword) return setPasswordError('The new passwords do not match.');
    setSaving('password');
    try {
      await onUpdate({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setPasswordError(errorText(error));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-6 max-w-xl">
      <header>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#141413] dark:text-[#F3F4F6]">Admin</h1>
        <p className="mt-1 text-sm text-[#5E5C56] dark:text-[#9CA3AF]">
          Signed in as <span className="font-semibold">{username}</span>. Changing your username or password signs out your other devices.
        </p>
      </header>

      <form onSubmit={submitUsername} className={card} noValidate>
        <h2 className={heading}>Change username</h2>
        <InputField label="New username" htmlFor="admin-new-username" autoComplete="username" autoCapitalize="none" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} />
        <InputField label="Current password" htmlFor="admin-username-password" type="password" autoComplete="current-password" value={usernamePassword} onChange={(e) => setUsernamePassword(e.target.value)} />
        {usernameError && <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#F87171]">{usernameError}</p>}
        <Button type="submit" loading={saving === 'username'} disabled={saving !== null}>Save username</Button>
      </form>

      <form onSubmit={submitPassword} className={card} noValidate>
        <h2 className={heading}>Change password</h2>
        <InputField label="Current password" htmlFor="admin-current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        <InputField label="New password" htmlFor="admin-new-password" type="password" autoComplete="new-password" hint="At least 10 characters." value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        <InputField label="Confirm new password" htmlFor="admin-confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
        {passwordError && <p role="alert" className="text-xs text-[#B91C1C] dark:text-[#F87171]">{passwordError}</p>}
        <Button type="submit" loading={saving === 'password'} disabled={saving !== null}>Save password</Button>
      </form>

      <section className={card}>
        <h2 className={heading}>Session</h2>
        <p className={note}>Log out of VeriFeed on this device.</p>
        <Button variant="outline" icon={<LogOut className="w-4 h-4" />} onClick={onSignOut}>Log out</Button>
      </section>
    </div>
  );
};
