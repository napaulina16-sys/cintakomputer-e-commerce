import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import type { SyntheticEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { formText } from "@/lib/shop";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (data.user !== null) {
      throw redirect({ to: "/produk" });
    }
  },
  head: () => ({
    meta: [
      { title: "Masuk atau Daftar — CINTA COMPUTER" },
      { name: "description", content: "Masuk atau buat akun untuk mulai berbelanja." },
      { property: "og:title", content: "Masuk atau Daftar — CINTA COMPUTER" },
      { property: "og:description", content: "Masuk atau buat akun untuk mulai berbelanja." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function translateAuthError(message: string): string {
  if (message.includes("Invalid login credentials")) {
    return "Email atau kata sandi salah.";
  }
  if (message.includes("Email not confirmed")) {
    return "Email belum dikonfirmasi. Cek kotak masuk email Anda.";
  }
  if (message.includes("already registered")) {
    return "Email ini sudah terdaftar. Silakan masuk.";
  }
  if (message.toLowerCase().includes("password")) {
    return "Kata sandi terlalu lemah atau tidak valid (min. 6 karakter).";
  }
  return message;
}

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const onLogin = async (e: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = formText(form, "email").trim();
    const password = formText(form, "password");
    setError("");
    if (email === "" || password === "") {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (err !== null) {
      setError(translateAuthError(err.message));
      return;
    }
    toast.success("Berhasil masuk. Selamat berbelanja!");
    await navigate({ to: "/produk" });
  };

  const onRegister = async (e: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const fullName = formText(form, "full_name").trim();
    const email = formText(form, "email").trim();
    const password = formText(form, "password");
    const confirm = formText(form, "confirm");
    setError("");
    setInfo("");
    if (fullName.length < 2) {
      setError("Nama lengkap wajib diisi.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
      setError("Format email tidak valid.");
      return;
    }
    if (password.length < 6) {
      setError("Kata sandi minimal 6 karakter.");
      return;
    }
    if (password !== confirm) {
      setError("Konfirmasi kata sandi tidak sama.");
      return;
    }
    setBusy(true);
    const { data, error: err } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin, data: { full_name: fullName } },
    });
    setBusy(false);
    if (err !== null) {
      setError(translateAuthError(err.message));
      return;
    }
    if (data.session === null) {
      setInfo("Pendaftaran berhasil! Cek email Anda dan klik tautan konfirmasi, lalu masuk.");
      return;
    }
    toast.success("Akun berhasil dibuat. Selamat datang!");
    await navigate({ to: "/produk" });
  };

  const onGoogle = async (): Promise<void> => {
    setError("");
    const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (result.error !== undefined && result.error !== null) {
      setError("Masuk dengan Google gagal. Coba lagi.");
      return;
    }
    if (result.redirected === true) {
      return;
    }
    await navigate({ to: "/produk" });
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12">
      <h1 className="text-center text-3xl font-bold">Selamat datang</h1>
      <p className="mt-2 text-center text-muted-foreground">Masuk atau buat akun untuk mulai belanja.</p>
      <div className="mt-8 rounded-2xl border bg-card p-6 shadow-sm">
        <Tabs
          defaultValue="masuk"
          onValueChange={() => {
            setError("");
            setInfo("");
          }}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="masuk">Masuk</TabsTrigger>
            <TabsTrigger value="daftar">Daftar</TabsTrigger>
          </TabsList>
          {error !== "" && (
            <p role="alert" className="mt-4 rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          {info !== "" && (
            <p role="status" className="mt-4 rounded-md bg-success/10 px-3 py-2 text-sm text-success">
              {info}
            </p>
          )}
          <TabsContent value="masuk">
            <form className="mt-4 space-y-4" onSubmit={(e) => void onLogin(e)} noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email</Label>
                <Input id="login-email" name="email" type="email" autoComplete="email" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="login-password">Kata sandi</Label>
                <Input id="login-password" name="password" type="password" autoComplete="current-password" />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Memproses…" : "Masuk"}
              </Button>
            </form>
          </TabsContent>
          <TabsContent value="daftar">
            <form className="mt-4 space-y-4" onSubmit={(e) => void onRegister(e)} noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="reg-name">Nama lengkap</Label>
                <Input id="reg-name" name="full_name" autoComplete="name" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-email">Email</Label>
                <Input id="reg-email" name="email" type="email" autoComplete="email" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-password">Kata sandi</Label>
                <Input id="reg-password" name="password" type="password" autoComplete="new-password" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reg-confirm">Ulangi kata sandi</Label>
                <Input id="reg-confirm" name="confirm" type="password" autoComplete="new-password" />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Memproses…" : "Buat Akun"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> atau <span className="h-px flex-1 bg-border" />
        </div>
        <button
          type="button"
          onClick={() => void onGoogle()}
          className="flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-[#747775] bg-[#FFFFFF] px-3 text-sm font-medium text-[#1F1F1F]"
        >
          <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
          Continue with Google
        </button>
      </div>
    </div>
  );
}
