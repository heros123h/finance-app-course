"use client";

import { useState } from "react";
import { Lock, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CategoryIcon } from "@/components/shared/category-icon";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import type { CategoryOption } from "@/components/shared/types";
import { deleteCategory } from "@/actions/category.actions";
import type { TxType } from "@/lib/validations";
import { CategoryFormModal } from "./category-form-modal";

export type ManagedCategory = CategoryOption & { isSystem: boolean; usage: number };

export function CategoryManager({ categories }: { categories: ManagedCategory[] }) {
  const [editing, setEditing] = useState<ManagedCategory | null>(null);
  const [adding, setAdding] = useState<TxType | null>(null);

  const groups: { type: TxType; title: string }[] = [
    { type: "EXPENSE", title: "Danh mục chi tiêu" },
    { type: "INCOME", title: "Danh mục thu nhập" },
  ];

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {groups.map((g) => (
        <div key={g.type} className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">{g.title}</h3>
            <Button size="sm" variant="outline" onClick={() => setAdding(g.type)}>
              <Plus /> Thêm
            </Button>
          </div>
          <ul className="divide-y rounded-lg border">
            {categories
              .filter((c) => c.type === g.type)
              .map((c) => {
                const blocked = c.isSystem || c.usage > 0;
                return (
                  <li key={c.id} className="flex items-center gap-3 px-3 py-2">
                    <CategoryIcon icon={c.icon} color={c.color} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-sm">{c.name}</span>
                    {c.isSystem && (
                      <Badge variant="outline" className="gap-1 text-muted-foreground">
                        <Lock className="size-3" /> Mặc định
                      </Badge>
                    )}
                    {c.usage > 0 && <span className="text-xs text-muted-foreground tabular-nums">{c.usage} mục</span>}
                    <Button variant="ghost" size="icon-sm" aria-label={`Sửa ${c.name}`} onClick={() => setEditing(c)}>
                      <Pencil />
                    </Button>
                    {blocked ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span tabIndex={0}>
                            <Button variant="ghost" size="icon-sm" disabled aria-label={`Không thể xóa ${c.name}`}>
                              <Trash2 />
                            </Button>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent>
                          {c.isSystem ? "Danh mục mặc định không thể xóa" : "Đang có giao dịch hoặc khoản định kỳ gắn kèm"}
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <ConfirmDialog
                        title={`Xóa danh mục “${c.name}”?`}
                        description="Danh mục chưa có giao dịch nào nên có thể xóa an toàn."
                        onConfirm={async () => {
                          const res = await deleteCategory(c.id);
                          if (res.ok) toast.success(res.message);
                          else toast.error(res.error);
                          return res.ok;
                        }}
                        trigger={
                          <Button variant="ghost" size="icon-sm" aria-label={`Xóa ${c.name}`} className="text-muted-foreground hover:text-destructive">
                            <Trash2 />
                          </Button>
                        }
                      />
                    )}
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
      <CategoryFormModal open={!!editing} onOpenChange={(o) => !o && setEditing(null)} category={editing} />
      <CategoryFormModal open={!!adding} onOpenChange={(o) => !o && setAdding(null)} defaultType={adding ?? "EXPENSE"} />
    </div>
  );
}
