import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Check, Trash2, UserRound, X } from 'lucide-react';
import { getRoleLabel } from '../data/users';
import { STRINGS } from '../i18n';
import type { Language, UserProfile, UserRole } from '../types';

interface ProfileModalProps {
  lang: Language;
  username: string;
  role: UserRole;
  profile?: UserProfile;
  onSave: (profile: UserProfile) => void;
  onClose: () => void;
}

function resizeImageToDataUrl(file: File, maxSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('img_failed'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileModal({
  lang,
  username,
  role,
  profile,
  onSave,
  onClose,
}: ProfileModalProps) {
  const t = STRINGS[lang];
  const fileRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(
    profile?.displayName ?? username
  );
  const [designation, setDesignation] = useState(
    profile?.designation ?? getRoleLabel(role, lang)
  );
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(
    profile?.photoDataUrl
  );
  const [photoError, setPhotoError] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(false);
    try {
      const dataUrl = await resizeImageToDataUrl(file, 256);
      setPhotoDataUrl(dataUrl);
    } catch {
      setPhotoError(true);
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next: UserProfile = {
      username,
      displayName: displayName.trim() || username,
      designation: designation.trim() || getRoleLabel(role, lang),
      phone: phone.trim() || undefined,
      address: address.trim() || undefined,
      photoDataUrl,
      updatedAt: new Date().toISOString(),
    };
    onSave(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3.5 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={t.profileTitle}
    >
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[1.5px] animate-fade-in"
      />

      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-[430px] max-h-[92dvh] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-sheet-up"
      >
        <div className="px-4 py-3 border-b border-[#E6E9E4] flex items-center justify-between">
          <div>
            <h2 className="text-[17px] font-bold text-[#111814]">
              {t.profileTitle}
            </h2>
            <p className="text-[11.5px] text-[#5B655F]">@{username}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#525D56] hover:bg-[#F3F4F1]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Avatar Upload */}
          <div className="flex flex-col items-center text-center gap-2.5">
            <div className="relative">
              {photoDataUrl ? (
                <img
                  src={photoDataUrl}
                  alt={displayName}
                  className="w-24 h-24 rounded-full object-cover border-[3px] border-[#0B6B46] shadow-sm"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-[#EFFAF4] border-2 border-dashed border-[#0B6B46]/50 flex items-center justify-center text-[#0B6B46]">
                  <UserRound className="w-10 h-10" />
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label={t.profileUploadPhoto}
                className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-[#0B6B46] text-white border-2 border-white shadow-md flex items-center justify-center active:scale-95 transition-transform"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="h-8 px-3 rounded-lg bg-[#EFFAF4] border border-[#B7E2C9] text-[#0B6B46] text-[12px] font-bold"
              >
                {t.profileUploadPhoto}
              </button>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => setPhotoDataUrl(undefined)}
                  className="h-8 px-2.5 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] text-[#B42318] text-[12px] font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.profileRemovePhoto}</span>
                </button>
              )}
            </div>

            <p className="text-[11.5px] text-[#6B756F] max-w-[260px]">
              {t.profilePhotoHint}
            </p>
            {photoError && (
              <p className="text-[12px] font-semibold text-[#B42318]">
                {t.profilePhotoTooLarge}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block text-[12.5px] font-bold text-[#111814] mb-1"
              >
                {t.profileDisplayName}
              </label>
              <input
                id="profile-display-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#F8F9F7] border border-[#DCE0D9] text-[14px] font-medium focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-designation"
                className="block text-[12.5px] font-bold text-[#111814] mb-1"
              >
                {t.profileDesignation}
              </label>
              <input
                id="profile-designation"
                type="text"
                required
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#F8F9F7] border border-[#DCE0D9] text-[14px] font-medium focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="block text-[12.5px] font-bold text-[#111814] mb-1"
              >
                {t.profilePhone}
              </label>
              <input
                id="profile-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XX-XXXXXX"
                className="w-full h-11 px-3 rounded-xl bg-[#F8F9F7] border border-[#DCE0D9] text-[14px] font-medium focus:outline-none focus:bg-white focus:border-[#0B6B46]"
              />
            </div>

            <div>
              <label
                htmlFor="profile-address"
                className="block text-[12.5px] font-bold text-[#111814] mb-1"
              >
                {t.profileAddress}
              </label>
              <textarea
                id="profile-address"
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F8F9F7] border border-[#DCE0D9] text-[13.5px] focus:outline-none focus:bg-white focus:border-[#0B6B46] resize-none"
              />
            </div>
          </div>
        </div>

        <div className="p-3 bg-[#F8F9F7] border-t border-[#E6E9E4] grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-white border border-[#DCE0D9] text-[#111814] text-[14px] font-semibold"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            className="h-11 rounded-xl bg-[#0B6B46] text-white text-[14px] font-bold flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>{t.profileSaveBtn}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
