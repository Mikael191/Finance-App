"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { PageShell } from "@/components/layout/page-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import { useApiMutation, useApiQuery } from "@/hooks/use-api";

const memberSchema = z.object({
  email: z.string().email(),
  role: z.enum(["OWNER", "ADMIN", "MEMBER"]),
});

const categorySchema = z.object({
  name: z.string().min(2),
  isIncome: z.boolean(),
});

const ruleSchema = z.object({
  name: z.string().min(2),
  descriptionContains: z.string().min(1),
  priority: z.coerce.number().int().min(1).max(999),
  categoryId: z.string().cuid().optional(),
});

type WorkspaceResponse = {
  id: string;
  name: string;
  memberships: { id: string; role: string; user: { name: string; email: string } }[];
};

type Category = { id: string; name: string; isIncome: boolean };
type Rule = { id: string; name: string; descriptionContains: string; priority: number };

export function WorkspacePage() {
  const workspaceQuery = useApiQuery<WorkspaceResponse>(
    ["workspace"],
    "/api/v1/workspaces/current",
  );
  const categoryQuery = useApiQuery<Category[]>(["categories"], "/api/v1/workspaces/current/categories");
  const ruleQuery = useApiQuery<Rule[]>(["rules"], "/api/v1/workspaces/current/rules");

  const addMember = useApiMutation<z.infer<typeof memberSchema>, unknown>({
    path: "/api/v1/workspaces/current/members",
    method: "POST",
    invalidateKeys: [["workspace"]],
  });

  const addCategory = useApiMutation<z.infer<typeof categorySchema>, unknown>({
    path: "/api/v1/workspaces/current/categories",
    method: "POST",
    invalidateKeys: [["categories"]],
  });

  const addRule = useApiMutation<z.infer<typeof ruleSchema>, unknown>({
    path: "/api/v1/workspaces/current/rules",
    method: "POST",
    invalidateKeys: [["rules"]],
  });

  const memberForm = useForm<z.infer<typeof memberSchema>>({
    resolver: zodResolver(memberSchema),
    defaultValues: { email: "", role: "MEMBER" },
  });

  const categoryForm = useForm<z.infer<typeof categorySchema>>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", isIncome: false },
  });

  const ruleForm = useForm<z.infer<typeof ruleSchema>>({
    resolver: zodResolver(ruleSchema),
    defaultValues: { name: "", descriptionContains: "", priority: 100, categoryId: "" },
  });

  return (
    <PageShell title="Admin Workspace" description="GestÃ£o de membros, permissÃµes, categorias e regras automÃ¡ticas.">
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Convidar membro</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={memberForm.handleSubmit(async (values) => {
                await addMember.mutateAsync(values);
                toast.success("Membro adicionado");
                memberForm.reset();
              })}
              className="space-y-3"
            >
              <div className="space-y-1">
                <Label htmlFor="memberEmail">Email</Label>
                <Input id="memberEmail" {...memberForm.register("email")} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="memberRole">Papel</Label>
                <Select id="memberRole" {...memberForm.register("role")}>
                  <option value="MEMBER">Member</option>
                  <option value="ADMIN">Admin</option>
                  <option value="OWNER">Owner</option>
                </Select>
              </div>
              <Button type="submit">Adicionar</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nova categoria</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={categoryForm.handleSubmit(async (values) => {
                await addCategory.mutateAsync(values);
                toast.success("Categoria criada");
                categoryForm.reset();
              })}
              className="space-y-3"
            >
              <div className="space-y-1">
                <Label htmlFor="categoryName">Nome</Label>
                <Input id="categoryName" {...categoryForm.register("name")} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" {...categoryForm.register("isIncome")} />
                Categoria de receita
              </label>
              <Button type="submit">Criar</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nova regra</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={ruleForm.handleSubmit(async (values) => {
                await addRule.mutateAsync(values);
                toast.success("Regra criada");
                ruleForm.reset();
              })}
              className="space-y-3"
            >
              <Input placeholder="Nome" {...ruleForm.register("name")} />
              <Input placeholder="DescriÃ§Ã£o contÃ©m" {...ruleForm.register("descriptionContains")} />
              <Input type="number" placeholder="Prioridade" {...ruleForm.register("priority")} />
              <Select {...ruleForm.register("categoryId")}>
                <option value="">Sem categoria</option>
                {categoryQuery.data?.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
              <Button type="submit">Criar regra</Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Membros</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={workspaceQuery.data?.memberships ?? []}
            loading={workspaceQuery.isLoading}
            columns={[
              { key: "name", header: "Nome", render: (item) => item.user.name },
              { key: "email", header: "Email", render: (item) => item.user.email },
              { key: "role", header: "Papel", render: (item) => item.role },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Regras automÃ¡ticas</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            rows={ruleQuery.data ?? []}
            loading={ruleQuery.isLoading}
            columns={[
              { key: "name", header: "Nome", render: (item) => item.name },
              { key: "contains", header: "CondiÃ§Ã£o", render: (item) => item.descriptionContains },
              { key: "priority", header: "Prioridade", render: (item) => item.priority },
            ]}
          />
        </CardContent>
      </Card>
    </PageShell>
  );
}

