import type React from 'react'

/**
 * The attributes `<a>` adds on top of the global HTML attributes, plus `rel`. Event handlers and other global
 * attributes are excluded so polymorphic components can use this as own props without overriding the prop types
 * inferred from `as`.
 */
export type AnchorSpecificAttributes = Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  Exclude<keyof React.HTMLAttributes<HTMLAnchorElement>, 'rel'>
>
