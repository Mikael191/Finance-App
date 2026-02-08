import { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[linear-gradient(120deg,rgba(15,23,42,0.96),rgba(17,94,89,0.88))] p-4">
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
