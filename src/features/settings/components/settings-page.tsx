"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { PageShell } from "@/components/layout/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useApiMutation, useApiQuery } from "@/hooks/use-api";

const notificationSchema = z.object({
  emailEnabled: z.boolean(),
  inAppEnabled: z.boolean(),
  budgetAlerts: z.boolean(),
  dueReminders: z.boolean(),
  weeklySummary: z.boolean(),
  quietStart: z.string().optional(),
  quietEnd: z.string().optional(),
});

type Notification = {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
};

export function SettingsPage() {
  const notificationQuery = useApiQuery<Notification[]>(
    ["notifications"],
    "/api/v1/workspaces/current/notifications",
  );

  const preferenceMutation = useApiMutation<z.infer<typeof notificationSchema>, unknown>({
    path: "/api/v1/workspaces/current/notifications",
    method: "PATCH",
    invalidateKeys: [["notifications"]],
  });

  const form = useForm<z.infer<typeof notificationSchema>>({
    resolver: zodResolver(notificationSchema),
    defaultValues: {
      emailEnabled: true,
      inAppEnabled: true,
      budgetAlerts: true,
      dueReminders: true,
      weeklySummary: true,
      quietStart: "22:00",
      quietEnd: "07:00",
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await preferenceMutation.mutateAsync(values);
    toast.success("PreferÃªncias atualizadas");
  });

  return (
    <PageShell
      title="ConfiguraÃ§Ãµes"
      description="Perfil, preferÃªncias, categorias e regras de automaÃ§Ã£o do workspace."
    >
      <Card>
        <CardHeader>
          <CardTitle>PreferÃªncias de notificaÃ§Ã£o</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...form.register("emailEnabled")} />
              Email habilitado
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...form.register("inAppEnabled")} />
              NotificaÃ§Ã£o in-app
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...form.register("budgetAlerts")} />
              Alertas de orÃ§amento
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...form.register("dueReminders")} />
              Lembretes de vencimento
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" {...form.register("weeklySummary")} />
              Resumo semanal
            </label>
            <div className="grid gap-3 md:grid-cols-2 md:col-span-2">
              <div className="space-y-1">
                <Label htmlFor="quietStart">SilÃªncio de</Label>
                <Input id="quietStart" type="time" {...form.register("quietStart")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="quietEnd">atÃ©</Label>
                <Input id="quietEnd" type="time" {...form.register("quietEnd")} />
              </div>
            </div>
            <div className="md:col-span-2 flex justify-end">
              <Button type="submit">Salvar preferÃªncias</Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>NotificaÃ§Ãµes recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            {notificationQuery.data?.map((notification) => (
              <li key={notification.id} className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
                <p className="font-medium">{notification.title}</p>
                <p className="text-slate-600 dark:text-slate-400">{notification.body}</p>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </PageShell>
  );
}

