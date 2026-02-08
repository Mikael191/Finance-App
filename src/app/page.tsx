import Link from "next/link";
import { ArrowRight, CheckCircle2, Shield, Sparkles, TrendingUp } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const features = [
  "Multi-contas, multi-moeda e workspace familiar",
  "Importação CSV/OFX com deduplicação e reconciliação",
  "Orçamentos, metas, dívidas e investimentos",
  "Automações e alertas por e-mail + in-app",
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[linear-gradient(150deg,#0f172a_0%,#0f766e_40%,#f8fafc_100%)] text-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2 text-lg font-bold">
          <span className="rounded-md bg-emerald-400 px-2 py-1 text-slate-900">PF</span>
          Personal Finance Advanced
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-emerald-100 hover:text-white">
            Entrar
          </Link>
          <Link href="/signup" className={buttonVariants({ variant: "secondary" })}>
            Criar conta
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl gap-8 px-6 pb-20 pt-12 lg:grid-cols-2">
        <section className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/30 bg-emerald-200/10 px-4 py-1 text-xs">
            <Sparkles className="h-4 w-4" />
            Plataforma FinTech pessoal nível expert
          </div>
          <h1 className="text-4xl font-bold leading-tight lg:text-6xl">
            Controle total das suas finanças com automação e inteligência.
          </h1>
          <p className="max-w-xl text-emerald-50/90">
            Dashboard premium para gastos, receitas, metas, dívidas, investimentos e assinaturas com
            segurança enterprise-ready.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/signup" className={cn(buttonVariants({ size: "lg" }), "gap-2")}>
              Começar agora
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/pricing" className={buttonVariants({ variant: "outline", size: "lg" })}>
              Ver planos
            </Link>
          </div>
          <ul className="space-y-2">
            {features.map((feature) => (
              <li key={feature} className="flex items-center gap-2 text-sm text-emerald-50/90">
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                {feature}
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-4 rounded-2xl bg-white/10 p-6 backdrop-blur">
          <article className="rounded-xl bg-slate-950/40 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              <TrendingUp className="h-4 w-4 text-emerald-300" />
              Fluxo de caixa previsível
            </div>
            <p className="text-sm text-emerald-50/80">
              Tendências mensais, alertas de orçamento e projeção de metas.
            </p>
          </article>
          <article className="rounded-xl bg-slate-950/40 p-4">
            <div className="mb-2 flex items-center gap-2 text-sm font-medium">
              <Shield className="h-4 w-4 text-emerald-300" />
              Segurança de produção
            </div>
            <p className="text-sm text-emerald-50/80">
              RBAC, rate-limit, auditoria e criptografia de campos sensíveis.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
