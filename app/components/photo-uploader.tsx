"use client";

import { useState, type ChangeEvent } from "react";
import Image from "next/image";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type PhotoUploaderProps = {
  userId: string;
  coverUrl?: string | null;
  galleryUrls?: string[];
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_GALLERY_PHOTOS = 8;
const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function PhotoUploader({ userId, coverUrl = "", galleryUrls = [] }: PhotoUploaderProps) {
  const [cover, setCover] = useState(coverUrl ?? "");
  const [gallery, setGallery] = useState(galleryUrls);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    const extension = MIME_EXTENSIONS[file.type];
    if (!extension) throw new Error("Choose a JPG, PNG or WebP image.");
    if (file.size > MAX_FILE_BYTES) throw new Error("Each image must be 5 MB or smaller.");

    const supabase = createSupabaseBrowserClient();
    const path = `${userId}/${crypto.randomUUID()}.${extension}`;
    const { data, error: uploadError } = await supabase.storage
      .from("provider-photos")
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) throw uploadError;
    return supabase.storage.from("provider-photos").getPublicUrl(data.path).data.publicUrl;
  }

  async function removeStoredPhoto(url: string) {
    const marker = "/storage/v1/object/public/provider-photos/";
    const markerIndex = url.indexOf(marker);
    if (markerIndex < 0) return;

    const path = decodeURIComponent(url.slice(markerIndex + marker.length));
    if (!path.startsWith(`${userId}/`)) return;

    const supabase = createSupabaseBrowserClient();
    const { error: removeError } = await supabase.storage.from("provider-photos").remove([path]);
    if (removeError) throw removeError;
  }

  async function handleCoverChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const previousCover = cover;
      const nextCover = await upload(file);
      setCover(nextCover);
      if (previousCover) {
        try {
          await removeStoredPhoto(previousCover);
        } catch {
          setError("The new cover is uploaded, but the previous file could not be deleted.");
        }
      }
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The image could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGalleryChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    const remaining = MAX_GALLERY_PHOTOS - gallery.length;
    if (files.length > remaining) {
      setError(`You can add ${remaining} more gallery image(s).`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const uploaded: string[] = [];
      for (const file of files) uploaded.push(await upload(file));
      setGallery((current) => [...current, ...uploaded]);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "The gallery images could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGalleryRemove(url: string) {
    setBusy(true);
    setError("");
    try {
      await removeStoredPhoto(url);
      setGallery((current) => current.filter((item) => item !== url));
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "The image could not be removed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCoverRemove() {
    if (!cover) return;
    setBusy(true);
    setError("");
    try {
      await removeStoredPhoto(cover);
      setCover("");
    } catch (removeError) {
      setError(removeError instanceof Error ? removeError.message : "The cover photo could not be removed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="photo-uploader" aria-label="Business photos">
      <input type="hidden" name="photo_url" value={cover} />
      <input type="hidden" name="gallery_photo_urls" value={gallery.join("\n")} />
      <div className="photo-uploader-heading">
        <div><strong>Business photos</strong><p>Upload JPG, PNG or WebP images. Maximum 5 MB each; up to 8 gallery photos.</p></div>
        {busy && <span role="status">Working…</span>}
      </div>
      <div className="photo-uploader-controls">
        <label className="photo-upload-control">
          <span>{cover ? "Replace cover photo" : "Upload cover photo"}</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleCoverChange} disabled={busy} />
        </label>
        <label className="photo-upload-control secondary">
          <span>Add gallery photos ({gallery.length}/{MAX_GALLERY_PHOTOS})</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleGalleryChange} disabled={busy || gallery.length >= MAX_GALLERY_PHOTOS} />
        </label>
      </div>
      {cover && <div className="photo-uploader-preview"><Image src={cover} alt="Business cover preview" width={72} height={58} unoptimized /><span>Cover photo uploaded</span><button type="button" onClick={handleCoverRemove} disabled={busy}>Remove</button></div>}
      {gallery.length > 0 && <ul className="photo-uploader-gallery">{gallery.map((url, index) => <li key={url}><Image src={url} alt={`Business gallery photo ${index + 1}`} width={54} height={46} unoptimized /><span>Photo {index + 1}</span><button type="button" onClick={() => handleGalleryRemove(url)} disabled={busy}>Remove</button></li>)}</ul>}
      {error && <p className="photo-uploader-error" role="alert">{error}</p>}
    </section>
  );
}
