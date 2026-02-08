import { ReactNode } from "react";
import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_10%_10%,_rgba(16,185,129,0.08),_transparent_40%),radial-gradient(circle_at_90%_20%,_rgba(14,165,233,0.08),_transparent_35%)]">
      <div className="mx-auto flex max-w-[1600px] flex-col lg:min-h-screen lg:flex-row">
        <AppSidebar />

        <main className="flex-1 p-4 lg:p-8">
          <header className="mb-6 flex items-center justify-between rounded-xl border border-slate-200 bg-white/80 p-4 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Workspace ativo</p>
              <h1 className="text-lg font-semibold">{session.user.workspaceId}</h1>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/login" });
                }}
              >
                <Button type="submit" variant="outline">
                  Sair
                </Button>
              </form>
            </div>
          </header>

          {children}
        </main>
      </div>
    </div>
  );
}
