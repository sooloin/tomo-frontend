import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';
import { useArgs } from 'storybook/preview-api';
import { expect, fn, screen, userEvent, within } from 'storybook/test';

import type { Todo, TodoStatus } from '../model/todo';
import { TodoItem } from './todo-item';

const baseTodo: Todo = {
  id: 1,
  title: '디자인 컨셉 정리',
  status: 'OPEN',
  priority: 'HIGH',
  category: { id: 1, name: '디자인' },
  dueDate: '2026-11-24',
  estimatedMinutes: 25,
  alarmTime: '10:30',
};

const meta = {
  title: 'entities/todo/TodoItem',
  component: TodoItem,
  args: {
    todo: baseTodo,
    onToggle: fn(),
    onOpen: fn(),
    onFocusStart: fn(),
    onEdit: fn(),
    onDelete: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[888px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TodoItem>;

export default meta;

type Story = StoryObj<typeof meta>;

type StatusArgs = ComponentProps<typeof TodoItem> & { status: TodoStatus };

const withStatus: StoryObj<StatusArgs> = {
  args: { status: 'OPEN' },
  argTypes: {
    status: { control: 'inline-radio', options: ['OPEN', 'DONE'] },
  },
  render: function Render({ status, todo, onToggle, ...args }) {
    const [, updateArgs] = useArgs<StatusArgs>();

    return (
      <TodoItem
        {...args}
        todo={{ ...todo, status }}
        onToggle={(done) => {
          updateArgs({ status: done ? 'DONE' : 'OPEN' });
          onToggle?.(done);
        }}
      />
    );
  },
};

export const Playground: StoryObj<StatusArgs> = {
  ...withStatus,
};

export const Done: Story = {
  args: { todo: { ...baseTodo, status: 'DONE' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole('button', { name: /집중/ })).not.toBeInTheDocument();
  },
};

export const Minimal: Story = {
  args: {
    todo: { ...baseTodo, priority: null, category: null, alarmTime: null },
  },
};

export const Priorities: Story = {
  render: (args) => (
    <div>
      <TodoItem {...args} todo={{ ...baseTodo, id: 1, priority: 'HIGH' }} />
      <TodoItem {...args} todo={{ ...baseTodo, id: 2, priority: 'MEDIUM' }} />
      <TodoItem {...args} todo={{ ...baseTodo, id: 3, priority: 'LOW' }} />
    </div>
  ),
};

async function clickAt(element: Element) {
  const rect = element.getBoundingClientRect();
  const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
  if (!top) throw new Error('클릭할 요소를 찾지 못했어요');
  await userEvent.click(top);
}
export const RowClick: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await clickAt(canvas.getByText(/마감/));
    await expect(args.onOpen).toHaveBeenCalledTimes(1);

    await clickAt(canvas.getByRole('checkbox'));
    await expect(args.onToggle).toHaveBeenCalledWith(true);

    await clickAt(canvas.getByRole('button', { name: /집중/ }));
    await expect(args.onFocusStart).toHaveBeenCalledOnce();

    await clickAt(canvas.getByRole('button', { name: /더보기/ }));
    await userEvent.click(await screen.findByRole('menuitem', { name: '수정하기' }));
    await expect(args.onEdit).toHaveBeenCalledOnce();

    await expect(args.onOpen).toHaveBeenCalledTimes(1);
  },
};

export const Keyboard: StoryObj<StatusArgs> = {
  ...withStatus,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const checkbox = canvas.getByRole('checkbox');

    await userEvent.tab();
    await expect(checkbox).toHaveFocus();

    await userEvent.keyboard(' ');
    await expect(checkbox).toBeChecked();
    await expect(args.onToggle).toHaveBeenLastCalledWith(true);
    await expect(canvas.queryByRole('button', { name: /집중/ })).not.toBeInTheDocument();

    await userEvent.keyboard(' ');
    await expect(checkbox).not.toBeChecked();
    await expect(args.onToggle).toHaveBeenLastCalledWith(false);
    await expect(canvas.getByRole('button', { name: /집중/ })).toBeInTheDocument();

    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: '디자인 컨셉 정리' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onOpen).toHaveBeenCalledOnce();
  },
};
