import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, Trash2, UserRound } from "lucide-react";
import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { profilePhotoError } from "@/lib/profile-photo";
import { errorMessage } from "@/lib/shop";

export function ProfilePhoto({ userId, path, url }: { userId: string; path: string | null; url: string | null }): ReactNode {
  const input = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const photo = useMutation({
    mutationFn: async (file: File | null): Promise<void> => {
      let nextPath: string | null = null;
      if (file !== null) {
        const validation = profilePhotoError(file);
        if (validation !== null) {
          throw new Error(validation);
        }
        const extension = file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp";
        nextPath = `${userId}/${crypto.randomUUID()}.${extension}`;
        const result = await supabase.storage.from("profile-photos").upload(nextPath, file);
        if (result.error !== null) {
          throw new Error(result.error.message);
        }
      }
      const result = await supabase.from("profiles").update({ avatar_path: nextPath, updated_at: new Date().toISOString() }).eq("id", userId).select("id").single();
      if (result.error !== null) {
        if (nextPath !== null) {
          await supabase.storage.from("profile-photos").remove([nextPath]);
        }
        throw new Error(result.error.message);
      }
      if (path !== null) {
        await supabase.storage.from("profile-photos").remove([path]);
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      toast.success("Foto profil berhasil diperbarui");
    },
    onError: (e) => {
      setError(errorMessage(e));
    },
  });

  return (
    <section className="flex flex-wrap items-center gap-5 border-b pb-6" aria-label="Foto profil">
      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-accent/40 bg-secondary text-primary">
        {url === null ? <UserRound className="h-10 w-10" /> : <img src={url} alt="Foto profil Anda" className="h-full w-full object-cover" />}
      </div>
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Foto profil</h2>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={photo.isPending} onClick={() => input.current?.click()}>
            <Camera /> {photo.isPending ? "Menyimpan…" : "Pilih Foto"}
          </Button>
          {path !== null && <Button type="button" variant="ghost" size="icon" aria-label="Hapus foto profil" title="Hapus foto profil" disabled={photo.isPending} onClick={() => { setError(""); photo.mutate(null); }}><Trash2 /></Button>}
        </div>
        <p className="text-xs text-muted-foreground">JPG, PNG, WebP · Maks. 5 MB</p>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Unggah foto profil" className="hidden" onChange={(e) => {
          const file = e.currentTarget.files?.item(0) ?? null;
          e.currentTarget.value = "";
          if (file !== null) {
            setError("");
            photo.mutate(file);
          }
        }} />
        {error !== "" && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
    </section>
  );
}