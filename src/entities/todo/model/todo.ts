export type TodoStatus = 'OPEN' | 'DONE';
export type TodoPriority = 'HIGH' | 'MEDIUM' | 'LOW';
export type Todo = {
  id: number;
  title: string;
  status: TodoStatus;
  priority: TodoPriority | null;
  category: { id: number; name: string } | null;
  dueDate: string;
  estimatedMinutes: number;
  alarmTime: string | null;
};

export const TODO_PRIORITY_LABEL: Record<TodoPriority, string> = {
  HIGH: '높음',
  MEDIUM: '보통',
  LOW: '낮음',
};

export function formatTodoDueDate(dueDate: string) {
  const [, month, day] = dueDate.split('-').map(Number);
  return `${month}월 ${day}일`;
}
