import preview from '../../.storybook/preview'
import {Placeholder} from '../Placeholder'
import {PageLayout} from './PageLayout'

const meta = preview.meta({
  title: 'Components/PageLayout/Responsive Variants',
  parameters: {
    layout: 'fullscreen',
    controls: {expanded: true},
  },
})

/**
 * Test responsive divider variants on Header.
 * Resize the viewport to see different divider styles at different breakpoints.
 */
export const HeaderDividerResponsive = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Header divider={{narrow: 'filled', regular: 'line', wide: 'none'}}>
        <Placeholder height={64} label="Header divider: filled (narrow) → line (regular) → none (wide)" />
      </PageLayout.Header>
      <PageLayout.Content>
        <Placeholder height={400} label="Content" />
      </PageLayout.Content>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The header divider changes based on viewport width: **filled** on narrow viewports, **line** on regular viewports, and **none** on wide viewports.',
      },
    },
  },
})

/**
 * Test responsive hidden state on Header.
 * Resize the viewport to see the header hide/show at different breakpoints.
 */
export const HeaderHiddenResponsive = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Header hidden={{narrow: false, regular: false, wide: true}}>
        <Placeholder height={64} label="Header: visible (narrow + regular) → hidden (wide)" />
      </PageLayout.Header>
      <PageLayout.Content>
        <Placeholder height={400} label="Content" />
      </PageLayout.Content>
      <PageLayout.Pane>
        <Placeholder height={200} label="Pane" />
      </PageLayout.Pane>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story: 'The header is **visible** on narrow and regular viewports, and **hidden** on wide viewports.',
      },
    },
  },
})

/**
 * Test responsive divider variants on Footer.
 * Resize the viewport to see different divider styles at different breakpoints.
 */
export const FooterDividerResponsive = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Content>
        <Placeholder height={400} label="Content" />
      </PageLayout.Content>
      <PageLayout.Footer divider={{narrow: 'none', regular: 'line', wide: 'line'}}>
        <Placeholder height={64} label="Footer divider: none (narrow) → line (regular + wide)" />
      </PageLayout.Footer>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story: 'The footer divider is **none** on narrow viewports, and **line** on regular and wide viewports.',
      },
    },
  },
})

/**
 * Test responsive hidden state on Footer.
 * Resize the viewport to see the footer hide/show at different breakpoints.
 */
export const FooterHiddenResponsive = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Content>
        <Placeholder height={400} label="Content" />
      </PageLayout.Content>
      <PageLayout.Pane>
        <Placeholder height={200} label="Pane" />
      </PageLayout.Pane>
      <PageLayout.Footer hidden={{narrow: false, regular: false, wide: true}}>
        <Placeholder height={64} label="Footer: visible (narrow + regular) → hidden (wide)" />
      </PageLayout.Footer>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story: 'The footer is **visible** on narrow and regular viewports, and **hidden** on wide viewports.',
      },
    },
  },
})

/**
 * Test responsive hidden state on Content.
 * Resize the viewport to see the content hide/show at different breakpoints.
 */
export const ContentHiddenResponsive = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Header>
        <Placeholder height={64} label="Header" />
      </PageLayout.Header>
      <PageLayout.Content hidden={{narrow: true, regular: false, wide: false}}>
        <Placeholder height={400} label="Content: hidden (narrow) → visible (regular + wide)" />
      </PageLayout.Content>
      <PageLayout.Pane>
        <Placeholder height={200} label="Pane" />
      </PageLayout.Pane>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story: 'The content is **hidden** on narrow viewports, and **visible** on regular and wide viewports.',
      },
    },
  },
})

/**
 * Test responsive position on Pane.
 * Resize the viewport to see the pane move between start and end positions.
 */
export const PanePositionResponsive = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Header>
        <Placeholder height={64} label="Header" />
      </PageLayout.Header>
      <PageLayout.Content>
        <Placeholder height={400} label="Content" />
      </PageLayout.Content>
      <PageLayout.Pane position={{narrow: 'end', regular: 'start', wide: 'start'}}>
        <Placeholder height={200} label="Pane position: end (narrow) → start (regular + wide)" />
      </PageLayout.Pane>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The pane position changes based on viewport width: **end** (below content) on narrow viewports, **start** (left sidebar) on regular and wide viewports.',
      },
    },
  },
})

/**
 * Test responsive divider variants on Pane.
 * Resize the viewport to see different divider styles at different breakpoints.
 */
export const PaneDividerResponsive = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Content>
        <Placeholder height={400} label="Content" />
      </PageLayout.Content>
      <PageLayout.Pane divider={{narrow: 'filled', regular: 'line', wide: 'none'}}>
        <Placeholder height={200} label="Pane divider: filled (narrow) → line (regular) → none (wide)" />
      </PageLayout.Pane>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The pane divider changes based on viewport width: **filled** on narrow viewports, **line** on regular viewports, and **none** on wide viewports.',
      },
    },
  },
})

/**
 * Test responsive hidden state on Pane.
 * Resize the viewport to see the pane hide/show at different breakpoints.
 */
export const PaneHiddenResponsive = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Header>
        <Placeholder height={64} label="Header" />
      </PageLayout.Header>
      <PageLayout.Content>
        <Placeholder height={400} label="Content" />
      </PageLayout.Content>
      <PageLayout.Pane hidden={{narrow: true, regular: false, wide: false}}>
        <Placeholder height={200} label="Pane: hidden (narrow) → visible (regular + wide)" />
      </PageLayout.Pane>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story: 'The pane is **hidden** on narrow viewports, and **visible** on regular and wide viewports.',
      },
    },
  },
})

/**
 * Test all responsive variants together in a complex layout.
 * This story demonstrates multiple responsive properties working together.
 */
export const ComplexResponsiveLayout = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Header
        divider={{narrow: 'filled', regular: 'line', wide: 'none'}}
        hidden={{narrow: false, regular: false, wide: false}}
      >
        <Placeholder height={64} label="Header divider: filled (narrow) → line (regular) → none (wide)" />
      </PageLayout.Header>
      <PageLayout.Content hidden={{narrow: false, regular: false, wide: false}}>
        <Placeholder height={400} label="Content (always visible)" />
      </PageLayout.Content>
      <PageLayout.Pane
        position={{narrow: 'end', regular: 'start', wide: 'start'}}
        divider={{narrow: 'filled', regular: 'line', wide: 'line'}}
        hidden={{narrow: false, regular: false, wide: false}}
      >
        <Placeholder height={200} label="Pane: end + filled divider (narrow) → start + line divider (regular + wide)" />
      </PageLayout.Pane>
      <PageLayout.Footer divider={{narrow: 'filled', regular: 'line', wide: 'none'}}>
        <Placeholder height={64} label="Footer divider: filled (narrow) → line (regular) → none (wide)" />
      </PageLayout.Footer>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'A complex layout demonstrating multiple responsive properties working together. Resize the viewport to see how all the responsive variants change at different breakpoints.',
      },
    },
  },
})

/**
 * Test responsive behavior with backward compatibility props.
 * This ensures the deprecated props still work correctly.
 */
export const BackwardCompatibilityTest = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Header divider="line" dividerWhenNarrow="filled">
        <Placeholder height={64} label="Header using deprecated dividerWhenNarrow prop" />
      </PageLayout.Header>
      <PageLayout.Pane position="start" positionWhenNarrow="start" divider="line" dividerWhenNarrow="filled">
        <Placeholder height={200} label="Pane using deprecated positionWhenNarrow and dividerWhenNarrow props" />
      </PageLayout.Pane>
      <PageLayout.Content>
        <Placeholder height={400} label="Content" />
      </PageLayout.Content>
      <PageLayout.Footer divider="line" dividerWhenNarrow="filled">
        <Placeholder height={64} label="Footer using deprecated dividerWhenNarrow prop" />
      </PageLayout.Footer>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Tests backward compatibility with deprecated props like `dividerWhenNarrow` and `positionWhenNarrow`. These should still work correctly alongside the new responsive value format.',
      },
    },
  },
})

/**
 * Test SSR-safe responsive behavior.
 * This story ensures no layout shift occurs during hydration.
 */
export const SSRSafeResponsive = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Header divider={{narrow: 'filled', regular: 'line'}}>
        <Placeholder height={64} label="Header divider: filled (narrow) → line (regular + wide)" />
      </PageLayout.Header>
      <PageLayout.Content>
        <Placeholder height={400} label="Content" />
      </PageLayout.Content>
      <PageLayout.Pane position={{narrow: 'end', regular: 'start'}} divider={{narrow: 'filled', regular: 'line'}}>
        <Placeholder height={200} label="Pane: end + filled divider (narrow) → start + line divider (regular + wide)" />
      </PageLayout.Pane>
    </PageLayout>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'Demonstrates SSR-safe responsive behavior. The header divider is **filled** on narrow viewports and **line** on regular and wide viewports. The pane is positioned at **end** with a **filled** divider on narrow viewports, and at **start** with a **line** divider on regular and wide viewports. All responsive values are handled through CSS data attributes and media queries, preventing layout shift during hydration. This follows ADR-018 for responsive values.',
      },
    },
  },
})

/**
 * Regression test for whitespace gap issue on narrow viewports.
 * @see https://github.com/github/primer/issues/6253
 *
 * **The bug:** When PageLayout has a fixed/forced height (e.g., `height: 100%`) and the viewport is narrow,
 * the PageLayoutContent container becomes taller than its children need.
 * With `flex-direction: row` + `flex-wrap: wrap`, the extra vertical space is distributed as a gap
 * around the wrapped rows (due to default `align-content: stretch`), causing a visible whitespace gap above the pane.
 *
 * **The fix:** On narrow viewports, `flex-direction: column` ensures items stack vertically without row-based distribution.
 * Extra space is absorbed by `flex-grow` on the content instead of appearing as a gap.
 */

export const FixedHeightResponsive = meta.story({
  render: () => (
    <div style={{height: '100vh', display: 'flex', flexDirection: 'column'}}>
      <PageLayout
        containerWidth="full"
        columnGap="none"
        padding="none"
        style={{
          height: '100%',
        }}
      >
        <PageLayout.Pane position="start">
          <Placeholder height={300} label="Pane" />
        </PageLayout.Pane>
        <PageLayout.Content width="full" padding="none">
          <Placeholder height={300} label="Content" />
        </PageLayout.Content>
      </PageLayout>
    </div>
  ),
  globals: {
    viewport: {
      value: 'xsmall', // 320px width
      isRotated: false,
    },
  },
})
