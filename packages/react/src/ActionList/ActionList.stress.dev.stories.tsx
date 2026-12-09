import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import {StressTest} from '../utils/StressTest'
import {TableIcon} from '@primer/octicons-react'
import {ActionList} from '.'

const meta = preview.type<{args: ComponentProps<typeof ActionList>}>().meta({
  title: 'StressTests/Components/ActionList',
  component: ActionList,
})

const totalIterations = 100

const projects = Array.from({length: totalIterations}, (_, i) => ({
  name: `Project ${i + 1}`,
  scope: `Scope ${i + 1}`,
}))

const mixedProjects = Array.from({length: totalIterations}, (_, i) => ({
  name: `Project ${i + 1}`,
  scope: i % 2 === 0 ? `Scope ${i + 1}` : undefined,
}))

export const SingleSelect = meta.story(() => {
  return (
    <StressTest
      componentName="ActionList"
      title="Single Select"
      description="Selecting a single item from a large list."
      totalIterations={totalIterations}
      renderIteration={count => {
        return (
          <>
            <ActionList selectionVariant="single" showDividers role="menu" aria-label="Project">
              {projects.map((project, index) => (
                <ActionList.Item
                  key={index}
                  role="menuitemradio"
                  selected={index === count}
                  aria-checked={index === count}
                >
                  <ActionList.LeadingVisual>
                    <TableIcon />
                  </ActionList.LeadingVisual>
                  {project.name}
                  <ActionList.Description variant="block">{project.scope}</ActionList.Description>
                </ActionList.Item>
              ))}
            </ActionList>
          </>
        )
      }}
    />
  )
})

export const MixedDescriptions = meta.story(() => {
  return (
    <StressTest
      componentName="ActionList"
      title="Mixed Descriptions"
      description="Stress test with a mix of items with and without descriptions to test :has() selector perf."
      totalIterations={totalIterations}
      renderIteration={count => {
        return (
          <>
            <ActionList selectionVariant="single" showDividers role="menu" aria-label="Project">
              {mixedProjects.map((project, index) => (
                <ActionList.Item
                  key={index}
                  role="menuitemradio"
                  selected={index === count}
                  aria-checked={index === count}
                >
                  <ActionList.LeadingVisual>
                    <TableIcon />
                  </ActionList.LeadingVisual>
                  {project.name}
                  {project.scope ? (
                    <ActionList.Description variant="block">{project.scope}</ActionList.Description>
                  ) : null}
                </ActionList.Item>
              ))}
            </ActionList>
          </>
        )
      }}
    />
  )
})
