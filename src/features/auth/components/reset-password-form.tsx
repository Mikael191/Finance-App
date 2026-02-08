"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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
  password: z.string().min(8),
  confirmPassword: z.string().min(8),
});

type FormData = z.infer<typeof schema>;

export function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    if (values.password !== values.confirmPassword) {
      toast.error("As senhas nao coincidem");
      return;
    }

    await apiFetch("/api/v1/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({
        token,
        password: values.password,
      }),
    });

    toast.success("Senha redefinida");
    router.push("/login");
  });

  return (
    <AuthCard title="Nova senha" description="Defina sua nova senha de acesso.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="password">Nova senha</Label>
          <Input id="password" type="password" {...form.register("password")} />
          <p className="text-xs text-rose-300">{form.formState.errors.password?.message}</p>
        </div>

        <div className="space-y-1">
          <Label htmlFor="confirmPassword">Confirmar senha</Label>
          <Input id="confirmPassword" type="password" {...form.register("confirmPassword")} />
          <p className="text-xs text-rose-300">{form.formState.errors.confirmPassword?.message}</p>
        </div>

        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting || !token}>
          {form.formState.isSubmitting ? "Salvando..." : "Salvar nova senha"}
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
