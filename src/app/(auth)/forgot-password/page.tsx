"use client";

import Link from "next/link";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/components/auth-card";
import { apiFetch } from "@/lib/api-client";

const schema = z.object({
  email: z.string().email(),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await apiFetch("/api/v1/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify(values),
    });

    toast.success("Se o email existir, você receberá um link de reset.");
  });

  return (
    <AuthCard title="Recuperar senha" description="Receba um link para redefinir sua senha.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...form.register("email")} />
          <p className="text-xs text-rose-300">{form.formState.errors.email?.message}</p>
        </div>

        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Enviando..." : "Enviar link"}
        </Button>
      </form>

      <div className="mt-4 text-center text-xs text-slate-300">
        <Link href="/login" className="hover:text-white">
          Voltar para login
        </Link>
      </div>
    </AuthCard>
  );
}
