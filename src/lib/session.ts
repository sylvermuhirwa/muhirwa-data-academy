import { supabase } from "@/lib/supabase";

const PRIVATE_PREFIXES = ["/courses", "/my-learning", "/profile", "/instructor"];

export async function endSession() {
  await supabase.auth.signOut();
  const path = window.location.pathname;
  if (PRIVATE_PREFIXES.some((p) => path.startsWith(p))) {
    window.location.assign(
      `/login?expired=1&next=${encodeURIComponent(path)}`
    );
  } else {
    window.location.reload();
  }
}