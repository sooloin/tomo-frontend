import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { CategoryRow } from './category-row';

const meta = {
  title: 'pages/todo/CategoryRow',
  component: CategoryRow,
  args: {
    name: '디자인',
    todoCount: 4,
    onEdit: fn(),
    onDelete: fn(),
  },
  decorators: [
    (Story) => (
      <div className="w-[376px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CategoryRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

// 이름은 최대 10자지만, 좁은 폭에서도 버튼이 밀리지 않는지 확인
export const LongName: Story = {
  args: { name: '엄청커다란모기가내발을물었어간지러웠어', todoCount: 12 },
};

export const NoTodos: Story = {
  args: { todoCount: 0 },
};

export const Interaction: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: '디자인 수정' }));
    await expect(args.onEdit).toHaveBeenCalledOnce();

    await userEvent.click(canvas.getByRole('button', { name: '디자인 삭제' }));
    await expect(args.onDelete).toHaveBeenCalledOnce();
  },
};

export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: '디자인 수정' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onEdit).toHaveBeenCalledOnce();

    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: '디자인 삭제' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onDelete).toHaveBeenCalledOnce();
  },
};
