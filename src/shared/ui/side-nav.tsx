import { ComponentProps, ReactNode, useId } from 'react';

import { cn } from '../lib';

export type SideNavProps = ComponentProps<'nav'>;

export function SideNav({ className, ...props }: SideNavProps) {
  return <nav className={cn('flex w-full flex-col', className)} {...props} />;
}

export type SideNavGroupProps = ComponentProps<'div'> & {
  title?: string;
  action?: ReactNode;
};

export function SideNavGroup({ title, action, className, children, ...props }: SideNavGroupProps) {
  const titleId = useId();

  return (
    <div
      role={title ? 'group' : undefined}
      aria-labelledby={title ? titleId : undefined}
      className={cn('flex flex-col gap-4', className)}
      {...props}
    >
      {title && (
        <div className="flex items-center justify-between pl-12">
          <span id={titleId} className="text-caption-bold text-text-muted">
            {title}
          </span>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function SideNavSeparator({ className, ...props }: ComponentProps<'hr'>) {
  return <hr className={cn('my-4 border-border-subtle', className)} {...props} />;
}
