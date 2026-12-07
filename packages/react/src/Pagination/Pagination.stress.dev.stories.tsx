import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import Pagination from './Pagination'
import {StressTest} from '../utils/StressTest'

const meta = preview.type<{args: ComponentProps<typeof Pagination>}>().meta({
  title: 'StressTests/Components/Pagination',
  component: Pagination,
})

const totalIterations = 500

export const PageUpdate = meta.story(() => {
  return (
    <StressTest
      componentName="Pagination"
      title="Page update"
      description="Navigation through a large number of pages."
      totalIterations={totalIterations}
      renderIteration={count => (
        <Pagination pageCount={totalIterations} currentPage={count + 1} showPages={{narrow: false}} />
      )}
    />
  )
})
