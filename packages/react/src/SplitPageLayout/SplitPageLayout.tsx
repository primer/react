import React from 'react'
import type {
  PageLayoutContentProps,
  PageLayoutFooterProps,
  PageLayoutHeaderProps,
  PageLayoutPaneProps,
  PageLayoutSidebarProps,
} from '../PageLayout'
import {PageLayout} from '../PageLayout'
import type {WithSlotMarker} from '../utils/types'

// ----------------------------------------------------------------------------
// SplitPageLayout

export type SplitPageLayoutProps = {
  /** Class name for custom styling. */
  className?: string
}

export const Root = React.forwardRef<HTMLDivElement, React.PropsWithChildren<SplitPageLayoutProps>>(
  function Root(props, ref) {
    return (
      <PageLayout
        ref={ref}
        data-component="SplitPageLayout"
        containerWidth="full"
        padding="none"
        columnGap="none"
        rowGap="none"
        _slotsConfig={{
          header: Header,
          footer: Footer,
          sidebar: Sidebar,
        }}
        {...props}
      />
    )
  },
)

Root.displayName = 'SplitPageLayout'

// ----------------------------------------------------------------------------
// SplitPageLayout.Header

export type SplitPageLayoutHeaderProps = PageLayoutHeaderProps

export const Header = React.forwardRef<HTMLElement, React.PropsWithChildren<SplitPageLayoutHeaderProps>>(
  function Header({padding = 'normal', divider = 'line', ...props}, ref) {
    return (
      // eslint-disable-next-line primer-react/direct-slot-children
      <PageLayout.Header
        ref={ref}
        data-component="SplitPageLayout.Header"
        padding={padding}
        divider={divider}
        {...props}
      />
    )
  },
)

Header.displayName = 'SplitPageLayout.Header'

// ----------------------------------------------------------------------------
// SplitPageLayout.Content

export type SplitPageLayoutContentProps = PageLayoutContentProps

export const Content = React.forwardRef<HTMLElement, React.PropsWithChildren<SplitPageLayoutContentProps>>(
  function Content({width = 'large', padding = 'normal', ...props}, ref) {
    return (
      <PageLayout.Content
        ref={ref}
        data-component="SplitPageLayout.Content"
        width={width}
        padding={padding}
        {...props}
      />
    )
  },
)

Content.displayName = 'SplitPageLayout.Content'

// ----------------------------------------------------------------------------
// SplitPageLayout.Pane

export type SplitPageLayoutPaneProps = PageLayoutPaneProps

export const Pane = React.forwardRef<HTMLDivElement, React.PropsWithChildren<SplitPageLayoutPaneProps>>(function Pane(
  {position = 'start', sticky = true, padding = 'normal', divider = 'line', ...props},
  ref,
) {
  return (
    <PageLayout.Pane
      ref={ref}
      data-component="SplitPageLayout.Pane"
      position={position}
      sticky={sticky}
      padding={padding}
      divider={divider}
      {...props}
    ></PageLayout.Pane>
  )
})
Pane.displayName = 'SplitPageLayout.Pane'

// ----------------------------------------------------------------------------
// SplitPageLayout.Sidebar

export type SplitPageLayoutSidebarProps = PageLayoutSidebarProps

export const Sidebar = React.forwardRef<HTMLDivElement, React.PropsWithChildren<SplitPageLayoutSidebarProps>>(
  function Sidebar({position = 'start', padding = 'normal', divider = 'line', ...props}, ref) {
    return (
      <PageLayout.Sidebar
        ref={ref}
        data-component="SplitPageLayout.Sidebar"
        position={position}
        padding={padding}
        divider={divider}
        {...props}
      />
    )
  },
)

Sidebar.displayName = 'SplitPageLayout.Sidebar'

// ----------------------------------------------------------------------------
// SplitPageLayout.Footer

export type SplitPageLayoutFooterProps = PageLayoutFooterProps

export const Footer = React.forwardRef<HTMLElement, React.PropsWithChildren<SplitPageLayoutFooterProps>>(
  function Footer({padding = 'normal', divider = 'line', ...props}, ref) {
    return (
      // eslint-disable-next-line primer-react/direct-slot-children
      <PageLayout.Footer
        ref={ref}
        data-component="SplitPageLayout.Footer"
        padding={padding}
        divider={divider}
        {...props}
      />
    )
  },
)

Footer.displayName = 'SplitPageLayout.Footer'

// ----------------------------------------------------------------------------
// Export
;(Header as WithSlotMarker<typeof Header>).__SLOT__ = PageLayout.Header.__SLOT__
;(Content as WithSlotMarker<typeof Content>).__SLOT__ = PageLayout.Content.__SLOT__
;(Pane as WithSlotMarker<typeof Pane>).__SLOT__ = PageLayout.Pane.__SLOT__
;(Sidebar as WithSlotMarker<typeof Sidebar>).__SLOT__ = PageLayout.Sidebar.__SLOT__
;(Footer as WithSlotMarker<typeof Footer>).__SLOT__ = PageLayout.Footer.__SLOT__

export const SplitPageLayout = Object.assign(Root, {
  Header,
  Content,
  Pane,
  Sidebar,
  Footer,
})
