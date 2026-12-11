import type React from 'react'

// `<a>`-only attributes plus `rel`. Excludes event handlers so polymorphic own props don't override `as` types.
export type AnchorSpecificAttributes = Omit<
  React.AnchorHTMLAttributes<HTMLAnchorElement>,
  Exclude<keyof React.HTMLAttributes<HTMLAnchorElement>, 'rel'>
>
