import { cn } from '@/shared/lib';
import { IconButton } from '@/shared/ui';

export type CategoryRowProps = {
  name: string;
  todoCount: number;
  onEdit?: () => void;
  onDelete?: () => void;
  className?: string;
};

export function CategoryRow({ name, todoCount, onEdit, onDelete, className }: CategoryRowProps) {
  return (
    <div
      className={cn(
        'flex h-48 items-center gap-8 border-b border-border-subtle pr-4 pl-12',
        className,
      )}
    >
      <span aria-hidden className="size-8 shrink-0 rounded-full bg-accent-tomato" />
      <span className="min-w-0 flex-1 truncate text-label text-text-primary">{name}</span>
      <span className="shrink-0 text-label text-text-secondary">To-do {todoCount}개</span>

      <div className="flex shrink-0 items-center">
        <IconButton icon="edit" aria-label={`${name} 수정`} onClick={onEdit} />
        <IconButton
          icon="trash"
          aria-label={`${name} 삭제`}
          onClick={onDelete}
          className="text-text-primary"
        />
      </div>
    </div>
  );
}
