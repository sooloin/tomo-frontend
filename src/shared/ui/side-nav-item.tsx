import { ComponentProps } from 'react';

import { cn } from '../lib';
import { Icon } from './icon';
import { IconName } from './icon-glyphs';

export type SideNavItemProps = Omit<ComponentProps<'button'>, 'children'> & {
  icon?: IconName;
  label: string;
  count?: number;
  active?: boolean;
};

export function SideNavItem({
  icon,
  label,
  count,
  active = false,
  type = 'button',
  className,
  ...props
}: SideNavItemProps) {
  return (
    <button
      type={type}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group flex w-full cursor-pointer items-center gap-12 rounded-md px-12 py-8 transition-colors',
        'text-label text-text-primary hover:bg-bg-soft',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
        'aria-[current=page]:bg-accent-tomato-soft aria-[current=page]:text-label-bold aria-[current=page]:text-accent-tomato',
        'disabled:pointer-events-none disabled:text-text-disabled',
        className,
      )}
      {...props}
    >
      {icon && (
        <Icon
          name={icon}
          className="size-20 text-text-secondary group-disabled:text-text-disabled group-aria-[current=page]:text-accent-tomato"
        />
      )}
      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
      {count !== undefined && (
        <span className="shrink-0 text-label text-text-muted tabular-nums group-disabled:text-text-disabled group-aria-[current=page]:text-accent-tomato">
          {count}
        </span>
      )}
    </button>
  );
}
