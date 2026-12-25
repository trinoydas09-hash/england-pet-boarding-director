"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type PhotoUploaderProps = {
  userId: string;
  coverUrl?: string | null;
  galleryUrls?: string[];
};

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const MAX_GALLERY_PHOTOS = 8;
const DRAFT_BUCKET = "provider-photos-drafts";
const PUBLIC_BUCKET = "provider-photos";
const EMPTY_GALLERY: string[] = [];
const MIME_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function getStorageReference(url: string) {
  try {
    const parsed = new URL(url);
    for (const [bucket, visibility] of [[DRAFT_BUCKET, "authenticated"], [PUBLIC_BUCKET, "public"]] as const) {
      const marker = `/storage/v1/object/${visibility}/${bucket}/`;
      const index = parsed.pathname.indexOf(marker);
      if (index >= 0) return { bucket, path: decodeURIComponent(parsed.pathname.slice(index + marker.length)) };
    }
  } catch {
    return null;
  }
  return null;
}

export function PhotoUploader({ userId, coverUrl = "", galleryUrls = EMPTY_GALLERY }: PhotoUploaderProps) {
  const [cover, setCover] = useState(coverUrl ?? "");
  const [coverPreview, setCoverPreview] = useState(coverUrl ?? "");
  const [gallery, setGallery] = useState(galleryUrls);
  const [galleryPreviews, setGalleryPreviews] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadPreviews() {
      const supabase = createSupabaseBrowserClient();
      const previewFor = async (url: string) => {
        const reference = getStorageReference(url);
        if (!reference || reference.bucket !== DRAFT_BUCKET) return url;
        const { data, error: signError } = await supabase.storage.from(DRAFT_BUCKET).createSignedUrl(reference.path, 3600);
        return !signError && data?.signedUrl ? data.signedUrl : "";
      };
      const [nextCoverPreview, nextGalleryEntries] = await Promise.all([
        coverUrl ? previewFor(coverUrl) : Promise.resolve(""),
        Promise.all(galleryUrls.map(async (url) => [url, await previewFor(url)] as const)),
      ]);
      if (!cancelled) {
        setCover(coverUrl ?? "");
        setCoverPreview(nextCoverPreview);
        setGallery(galleryUrls);
        setGalleryPreviews(Object.fromEntries(nextGalleryEntries));
      }
    }
    void loadPreviews();
    return () => { cancelled = true; };
  }, [userId, coverUrl, galleryUrls]);

  async function upload(file: File) {
    const extension = MIME_EXTENSIONS[file.type];
    if (!extension) throw new Error("Choose a JPG, PNG or WebP image.");
    if (file.size > MAX_FILE_BYTES) throw new Error("Each image must be 5 MB or smaller.");

    const supabase = createSupabaseBrowserClient();
    const path = `${userId}/${crypto.randomUUID()}.${extension}`;
    const { data, error: uploadError } = await supabase.storage
      .from(DRAFT_BUCKET)
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) throw uploadError;
    const { data: signed, error: signError } = await supabase.storage.from(DRAFT_BUCKET).createSignedUrl(data.path, 3600);
    if (signError || !signed?.signedUrl) throw signError ?? new Error("The image preview could not be created.");
    const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!baseUrl) throw new Error("Supabase is not configured.");
    const reference = new URL(`/storage/v1/object/authenticated/${DRAFT_BUCKET}/${data.path}`, baseUrl).toString();
    return { reference, previewUrl: signed.signedUrl };
  }

  async function removeStoredPhoto(url: string) {
    const reference = getStorageReference(url);
    if (!reference) return;
    const supabase = createSupabaseBrowserClient();
    const { error: removeError } = await supabase.storage.from(reference.bucket).remove([reference.path]);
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
      setCover(nextCover.reference);
      setCoverPreview(nextCover.previewUrl);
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
      const uploaded: { reference: string; previewUrl: string }[] = [];
      for (const file of files) uploaded.push(await upload(file));
      setGallery((current) => [...current, ...uploaded.map((item) => item.reference)]);
      setGalleryPreviews((current) => ({
        ...current,
        ...Object.fromEntries(uploaded.map((item) => [item.reference, item.previewUrl])),
      }));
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
      setGalleryPreviews((current) => {
        const next = { ...current };
        delete next[url];
        return next;
      });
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
      setCoverPreview("");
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
        <div><strong>Business photos</strong><p>Uploads stay private while your listing is under review. JPG, PNG or WebP; maximum 5 MB each; up to 8 gallery photos.</p></div>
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
      {cover && <div className="photo-uploader-preview">{coverPreview ? <Image src={coverPreview} alt="Business cover preview" width={72} height={58} unoptimized /> : <span>Private image preview unavailable. Refresh this page to retry.</span>}<span>Cover photo uploaded privately</span><button type="button" onClick={handleCoverRemove} disabled={busy}>Remove</button></div>}
      {gallery.length > 0 && <ul className="photo-uploader-gallery">{gallery.map((url, index) => <li key={url}>{galleryPreviews[url] ? <Image src={galleryPreviews[url]} alt={`Business gallery photo ${index + 1}`} width={54} height={46} unoptimized /> : <span>Preview unavailable</span>}<span>Photo {index + 1}</span><button type="button" onClick={() => handleGalleryRemove(url)} disabled={busy}>Remove</button></li>)}</ul>}
      {error && <p className="photo-uploader-error" role="alert">{error}</p>}
    </section>
  );
}
