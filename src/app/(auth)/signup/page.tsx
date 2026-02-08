"use client";

import Link from "next/link";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AuthCard } from "@/features/auth/components/auth-card";
import { apiFetch } from "@/lib/api-client";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  workspaceName: z.string().min(2).optional(),
});

type FormData = z.infer<typeof schema>;

export default function SignupPage() {
  const router = useRouter();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      workspaceName: "",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await apiFetch("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(values),
    });

    toast.success("Conta criada. Verifique seu email antes de entrar.");
    router.push("/login");
  });

  return (
    <AuthCard title="Criar conta" description="Cadastre-se e configure seu workspace.">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-1">
          <Label htmlFor="name">Nome</Label>
          <Input id="name" {...form.register("name")} />
          <p className="text-xs text-rose-300">{form.formState.errors.name?.message}</p>
        </div>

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

        <div className="space-y-1">
          <Label htmlFor="workspaceName">Nome do workspace</Label>
          <Input id="workspaceName" {...form.register("workspaceName")} />
        </div>

        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Criando..." : "Criar conta"}
        </Button>
      </form>

      <div className="mt-4 text-center text-xs text-slate-300">
        Já possui conta? <Link href="/login" className="hover:text-white">Entrar</Link>
      </div>
    </AuthCard>
  );
}
