"use client";
import { updateAdminProfile, type AdminProfile } from "@/lib/supabase/admin";
import { uploadAvatar } from "@/lib/supabase/storage";
import Image from "next/image";
import posthog from "posthog-js";
import React, { useRef, useState } from "react";
import { useModal } from "../../hooks/useModal";
import Input from "../form/input/InputField";
import Label from "../form/Label";
import Button from "../ui/button/Button";
import { Modal } from "../ui/modal";

interface UserMetaCardProps {
  profile: AdminProfile | null;
  email: string;
  onProfileUpdate: (profile: AdminProfile) => void;
}

export default function UserMetaCard({ profile, email, onProfileUpdate }: UserMetaCardProps) {
  const { isOpen, openModal, closeModal } = useModal();
  const [name, setName] = useState(profile?.name ?? "");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayName = profile?.name ?? email.split("@")[0] ?? "Admin";
  const displayAvatar = avatarPreview ?? profile?.avatar ?? null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be less than 5MB");
      return;
    }

    setError(null);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (!profile?.userId) return;

    setSaving(true);
    setError(null);

    try {
      let avatarUrl = profile.avatar ?? undefined;

      if (avatarFile) {
        avatarUrl = await uploadAvatar(profile.userId, avatarFile);
      }

      const updated = await updateAdminProfile(profile.userId, {
        name: name || undefined,
        avatar: avatarUrl,
      });

      onProfileUpdate(updated);
      setAvatarFile(null);
      setAvatarPreview(null);
      closeModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save profile");
      posthog.captureException(err, {
        email,
        profile,
        routeGroup: 'admin',
        component: 'UserMetaCard'
      })
    } finally {
      setSaving(false);
    }
  };

  const handleModalOpen = () => {
    setName(profile?.name ?? "");
    setAvatarPreview(null);
    setAvatarFile(null);
    setError(null);
    openModal();
  };

  const handleModalClose = () => {
    setAvatarPreview(null);
    setAvatarFile(null);
    setError(null);
    closeModal();
  };

  return (
    <>
      <div className="p-5 border border-gray-200 rounded-2xl dark:border-gray-800 lg:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-col items-center w-full gap-6 xl:flex-row">
            <div className="w-20 h-20 overflow-hidden border border-gray-200 rounded-full dark:border-gray-800 bg-gray-100 dark:bg-gray-800">
              {displayAvatar ? (
                <Image
                  width={80}
                  height={80}
                  src={displayAvatar}
                  alt="user"
                  className="object-cover w-full h-full"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-2xl font-semibold text-gray-400 dark:text-gray-500">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="order-3 xl:order-2">
              <h4 className="mb-2 text-lg font-semibold text-center text-gray-800 dark:text-white/90 xl:text-left">
                {displayName}
              </h4>
              <div className="flex flex-col items-center gap-1 text-center xl:flex-row xl:gap-3 xl:text-left">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {email}
                </p>
              </div>
            </div>
            {/* Social links hidden for now */}
            {/* <div className="flex items-center order-2 gap-2 grow xl:order-3 xl:justify-end">
              ... social link buttons ...
            </div> */}
          </div>
          <button
            onClick={handleModalOpen}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-theme-xs hover:bg-gray-50 hover:text-gray-800 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-white/[0.03] dark:hover:text-gray-200 lg:inline-flex lg:w-auto"
          >
            <svg
              className="fill-current"
              width="18"
              height="18"
              viewBox="0 0 18 18"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M15.0911 2.78206C14.2125 1.90338 12.7878 1.90338 11.9092 2.78206L4.57524 10.116C4.26682 10.4244 4.0547 10.8158 3.96468 11.2426L3.31231 14.3352C3.25997 14.5833 3.33653 14.841 3.51583 15.0203C3.69512 15.1996 3.95286 15.2761 4.20096 15.2238L7.29355 14.5714C7.72031 14.4814 8.11172 14.2693 8.42013 13.9609L15.7541 6.62695C16.6327 5.74827 16.6327 4.32365 15.7541 3.44497L15.0911 2.78206ZM12.9698 3.84272C13.2627 3.54982 13.7376 3.54982 14.0305 3.84272L14.6934 4.50563C14.9863 4.79852 14.9863 5.2734 14.6934 5.56629L14.044 6.21573L12.3204 4.49215L12.9698 3.84272ZM11.2597 5.55281L5.6359 11.1766C5.53309 11.2794 5.46238 11.4099 5.43238 11.5522L5.01758 13.5185L6.98394 13.1037C7.1262 13.0737 7.25666 13.003 7.35947 12.9002L12.9833 7.27639L11.2597 5.55281Z"
                fill=""
              />
            </svg>
            Edit
          </button>
        </div>
      </div>
      <Modal isOpen={isOpen} onClose={handleModalClose} className="max-w-[500px] m-4">
        <div className="no-scrollbar relative w-full max-w-[500px] overflow-y-auto rounded-3xl bg-white p-4 dark:bg-gray-900 lg:p-11">
          <div className="px-2 pr-14">
            <h4 className="mb-2 text-2xl font-semibold text-gray-800 dark:text-white/90">
              Edit Profile
            </h4>
            <p className="mb-6 text-sm text-gray-500 dark:text-gray-400 lg:mb-7">
              Update your profile photo and display name.
            </p>
          </div>
          <div className="flex flex-col gap-6 px-2">
            {/* Avatar Upload */}
            <div className="flex flex-col items-center gap-4">
              <div className="relative w-24 h-24">
                <div className="w-24 h-24 overflow-hidden border-2 border-gray-200 rounded-full dark:border-gray-700 bg-gray-100 dark:bg-gray-800">
                  {(avatarPreview ?? profile?.avatar) ? (
                    <Image
                      width={96}
                      height={96}
                      src={avatarPreview ?? profile?.avatar ?? ""}
                      alt="avatar preview"
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl font-semibold text-gray-400 dark:text-gray-500">
                      {(name || displayName).charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 p-2 bg-white dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <svg className="w-4 h-4 text-gray-600 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Click the camera icon to upload a new photo
              </p>
            </div>

            {/* Name Input */}
            <div>
              <Label>Display Name</Label>
              <Input
                type="text"
                // @TODO: Property 'value' does not exist on type 'IntrinsicAttributes & InputProps'.
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
              />
            </div>

            {error && (
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            )}

            <div className="flex items-center gap-3 mt-2 lg:justify-end">
              <Button size="sm" variant="outline" onClick={handleModalClose} disabled={saving}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </>
  );
}
