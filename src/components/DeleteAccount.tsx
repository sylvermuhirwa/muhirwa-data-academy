"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function DeleteAccount({ avatarPath }: { avatarPath: string | null }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setError("");
    if (text.trim().toUpperCase() !== "DELETE") {
      setError("Please type DELETE to confirm.");
      return;
    }
    if (
      !window.confirm(
        "This permanently deletes your account, progress and exam results. It cannot be undone. Continue?"
      )
    )
      return;
    setBusy(true);
    if (avatarPath) await supabase.storage.from("avatars").remove([avatarPath]);
    const { error: err } = await supabase.rpc("delete_my_account");
    if (err) {
      setBusy(false);
      setError(
        err.message.toLowerCase().includes("instructor")
          ? "Instructor accounts cannot be deleted here."
          : "Could not delete your account. Please try again or contact us."
      );
      return;
    }
    await supabase.auth.signOut();
    window.location.assign("/");
  }

  return (
    <div className="rounded-lg border border-red-200 bg-white p-6">
      <h2 className="text-lg font-semibold text-red-700">Delete my account</h2>
      {!open ? (
        <>
          <p className="mt-2 text-gray-600">
            This removes your profile, progress and exam results for good.
          </p>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-3 rounded border border-red-600 px-4 py-2 font-semibold text-red-700"
          >
            I want to delete my account
          </button>
        </>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-gray-700">
            Type <strong>DELETE</strong> to confirm. This cannot be undone.
          </p>
          <input
            className="w-full rounded border p-2"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {error && <p className="text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="rounded bg-red-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Deleting..." : "Delete permanently"}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setText("");
                setError("");
              }}
              className="rounded border px-4 py-2"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}