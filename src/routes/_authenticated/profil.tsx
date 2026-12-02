import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { SyntheticEvent } from "react";
import { toast } from "sonner";

import { ProfilePhoto } from "@/components/shop/ProfilePhoto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { profileQuery } from "@/lib/queries";
import { errorMessage, formText } from "@/lib/shop";

export const Route = createFileRoute("/_authenticated/profil")({
  loader: ({ context }) => context.queryClient.ensureQueryData(profileQuery(context.userId)),
  head: () => ({ meta: [
    { title: "Akun Profil — CINTA COMPUTER" },
    { name: "description", content: "Kelola data diri dan keamanan akun CINTA COMPUTER." },
    { property: "og:title", content: "Akun Profil — CINTA COMPUTER" },
    { property: "og:description", content: "Kelola data diri dan keamanan akun CINTA COMPUTER." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { userId } = Route.useRouteContext();
  const { user, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { data: profile } = useSuspenseQuery(profileQuery(userId));
  const [error, setError] = useState("");
  const [pwError, setPwError] = useState("");

  const save = useMutation({
    mutationFn: async (values: { full_name: string; phone: string; address: string }) => {
      const { error: err } = await supabase
        .from("profiles")
        .update({ ...values, updated_at: new Date().toISOString() })
        .eq("id", userId);
      if (err !== null) {
        throw new Error(err.message);
      }
    },
    onSuccess: async () => {
      toast.success("Profil berhasil disimpan");
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => {
      setError(errorMessage(e));
    },
  });

  const changePassword = useMutation({
    mutationFn: async (values: { password: string; current_password: string }) => {
      const { error: err } = await supabase.auth.updateUser(values);
      if (err !== null) {
        throw new Error(err.message);
      }
    },
    onSuccess: () => toast.success("Kata sandi berhasil diubah"),
    onError: (e) => {
      setPwError(errorMessage(e));
    },
  });

  const onSubmit = (e: SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const values = {
      full_name: formText(fd, "full_name").trim(),
      phone: formText(fd, "phone").trim(),
      address: formText(fd, "address").trim(),
    };
    setError("");
    if (values.full_name.length < 2) {
      setError("Nama lengkap minimal 2 karakter.");
      return;
    }
    if (values.phone !== "" && !/^[0-9+ -]{8,16}$/u.test(values.phone)) {
      setError("Nomor HP tidak valid (8–16 digit).");
      return;
    }
    save.mutate(values);
  };

  const onPassword = (e: SyntheticEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const currentPassword = formText(fd, "current_password");
    const password = formText(fd, "password");
    const confirm = formText(fd, "confirm");
    setPwError("");
    if (currentPassword === "") {
      setPwError("Masukkan kata sandi saat ini.");
      return;
    }
    if (password.length < 6) {
      setPwError("Kata sandi minimal 6 karakter.");
      return;
    }
    if (password !== confirm) {
      setPwError("Konfirmasi kata sandi tidak sama.");
      return;
    }
    changePassword.mutate({ password, current_password: currentPassword }, {
      onSuccess: () => {
        form.reset();
      },
    });
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold">Akun Profil</h1>
        <p className="mt-1 text-muted-foreground">
          {user?.email} · <span className="font-medium text-foreground">{isAdmin ? "Admin" : "Pelanggan"}</span>
        </p>
      </div>
      <ProfilePhoto userId={userId} path={profile?.avatar_path ?? null} url={profile?.avatar_url ?? null} />
      <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Data diri</h2>
        <div className="space-y-1.5">
          <Label htmlFor="full_name">Nama lengkap</Label>
          <Input id="full_name" name="full_name" defaultValue={profile?.full_name ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="phone">Nomor HP</Label>
          <Input id="phone" name="phone" inputMode="tel" defaultValue={profile?.phone ?? ""} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="address">Alamat pengiriman utama</Label>
          <Textarea id="address" name="address" rows={3} defaultValue={profile?.address ?? ""} />
        </div>
        {error !== "" && (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Menyimpan…" : "Simpan Profil"}
        </Button>
      </form>
      <form onSubmit={onPassword} noValidate className="space-y-4 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Ganti kata sandi</h2>
        <div className="space-y-1.5">
          <Label htmlFor="current-password">Kata sandi saat ini</Label>
          <Input id="current-password" name="current_password" type="password" autoComplete="current-password" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="password">Kata sandi baru</Label>
            <Input id="password" name="password" type="password" autoComplete="new-password" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm">Ulangi kata sandi</Label>
            <Input id="confirm" name="confirm" type="password" autoComplete="new-password" />
          </div>
        </div>
        {pwError !== "" && (
          <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {pwError}
          </p>
        )}
        <Button type="submit" variant="outline" disabled={changePassword.isPending}>
          Ubah Kata Sandi
        </Button>
      </form>
    </div>
  );
}
