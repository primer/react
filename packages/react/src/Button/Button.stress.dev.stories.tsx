import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import {StressTest} from '../utils/StressTest'
import {Button} from '.'

const meta = preview.type<{args: ComponentProps<typeof Button>}>().meta({
  title: 'StressTests/Components/Button',
  component: Button,
})

const totalIterations = 500

export const LabelUpdate = meta.story(() => {
  return (
    <StressTest
      componentName="Button"
      title="Label update"
      description="Update the label a large number of times."
      totalIterations={totalIterations}
      renderIteration={count => (
        <div>
          <Button variant="primary" size="large" onClick={() => {}}>
            {`Button ${count + 1}`}
          </Button>
          <Button variant="default" size="medium" onClick={() => {}}>
            {`Button ${count + 1}`}
          </Button>
          <Button variant="danger" size="small" onClick={() => {}}>
            {`Button ${count + 1}`}
          </Button>
        </div>
      )}
    />
  )
})

export const CountUpdate = meta.story(() => {
  return (
    <StressTest
      componentName="Button"
      title="Count update"
      description="Update the count a large number of times."
      totalIterations={totalIterations}
      renderIteration={count => (
        <div>
          <Button variant="primary" size="large" onClick={() => {}} count={count}>
            Button
          </Button>
          <Button variant="default" size="medium" onClick={() => {}} count={count}>
            Button
          </Button>
          <Button variant="danger" size="small" onClick={() => {}} count={count}>
            Button
          </Button>
        </div>
      )}
    />
  )
})
