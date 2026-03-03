import { supabase } from "./supabaseClient";

export function getItemPhotoPublicUrl(path) {
  const { data } = supabase.storage.from("item-photos").getPublicUrl(path);
  return data.publicUrl;
}