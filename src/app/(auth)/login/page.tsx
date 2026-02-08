"use client";

import Link from "next/link";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/components/auth-card";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });

    if (result?.error) {
      toast.error("Credenciais inválidas ou email não verificado");
      return;
    }

    toast.success("Login realizado");
    router.push("/dashboard");
  });

  return (
    <AuthCard title="Entrar" description="Acesse sua central financeira.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...form.register("email")} />
          <p className="text-xs text-rose-300">{form.formState.errors.email?.message}</p>
        </div>

        <div className="space-y-1">
          <Label htmlFor="password">Senha</Label>
          <Input id="password" type="password" {...form.register("password")} />
          <p className="text-xs text-rose-300">{form.formState.errors.password?.message}</p>
        </div>

        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Entrando..." : "Entrar"}
        </Button>
      </form>

      <div className="mt-4 flex justify-between text-xs text-slate-300">
        <Link href="/forgot-password" className="hover:text-white">
          Esqueci minha senha
        </Link>
        <Link href="/signup" className="hover:text-white">
          Criar conta
        </Link>
      </div>
    </AuthCard>
  );
}
