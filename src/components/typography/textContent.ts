import { Children, isValidElement, type ReactNode } from 'react';

/** Flatten string/number children (including fragments) into one string. */
export function textContent(children: ReactNode): string {
  let out = '';
  Children.forEach(children, (child) => {
    if (typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint') out += String(child);
    else if (isValidElement<{ children?: ReactNode }>(child)) out += textContent(child.props.children);
  });
  return out;
}
