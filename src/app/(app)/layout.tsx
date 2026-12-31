import { Preload } from "@/components/preload";
import { AppShell } from "@/features/shell/app-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Preload paths={["/me"]} />
      <AppShell>{children}</AppShell>
    </>
  );
}
