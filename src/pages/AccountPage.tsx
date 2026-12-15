import React, { useEffect, useState } from 'react';
import { useClerk, useUser } from '@clerk/react';
import { useMutation } from 'convex/react';
import {
  ArrowLeft,
  Building2,
  Camera,
  ChevronRight,
  Globe,
  GraduationCap,
  Heart,
  Lock,
  LogOut,
  Phone,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { UserProfile } from '../components/Navbar';
import {
  Avatar,
  Badge,
  Button,
  CardHeader,
  ConfirmDialog,
  FormField,
  Input,
  StatusMessage,
  Surface,
} from '../components/ui';
import { Listing } from '../types';
import { SupportedLocale } from '../utils/formatters';

interface AccountPageProps {
  currentUser: UserProfile | null;
  onBack: () => void;
  locale: SupportedLocale;
  savedListings?: Listing[];
  onSelectListing?: (listing: Listing) => void;
  onRemoveSaved?: (id: string) => void;
  onRequireLogin: () => void;
  onUpdateUser: (user: UserProfile) => void;
  onOpenListPlace?: () => void;
  onLogout: () => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  currentUser,
  onBack,
  locale = 'en',
  savedListings = [],
  onRequireLogin,
  onUpdateUser,
  onLogout,
}) => {
  const { user: clerkUser } = useUser();
  const clerk = useClerk();
  const upsertProfile = useMutation(api.profiles.upsertProfile);

  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [university, setUniversity] = useState(currentUser?.university || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);
  const [profileErrorMsg, setProfileErrorMsg] = useState<string | null>(null);

  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    document.title = locale === 'pl' ? 'Ustawienia konta | Relok8' : 'Account settings | Relok8';
  }, [locale]);

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.name || '');
      setPhone(currentUser.phone || '');
      setUniversity(currentUser.university || '');
    }
  }, [currentUser]);

  const uploadPhoto = async (file: File) => {
    if (!clerkUser || !currentUser) return;
    setPhotoError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setPhotoError(locale === 'pl' ? 'Wybierz JPG, PNG lub WebP do 5 MB.' : 'Choose a JPG, PNG or WebP image up to 5 MB.');
      return;
    }
    setIsUploadingPhoto(true);
    try {
      await clerkUser.setProfileImage({ file });
      await clerkUser.reload();
      onUpdateUser({ ...currentUser, avatar: clerkUser.imageUrl });
    } catch {
      setPhotoError(locale === 'pl' ? 'Nie udało się zapisać zdjęcia. Spróbuj ponownie.' : 'Could not save your photo. Try again.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !clerkUser) {
      setProfileErrorMsg(locale === 'pl' ? 'Zaloguj się, aby zaktualizować profil.' : 'Sign in to update your profile.');
      return;
    }

    const normalizedName = fullName.trim().replace(/\s+/g, ' ');
    if (
      normalizedName.split(' ').length < 2 ||
      normalizedName.length > 150 ||
      ['name unavailable', 'relok8 member', 'add your name'].includes(normalizedName.toLowerCase())
    ) {
      setProfileErrorMsg(locale === 'pl' ? 'Podaj imię i nazwisko.' : 'Enter your first and last name.');
      return;
    }
    setIsSavingProfile(true);
    setProfileSuccessMsg(null);
    setProfileErrorMsg(null);

    try {
      await upsertProfile({ userId: clerkUser.id, fullName: normalizedName, phoneNumber: phone, university });
      onUpdateUser({ ...currentUser, name: normalizedName, phone, university });
      setProfileSuccessMsg(
        locale === 'pl' ? 'Ustawienia konta zostały zapisane pomyślnie.' : 'Account details saved successfully.',
      );
      setTimeout(() => setProfileSuccessMsg(null), 4000);
    } catch (err: any) {
      setProfileErrorMsg(
        err?.message || (locale === 'pl' ? 'Wystąpił błąd podczas zapisywania.' : 'Error updating profile details.'),
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    setDeleteError(null);
    try {
      if (clerkUser) {
        await clerkUser.delete();
      }
      try {
        await clerk.signOut();
      } catch {
        // Ignore sign-out errors after account deletion
      }
      localStorage.removeItem('r8_user');
      setShowDeleteConfirm(false);
      onLogout();
    } catch (err: any) {
      setDeleteError(
        err?.errors?.[0]?.longMessage ||
          err?.errors?.[0]?.message ||
          err?.message ||
          (locale === 'pl' ? 'Nie udało się usunąć konta.' : 'Failed to delete account.'),
      );
      setIsDeletingAccount(false);
    }
  };

  const handleLanguageSwitch = (targetLocale: SupportedLocale) => {
    if (targetLocale === locale) return;
    const target = targetLocale === 'pl' ? '/pl/account' : '/account';
    window.history.pushState({}, '', target);
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  if (!currentUser) {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] pb-20">
        <div className="max-w-xl mx-auto px-4 pt-16 sm:pt-20 text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[var(--color-secondary)] border border-[var(--color-info-border)] flex items-center justify-center mx-auto text-[var(--color-primary)]">
            <User className="w-8 h-8" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--color-text)] tracking-tight">
              {locale === 'pl' ? 'Ustawienia konta' : 'Account settings'}
            </h1>
            <p className="text-sm text-[var(--color-text-muted)] max-w-md mx-auto leading-relaxed">
              {locale === 'pl'
                ? 'Zaloguj się do swojego konta, aby zarządzać danymi osobowymi, preferencjami i ustawieniami bezpieczeństwa.'
                : 'Sign in to your account to manage your profile details, contact preferences, and security settings.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button variant="primary" fullWidth className="sm:w-auto" onClick={onRequireLogin}>
              {locale === 'pl' ? 'Zaloguj się' : 'Sign in to account'}
            </Button>
            <Button variant="secondary" fullWidth className="sm:w-auto" onClick={onBack}>
              {locale === 'pl' ? 'Wróć do przeglądania' : 'Back to explore'}
            </Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] pb-36 sm:pb-24 text-left">
      <div className="r8-motion-page max-w-[var(--container-narrow)] mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="md"
            leadingIcon={<ArrowLeft className="w-4 h-4" />}
            onClick={onBack}
          >
            {locale === 'pl' ? 'Wróć do przeglądania' : 'Back to explore'}
          </Button>

          <Button
            variant="ghost"
            size="md"
            leadingIcon={<Heart className="w-4 h-4 text-rose-600 fill-rose-600" />}
            onClick={() => {
              const target = locale === 'pl' ? '/pl/saved' : '/saved';
              window.history.pushState({}, '', target);
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
          >
            <span>{locale === 'pl' ? 'Zapisane pokoje' : 'Saved rooms'}</span>
            <Badge tone="neutral" className="ml-1 tnum">
              {savedListings.length}
            </Badge>
          </Button>
        </div>

        <Surface padding="lg" elevation="xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative shrink-0">
                <Avatar name={currentUser.name} src={currentUser.avatar} size="lg" />
                <label className="absolute -bottom-1 -right-1 inline-flex min-h-9 min-w-9 items-center justify-center rounded-full bg-[var(--color-primary)] text-white p-2 shadow-md ring-2 ring-white cursor-pointer focus-within:ring-[var(--color-primary)]">
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span className="sr-only">
                    {locale === 'pl' ? 'Zmień zdjęcie profilowe' : 'Change profile photo'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={isUploadingPhoto || !clerkUser}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) void uploadPhoto(file);
                    }}
                  />
                </label>
              </div>

              <div className="min-w-0 space-y-1">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--color-text)] tracking-tight truncate">
                  {currentUser.name}
                </h1>
                <p className="text-xs sm:text-sm text-[var(--color-text-muted)] truncate">{currentUser.email}</p>
                <div className="pt-0.5">
                  <Badge tone="success" dot>
                    {locale === 'pl' ? 'Konto aktywne' : 'Account active'}
                  </Badge>
                </div>
              </div>
            </div>

            <Button
              variant="secondary"
              size="md"
              loading={isSigningOut}
              loadingText={locale === 'pl' ? 'Wylogowywanie…' : 'Signing out…'}
              leadingIcon={<LogOut className="w-4 h-4 text-[var(--color-danger)]" />}
              onClick={async () => {
                setIsSigningOut(true);
                try {
                  await clerk.signOut();
                  onLogout();
                } catch {
                  setPhotoError(locale === 'pl' ? 'Nie udało się wylogować.' : 'Could not sign out. Try again.');
                } finally {
                  setIsSigningOut(false);
                }
              }}
              className="border-[var(--color-danger-border)] text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] self-start sm:self-auto"
            >
              {locale === 'pl' ? 'Wyloguj się' : 'Sign out'}
            </Button>
          </div>
        </Surface>

        {(isUploadingPhoto || photoError) && (
          <StatusMessage tone={photoError ? 'error' : 'info'}>
            {photoError || (locale === 'pl' ? 'Zapisywanie zdjęcia…' : 'Uploading photo…')}
          </StatusMessage>
        )}

        <Surface tone="primary" padding="lg" elevation="xs" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[var(--color-primary)] text-white shrink-0 mt-0.5">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-[var(--color-text)]">
                {locale === 'pl' ? 'Pulpit wynajmującego' : 'Landlord dashboard'}
              </h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                {locale === 'pl'
                  ? 'Zarządzaj lokalami powiązanymi z Twoim adresem e-mail i przeglądaj prośby o zgodę na przejęcie najmu.'
                  : 'Manage properties registered under your email and review requests for landlord approval of a lease takeover.'}
              </p>
            </div>
          </div>

          <Button
            variant="primary"
            size="md"
            trailingIcon={<ChevronRight className="w-4 h-4" />}
            onClick={() => {
              const target = locale === 'pl' ? '/pl/landlord' : '/landlord';
              window.history.pushState({}, '', target);
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="self-start sm:self-auto shrink-0"
          >
            {locale === 'pl' ? 'Otwórz pulpit' : 'Open dashboard'}
          </Button>
        </Surface>

        <Surface padding="lg" elevation="xs" className="space-y-5">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <User className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                <span>{locale === 'pl' ? 'Dane osobowe' : 'Personal information'}</span>
              </span>
            }
            description={
              locale === 'pl'
                ? 'Twoje podstawowe dane kontaktowe widoczne przy zgłoszeniach do cesji umowy najmu.'
                : 'Your contact details used when submitting lease takeover requests or contacting tenants.'
            }
          />

          {profileSuccessMsg && <StatusMessage tone="success">{profileSuccessMsg}</StatusMessage>}
          {profileErrorMsg && <StatusMessage tone="error">{profileErrorMsg}</StatusMessage>}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label={locale === 'pl' ? 'Imię i nazwisko' : 'Full name'}
                htmlFor="account-full-name"
                required
              >
                <Input
                  id="account-full-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Maria Kowalska"
                />
              </FormField>

              <FormField
                label={locale === 'pl' ? 'Adres e-mail' : 'Email address'}
                htmlFor="account-email"
                hint={locale === 'pl' ? 'Główny login' : 'Primary login'}
              >
                <Input
                  id="account-email"
                  type="email"
                  disabled
                  value={currentUser.email}
                  trailingAddon={<Lock className="w-3.5 h-3.5" aria-hidden="true" />}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label={locale === 'pl' ? 'Numer telefonu / WhatsApp' : 'Phone / WhatsApp'}
                htmlFor="account-phone"
              >
                <Input
                  id="account-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/[^0-9+ ]/g, ''))}
                  placeholder="+48 123 456 789"
                  leadingIcon={<Phone className="w-4 h-4" />}
                />
              </FormField>

              <FormField
                label={locale === 'pl' ? 'Uczelnia lub miejsce pracy' : 'University or workplace'}
                htmlFor="account-university"
              >
                <Input
                  id="account-university"
                  type="text"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="e.g. University of Warsaw"
                  leadingIcon={<GraduationCap className="w-4 h-4" />}
                />
              </FormField>
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                type="submit"
                variant="dark"
                loading={isSavingProfile}
                loadingText={locale === 'pl' ? 'Zapisywanie...' : 'Saving changes...'}
              >
                {locale === 'pl' ? 'Zapisz zmiany' : 'Save changes'}
              </Button>
            </div>
          </form>
        </Surface>

        <Surface padding="lg" elevation="xs" className="space-y-4">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                <span>{locale === 'pl' ? 'Język platformy' : 'Language preference'}</span>
              </span>
            }
            description={
              locale === 'pl'
                ? 'Wybierz język, w którym przeglądasz oferty i umowy.'
                : 'Choose the interface language for browsing listings and legal guides.'
            }
          />

          <div className="grid grid-cols-2 gap-3 max-w-sm">
            <button
              type="button"
              aria-pressed={locale === 'en'}
              onClick={() => handleLanguageSwitch('en')}
              className={`min-h-14 p-3 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                locale === 'en'
                  ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] ring-1 ring-[var(--color-primary)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-bg-subtle)]'
              }`}
            >
              <div className="font-bold text-xs text-[var(--color-text)]">English</div>
              <div className="text-xs text-[var(--color-text-muted)]">Default interface</div>
            </button>

            <button
              type="button"
              aria-pressed={locale === 'pl'}
              onClick={() => handleLanguageSwitch('pl')}
              className={`min-h-14 p-3 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                locale === 'pl'
                  ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] ring-1 ring-[var(--color-primary)]'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-bg-subtle)]'
              }`}
            >
              <div className="font-bold text-xs text-[var(--color-text)]">Polski</div>
              <div className="text-xs text-[var(--color-text-muted)]">Polska wersja</div>
            </button>
          </div>
        </Surface>

        <Surface padding="lg" elevation="xs" className="space-y-4">
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-[var(--color-primary)]" aria-hidden="true" />
                <span>{locale === 'pl' ? 'Bezpieczeństwo i hasło' : 'Account security'}</span>
              </span>
            }
            description={
              locale === 'pl'
                ? 'Zarządzaj swoim hasłem logowania i zabezpieczeniami konta.'
                : 'Update your password and manage security credentials.'
            }
          />

          <p className="text-sm text-[var(--color-text-muted)]">
            {locale === 'pl'
              ? 'Zarządzaj zweryfikowanymi adresami email, hasłem, połączonymi kontami i sesjami w bezpiecznych ustawieniach konta.'
              : 'Manage verified email addresses, your password, connected accounts and sessions in secure account settings.'}
          </p>

          <Button variant="dark" onClick={() => clerk.openUserProfile()}>
            {locale === 'pl' ? 'Otwórz ustawienia bezpieczeństwa' : 'Manage sign-in & security'}
          </Button>

          {clerkUser && (
            <Surface tone="subtle" padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[var(--color-text)]">
                  {locale === 'pl' ? 'Klucze dostępu i urządzenia' : 'Passkeys & devices'}
                </div>
                <div className="text-xs text-[var(--color-text-muted)]">
                  {locale === 'pl'
                    ? 'Zarządzaj uwierzytelnianiem biometrycznym i aktywnymi sesjami logowania.'
                    : 'Manage biometric passkeys and review active sessions via identity provider.'}
                </div>
              </div>
              <Button variant="secondary" onClick={() => clerk.openUserProfile()} className="self-start sm:self-auto shrink-0">
                {locale === 'pl' ? 'Zarządzaj urządzeniami' : 'Manage devices'}
              </Button>
            </Surface>
          )}
        </Surface>

        <Surface padding="lg" elevation="xs" className="border-[var(--color-danger-border)] space-y-4">
          <CardHeader
            title={
              <span className="flex items-center gap-2 text-[var(--color-danger)]">
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                <span>{locale === 'pl' ? 'Usuwanie konta' : 'Delete account'}</span>
              </span>
            }
            description={
              locale === 'pl'
                ? 'Usuń konto logowania i dane edytowalnego profilu. Niektóre zapisy dotyczące najmu, bezpieczeństwa lub innych uczestników mogą zostać zachowane albo zanonimizowane zgodnie z zasadami przechowywania danych.'
                : 'Delete your sign-in account and editable profile information. Housing, safety, or shared records may be retained or anonymized when other participants or retention rules require it.'
            }
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <span className="text-xs text-[var(--color-text-muted)]">
              {locale === 'pl'
                ? 'Po potwierdzonym zdarzeniu od dostawcy logowania Relok8 usuwa dane edytowalnego profilu i wyłącza konto.'
                : 'After a verified identity-provider event, Relok8 removes editable profile data and disables the account.'}
            </span>
            <Button
              variant="secondary"
              onClick={() => {
                setDeleteError(null);
                setShowDeleteConfirm(true);
              }}
              className="border-[var(--color-danger-border)] text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] shrink-0 self-start sm:self-auto"
            >
              {locale === 'pl' ? 'Usuń konto' : 'Delete account'}
            </Button>
          </div>
        </Surface>

        <ConfirmDialog
          open={showDeleteConfirm}
          onClose={() => {
            if (!isDeletingAccount) {
              setShowDeleteConfirm(false);
              setDeleteError(null);
            }
          }}
          onConfirm={handleDeleteAccount}
          title={locale === 'pl' ? 'Usunąć konto?' : 'Delete account?'}
          description={
            locale === 'pl'
              ? 'Czy na pewno chcesz usunąć swoje konto? Tej operacji nie można cofnąć.'
              : 'Are you sure you want to delete your account? This action cannot be undone.'
          }
          confirmLabel={locale === 'pl' ? 'Tak, usuń konto' : 'Yes, delete account'}
          cancelLabel={locale === 'pl' ? 'Anuluj' : 'Cancel'}
          tone="danger"
          loading={isDeletingAccount}
          error={deleteError}
        />
      </div>
    </main>
  );
};
