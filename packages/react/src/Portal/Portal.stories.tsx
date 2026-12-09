import preview from '../../.storybook/preview'
import {Portal} from './Portal'
import classes from './Portal.stories.module.css'
import {clsx} from 'clsx'

const meta = preview.meta({
  title: 'Behaviors/Portal',
  component: Portal,
})

export const Default = meta.story(() => (
  <>
    Root position
    <div className={clsx(classes.PortalContainer, classes.OuterContainer)}>
      Outer container
      <div className={clsx(classes.PortalContainer, classes.InnerContainer)}>
        Inner container
        <Portal>
          Portaled content rendered at <code>&lt;BaseStyles&gt;</code> root.
        </Portal>
      </div>
    </div>
  </>
))
