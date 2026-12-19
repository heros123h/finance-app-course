import { Badge } from "@/components/ui/badge";
import { dueLabel, getDueStatus } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function DueBadge({ date, className }: { date: Date; className?: string }) {
  const due = getDueStatus(date);
  const tone =
    due.status === "overdue"
      ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400"
      : due.status === "today"
        ? "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400"
        : due.status === "soon"
          ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/15 dark:text-yellow-300"
          : "bg-muted text-muted-foreground";
  return (
    <Badge variant="secondary" className={cn("border-0 font-medium", tone, className)}>
      {dueLabel(due)}
    </Badge>
  );
}
