"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { SITE } from "@/lib/site";
import AuthBar from "@/components/AuthBar";
import ChangeEmail from "@/components/ChangeEmail";
import DeleteAccount from "@/components/DeleteAccount";

async function toSquareJpeg(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot prepare the image.");
  const side = Math.min(bmp.width, bmp.height);
  const sx = (bmp.width - side) / 2;
  const sy = (bmp.height - side) / 2;
  ctx.drawImage(bmp, sx, sy, side, side, 0, 0, size, size);
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not prepare the image."))),
      "image/jpeg",
      0.85
    )
  );
}

export default function ProfilePage() {
  const [state, setState] = useState<"loading" | "guest" | "demo" | "ready">("loading");
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setState("guest");
        return;
      }
      if (user.email === SITE.demoEmail) {
        setState("demo");
        return;
      }
      setUserId(user.id);
      setEmail(user.email ?? "");
      const { data: p } = await supabase
        .from("profiles")
        .select("first_name, last_name, full_name, country, city, avatar_path")
        .eq("user_id", user.id)
        .maybeSingle();
      let f = ((p?.first_name as string | null) ?? "").trim();
      let l = ((p?.last_name as string | null) ?? "").trim();
      if (!f && !l && p?.full_name) {
        const parts = String(p.full_name).trim().split(/\s+/);
        f = parts[0] ?? "";
        l = parts.slice(1).join(" ");
      }
      setFirstName(f);
      setLastName(l);
      setCountry((p?.country as string | null) ?? "");
      setCity((p?.city as string | null) ?? "");
      setAvatarPath((p?.avatar_path as string | null) ?? null);
      setState("ready");
    }
    load();
  }, []);

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    if (!firstName.trim()) {
      setNotice("Please enter your first name.");
      return;
    }
    if (!lastName.trim()) {
      setNotice("Please enter your last name.");
      return;
    }
    if (!country.trim()) {
      setNotice("Please enter your country.");
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        first_name: firstName.trim().slice(0, 50),
        last_name: lastName.trim().slice(0, 50),
        country: country.trim().slice(0, 80),
        city: city.trim().slice(0, 80) || null,
      })
      .eq("user_id", userId);
    setBusy(false);
    if (error) {
      setNotice("Could not save: " + error.message);
      return;
    }
    setNotice("Saved.");
    window.dispatchEvent(new Event("profile-updated"));
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setNotice("");
    if (!file.type.startsWith("image/")) {
      setNotice("Please choose an image file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setNotice("Please choose an image smaller than 10 MB.");
      return;
    }
    setPhotoBusy(true);
    try {
      const blob = await toSquareJpeg(file);
      const path = `${userId}/avatar-${Date.now()}.jpg`;
      const up = await supabase.storage
        .from("avatars")
        .upload(path, blob, { contentType: "image/jpeg" });
      if (up.error) throw new Error(up.error.message);
      const upd = await supabase
        .from("profiles")
        .update({ avatar_path: path })
        .eq("user_id", userId);
      if (upd.error) throw new Error(upd.error.message);
      if (avatarPath) await supabase.storage.from("avatars").remove([avatarPath]);
      setAvatarPath(path);
      setNotice("Photo updated.");
      window.dispatchEvent(new Event("profile-updated"));
    } catch (err) {
      setNotice(
        "Could not use that photo. " + (err instanceof Error ? err.message : "")
      );
    }
    setPhotoBusy(false);
  }

  async function removePhoto() {
    if (!avatarPath) return;
    setPhotoBusy(true);
    const upd = await supabase
      .from("profiles")
      .update({ avatar_path: null })
      .eq("user_id", userId);
    if (upd.error) {
      setNotice("Could not remove the photo: " + upd.error.message);
      setPhotoBusy(false);
      return;
    }
    await supabase.storage.from("avatars").remove([avatarPath]);
    setAvatarPath(null);
    setNotice("Photo removed.");
    setPhotoBusy(false);
    window.dispatchEvent(new Event("profile-updated"));
  }

  const input = "mt-1 w-full rounded border p-2";
  const photoUrl = avatarPath
    ? supabase.storage.from("avatars").getPublicUrl(avatarPath).data.publicUrl
    : null;
  const certificateName = `${firstName.trim()} ${lastName.trim()}`.trim();

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-gray-900">
      <div className="mx-auto max-w-xl">
        <AuthBar />
        <Link href="/" className="text-blue-800 underline">
          ← Home
        </Link>
        <h1 className="mt-4 text-3xl font-bold">My profile</h1>

        {state === "loading" && <p className="mt-6 text-gray-500">Loading...</p>}

        {state === "guest" && (
          <p className="mt-6 text-gray-600">
            Please{" "}
            <Link href="/login?next=/profile" className="text-blue-800 underline">
              log in
            </Link>{" "}
            to edit your profile.
          </p>
        )}

        {state === "demo" && (
          <p className="mt-6 text-gray-600">
            The guest preview has no profile.{" "}
            <Link href="/signup" className="text-blue-800 underline">
              Create an account
            </Link>{" "}
            to set up yours.
          </p>
        )}

        {state === "ready" && (
          <div className="mt-6 space-y-6">
            <div className="rounded-lg border bg-white p-6">
              <h2 className="text-lg font-semibold">Photo</h2>
              <div className="mt-3 flex items-center gap-4">
                {photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photoUrl}
                    alt="Your profile"
                    className="h-20 w-20 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-800 text-3xl font-semibold text-white">
                    {(firstName || email || "?").charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="space-y-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={onPhoto}
                    disabled={photoBusy}
                    className="block text-sm"
                  />
                  {avatarPath && (
                    <button
                      type="button"
                      onClick={removePhoto}
                      disabled={photoBusy}
                      className="text-sm text-red-700 underline"
                    >
                      Remove photo
                    </button>
                  )}
                  {photoBusy && <p className="text-sm text-gray-500">Working...</p>}
                </div>
              </div>
              <p className="mt-3 text-sm text-gray-500">
                Your photo is resized to a small square before it is saved.
              </p>
            </div>

            <form onSubmit={saveDetails} className="space-y-4 rounded-lg border bg-white p-6">
              <h2 className="text-lg font-semibold">Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-semibold">First name</label>
                  <input
                    className={input}
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    maxLength={50}
                  />
                </div>
                <div>
                  <label className="block font-semibold">Last name</label>
                  <input
                    className={input}
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    maxLength={50}
                  />
                </div>
              </div>
              <p className="-mt-2 text-sm text-gray-500">
                Your certificate will show:{" "}
                <strong>{certificateName || "(your name)"}</strong>
              </p>
              <div>
                <label className="block font-semibold">Email</label>
                <input className={input + " bg-gray-100"} value={email} readOnly />
              </div>
              <div>
                <label className="block font-semibold">Country</label>
                <input
                  className={input}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  maxLength={80}
                />
              </div>
              <div>
                <label className="block font-semibold">City (optional)</label>
                <input
                  className={input}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  maxLength={80}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded bg-blue-800 px-5 py-3 font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Saving..." : "Save changes"}
              </button>
            </form>

            <p className="text-gray-600">
              To change your password,{" "}
              <Link href="/forgot-password" className="text-blue-800 underline">
                we will email you a link
              </Link>
              .
            </p>

            <ChangeEmail />

            <DeleteAccount avatarPath={avatarPath} />

            {notice && <p className="rounded bg-blue-50 p-3 text-blue-900">{notice}</p>}
          </div>
        )}
      </div>
    </main>
  );
}