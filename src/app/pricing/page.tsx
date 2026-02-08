import Link from "next/link";
import { Check } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const plans = [
  {
    name: "Free",
    price: "R$ 0",
    description: "Controle essencial para uso individual.",
    features: ["Até 2 contas", "Importação CSV", "Dashboard básico"],
  },
  {
    name: "Pro",
    price: "R$ 49/mês",
    description: "Fluxo completo para famílias e power users.",
    features: ["Contas ilimitadas", "CSV + OFX", "Jobs e alertas", "Relatórios avançados"],
    highlight: true,
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-slate-950 p-6 text-slate-100">
      <div className="mx-auto w-full max-w-5xl py-8">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold">Planos</h1>
          <p className="mt-2 text-slate-400">Escolha o plano ideal para sua rotina financeira.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {plans.map((plan) => (
            <Card
              key={plan.name}
              className={plan.highlight ? "border-emerald-400 bg-emerald-950/30" : "bg-slate-900"}
            >
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                <p className="text-3xl font-bold">{plan.price}</p>
                <p className="text-sm text-slate-400">{plan.description}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link href="/signup" className={`${buttonVariants({})} w-full`}>
                  Começar
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
