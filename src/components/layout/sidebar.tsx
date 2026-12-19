import { Brand } from "./brand";
import { NavLinks } from "./nav-links";
import { ThemeToggle } from "./theme-toggle";

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar py-5 lg:flex">
      <Brand />
      <div className="mt-6 flex-1 px-3">
        <NavLinks />
      </div>
      <div className="flex items-center justify-between px-5 text-xs text-muted-foreground">
        <span>Giao diện</span>
        <ThemeToggle />
      </div>
    </aside>
  );
}
