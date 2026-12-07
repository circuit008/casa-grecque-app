import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { deleteAccount as deleteAccountRequest, updateAccountProfile } from '../api';
import { Header } from '../components/AppShell';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { useNativeBack } from '../context/NativeBackContext';
import { apiErrorMessage } from '../lib/utils';

export default function AccountDetailsPage() {
  const { user, loading, updateProfile, signOut } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      name: user.name || '',
      phone: user.phone || '',
      address: user.address || '',
    });
  }, [user]);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  const cancelEditing = () => {
    setForm({
      name: user.name || '',
      phone: user.phone || '',
      address: user.address || '',
    });
    setEditing(false);
  };

  const handleBack = () => {
    if (deleting || saving) {
      toast.info(t(saving ? 'savingAccountDetails' : 'deletingAccount'));
      return;
    }
    if (confirmDelete) {
      setConfirmDelete(false);
    } else if (editing) {
      const changed = form.name !== (user.name || '') || form.phone !== (user.phone || '') || form.address !== (user.address || '');
      if (!changed || window.confirm(t('discardAccountChanges'))) cancelEditing();
    } else {
      navigate('/plus');
    }
  };
  useNativeBack(handleBack, editing || confirmDelete, 1);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await updateAccountProfile({
        name: form.name.trim(),
        phone: form.phone.trim() || null,
        address: form.address.trim() || null,
      });
      updateProfile(result.user);
      setEditing(false);
      toast.success(t('accountDetailsUpdated'));
    } catch (error) {
      toast.error(t(apiErrorMessage(error, 'Une erreur est survenue.')));
    } finally {
      setSaving(false);
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await deleteAccountRequest();
      signOut();
      toast.success(t('accountDeleted'));
      navigate('/plus', { replace: true });
    } catch (error) {
      toast.error(t(apiErrorMessage(error, 'accountDeleteError')));
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div data-testid="account-details-page">
        <Header title="accountDetails" subtitle="accountDetailsDetail" back backTo="/plus" />
        <div className="mx-4 mt-4 h-32 animate-pulse rounded-2xl bg-[#F5EFE4]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div data-testid="account-details-page">
        <Header title="accountDetails" subtitle="accountDetailsDetail" back backTo="/plus" />
        <section className="mx-4 mt-4 rounded-2xl border border-[#EBE0C8] bg-white p-4">
          <p className="text-sm text-[#6B6154]">{t('signInToEditAccount')}</p>
          <Link
            to="/compte"
            className="mt-4 flex min-h-11 items-center justify-center rounded-full bg-[#1F1A15] text-sm font-bold text-white"
          >
            {t('signIn')}
          </Link>
          <Link
            to="/compte?mode=signup"
            className="mt-2 flex min-h-11 items-center justify-center rounded-full border border-[#EBE0C8] bg-white text-sm font-bold text-[#1F1A15]"
          >
            {t('createAccount')}
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div data-testid="account-details-page">
      <Header title="accountDetails" subtitle="accountDetailsDetail" back backTo="/plus" onBack={handleBack} />

      {!editing ? (
        <section className="mx-4 mt-4 rounded-2xl border border-[#EBE0C8] bg-white p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display font-bold text-[#1F1A15]">{t('personalDetails')}</h2>
            <button
              type="button"
              data-testid="account-details-edit"
              onClick={() => setEditing(true)}
              className="min-h-10 shrink-0 rounded-full border border-[#EBE0C8] px-4 text-sm font-bold text-[#1F1A15]"
            >
              {t('editAccountDetails')}
            </button>
          </div>
          <dl className="space-y-3">
            {[
              ['profileName', user.name],
              ['profileEmail', user.email],
              ['profilePhone', user.phone],
              ['profileAddress', user.address],
            ].map(([label, value]) => (
              <div key={label} className="border-b border-[#F0EAE0] pb-2 last:border-0 last:pb-0">
                <dt className="text-xs font-bold text-[#6B6154]">{t(label)}</dt>
                <dd className="mt-1 break-words text-sm text-[#1F1A15]">{value || t('profileNotProvided')}</dd>
                {label === 'profileEmail' && (
                  <p className="mt-1 text-xs text-[#8A7E70]">{t('emailCannotBeChanged')}</p>
                )}
              </div>
            ))}
          </dl>
        </section>
      ) : (
        <form onSubmit={submit} className="mx-4 mt-4 space-y-4 rounded-2xl border border-[#EBE0C8] bg-white p-4">
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#6B6154]">{t('profileName')}</span>
            <input
              data-testid="account-details-name"
              value={form.name}
              onChange={set('name')}
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              className="min-h-11 w-full rounded-xl border border-[#EBE0C8] px-3 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#6B6154]">{t('profileEmail')}</span>
            <input
              value={user.email || ''}
              readOnly
              type="email"
              autoComplete="email"
              className="min-h-11 w-full rounded-xl border border-[#EBE0C8] bg-[#F5EFE4] px-3 text-sm text-[#6B6154]"
            />
            <span className="mt-1 block text-xs text-[#8A7E70]">{t('emailCannotBeChanged')}</span>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#6B6154]">{t('profilePhone')}</span>
            <input
              data-testid="account-details-phone"
              value={form.phone}
              onChange={set('phone')}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={20}
              className="min-h-11 w-full rounded-xl border border-[#EBE0C8] px-3 text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-[#6B6154]">{t('profileAddressOptional')}</span>
            <input
              data-testid="account-details-address"
              value={form.address}
              onChange={set('address')}
              autoComplete="street-address"
              maxLength={180}
              className="min-h-11 w-full rounded-xl border border-[#EBE0C8] px-3 text-sm"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              data-testid="account-details-cancel"
              onClick={cancelEditing}
              disabled={saving}
              className="min-h-11 flex-1 rounded-full border border-[#EBE0C8] text-sm font-bold text-[#1F1A15] disabled:opacity-60"
            >
              {t('cancelAccountEdit')}
            </button>
            <button
              type="submit"
              data-testid="account-details-save"
              disabled={saving}
              className="min-h-11 flex-1 rounded-full bg-[#1F1A15] text-sm font-bold text-white disabled:opacity-60"
            >
              {t(saving ? 'savingAccountDetails' : 'saveAccountDetails')}
            </button>
          </div>
        </form>
      )}

      <section className="mx-4 mb-8 mt-6 rounded-2xl border border-[#E8C7C4] bg-white p-4">
        <h2 className="font-display font-bold text-[#8B1E2B]">{t('deleteAccountTitle')}</h2>
        <p className="mt-2 text-xs leading-relaxed text-[#6B6154]">{t('deleteAccountWarning')}</p>
        {!confirmDelete ? (
          <button
            type="button"
            data-testid="account-delete-start"
            onClick={() => setConfirmDelete(true)}
            className="mt-4 min-h-11 w-full rounded-full border border-[#8B1E2B] text-sm font-bold text-[#8B1E2B]"
          >
            {t('deleteAccountTitle')}
          </button>
        ) : (
          <div className="mt-4 rounded-xl bg-[#FBF7F0] p-3" data-testid="account-delete-confirm">
            <p className="text-sm font-semibold text-[#1F1A15]">{t('deleteAccountConfirm')}</p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="min-h-11 flex-1 rounded-full border border-[#EBE0C8] text-sm font-bold text-[#1F1A15] disabled:opacity-60"
              >
                {t('keepAccount')}
              </button>
              <button
                type="button"
                data-testid="account-delete-confirm-button"
                onClick={deleteAccount}
                disabled={deleting}
                className="min-h-11 flex-1 rounded-full bg-[#8B1E2B] text-sm font-bold text-white disabled:opacity-60"
              >
                {t(deleting ? 'deletingAccount' : 'deleteAccountButton')}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
