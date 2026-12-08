import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { IconButton } from './icon-button';
import { SideNav, SideNavGroup, type SideNavProps, SideNavSeparator } from './side-nav';
import { SideNavItem } from './side-nav-item';

// 렌더링과 테스트가 같은 데이터를 쓰도록 한 곳에서 정의한다.
const TOP_ITEMS = [
  { icon: 'today', label: '오늘', count: 4 },
  { icon: 'upcoming', label: '예정', count: 4 },
  { icon: 'list', label: '전체', count: 12 },
] as const;

const STANDALONE_ITEM = { icon: 'calendar', label: '캘린더' } as const;

const GROUP_TITLE = '프론트엔드';
const GROUP_ACTION_LABEL = '그룹 관리';

const GROUP_ITEMS = [
  { label: '강민주', count: 4 },
  { label: '전병훈', count: 4 },
  { label: '조수빈', count: 4 },
  { label: '아주 긴 하위 항목 이름은 말줄임 처리돼요', count: 128 },
] as const;

// 버튼 이름에는 개수도 붙어서("오늘 4") 앞부분만 맞춘다.
const startsWith = (label: string) =>
  new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);

const meta = {
  title: 'Components/SideNav',
  component: SideNav,
  args: { 'aria-label': '예시 메뉴' },
  decorators: [
    (Story) => (
      <div className="w-[232px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SideNav>;

export default meta;
type Story = StoryObj<typeof meta>;

function GroupAction() {
  return <IconButton icon="plus" aria-label={GROUP_ACTION_LABEL} className="size-32" />;
}

function FullExample(args: SideNavProps) {
  const [selected, setSelected] = useState<string>(TOP_ITEMS[0].label);

  const select = (label: string) => ({
    active: selected === label,
    onClick: () => setSelected(label),
  });

  return (
    <SideNav {...args}>
      <SideNavGroup>
        {TOP_ITEMS.map((item) => (
          <SideNavItem key={item.label} {...item} {...select(item.label)} />
        ))}
      </SideNavGroup>
      <SideNavSeparator />
      <SideNavItem {...STANDALONE_ITEM} {...select(STANDALONE_ITEM.label)} />
      <SideNavSeparator />
      <SideNavGroup title={GROUP_TITLE} action={<GroupAction />}>
        {GROUP_ITEMS.map((item) => (
          <SideNavItem key={item.label} {...item} {...select(item.label)} />
        ))}
      </SideNavGroup>
    </SideNav>
  );
}

export const Playground: Story = {
  render: (args) => <FullExample {...args} />,
};

// 제목 없는 그룹
export const Group: Story = {
  render: (args) => (
    <SideNav {...args}>
      <SideNavGroup>
        {TOP_ITEMS.map((item, index) => (
          <SideNavItem key={item.label} {...item} active={index === 0} />
        ))}
      </SideNavGroup>
    </SideNav>
  ),
};

// 구분선으로 나뉜 단독 항목
export const Separator: Story = {
  render: (args) => (
    <SideNav {...args}>
      <SideNavItem {...TOP_ITEMS[0]} />
      <SideNavSeparator />
      <SideNavItem {...STANDALONE_ITEM} />
    </SideNav>
  ),
};

// 제목 + 액션 버튼이 있는 그룹
export const GroupWithTitle: Story = {
  render: (args) => (
    <SideNav {...args}>
      <SideNavGroup title={GROUP_TITLE} action={<GroupAction />}>
        {GROUP_ITEMS.map((item) => (
          <SideNavItem key={item.label} {...item} />
        ))}
      </SideNavGroup>
    </SideNav>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('group', { name: GROUP_TITLE })).toBeInTheDocument();
  },
};

// 부모가 선택 상태를 들고 있고, 클릭하면 바꿔주는 예시
export const Selectable: Story = {
  render: function Render(args) {
    const [selected, setSelected] = useState<string>(TOP_ITEMS[0].label);

    return (
      <SideNav {...args}>
        <SideNavGroup>
          {TOP_ITEMS.map((item) => (
            <SideNavItem
              key={item.label}
              {...item}
              active={selected === item.label}
              onClick={() => setSelected(item.label)}
            />
          ))}
        </SideNavGroup>
      </SideNav>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const first = canvas.getByRole('button', { name: startsWith(TOP_ITEMS[0].label) });
    const second = canvas.getByRole('button', { name: startsWith(TOP_ITEMS[1].label) });

    await expect(first).toHaveAttribute('aria-current', 'page');

    await userEvent.click(second);
    await expect(second).toHaveAttribute('aria-current', 'page');
    await expect(first).not.toHaveAttribute('aria-current');

    await userEvent.tab({ shift: true });
    await expect(first).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(first).toHaveAttribute('aria-current', 'page');
  },
};

export const Keyboard: Story = {
  render: (args) => <FullExample {...args} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const byLabel = (label: string) => canvas.getByRole('button', { name: startsWith(label) });

    const order = [
      ...TOP_ITEMS.map((item) => byLabel(item.label)),
      byLabel(STANDALONE_ITEM.label),
      canvas.getByRole('button', { name: GROUP_ACTION_LABEL }),
      ...GROUP_ITEMS.map((item) => byLabel(item.label)),
    ];

    // 1) Tab 순서가 화면 순서와 같다
    for (const item of order) {
      await userEvent.tab();
      await expect(item).toHaveFocus();
    }

    const first = byLabel(TOP_ITEMS[0].label);
    const last = byLabel(GROUP_ITEMS[GROUP_ITEMS.length - 1].label);
    const beforeLast = byLabel(GROUP_ITEMS[GROUP_ITEMS.length - 2].label);

    // 2) 마지막 항목에서 Enter → 선택이 옮겨간다
    await expect(first).toHaveAttribute('aria-current', 'page');
    await userEvent.keyboard('{Enter}');
    await expect(last).toHaveAttribute('aria-current', 'page');
    await expect(first).not.toHaveAttribute('aria-current');

    // 3) Shift+Tab으로 한 칸 올라가 Space → 그 항목이 선택된다
    await userEvent.tab({ shift: true });
    await expect(beforeLast).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(beforeLast).toHaveAttribute('aria-current', 'page');
    await expect(last).not.toHaveAttribute('aria-current');
  },
};
