import preview from '../../.storybook/preview'
import ButtonGroup from './ButtonGroup'
import {Button, IconButton, LinkButton} from '../Button'
import {CopilotIcon} from '@primer/octicons-react'
import BaseStyles from '../BaseStyles'
import {Tooltip} from '../TooltipV2'

const meta = preview.meta({
  title: 'Components/ButtonGroup/Dev',
  component: ButtonGroup,
  decorators: [
    Story => {
      // Add some padding to the wrapper box to make sure tooltip v1 is always in the viewport
      return (
        <BaseStyles>
          <div style={{padding: 'var(--base-size-32)'}}>{Story()}</div>
        </BaseStyles>
      )
    },
  ],
})

export const LinkAndButtonWithTooltip2 = meta.story(() => (
  <ButtonGroup style={{paddingLeft: '8px'}}>
    <Tooltip text="Additional info about the link">
      <Button as="a" href="https://primer.style">
        Link
      </Button>
    </Tooltip>
    <IconButton icon={CopilotIcon} aria-label="Open GitHub Copilot chat" />
  </ButtonGroup>
))

export const ButtonAndLinkWithTooltip2 = meta.story(() => (
  <ButtonGroup style={{paddingLeft: '8px'}}>
    <IconButton icon={CopilotIcon} aria-label="Open GitHub Copilot chat" />
    <Tooltip text="Additional info about the link">
      <Button as="a" href="https://primer.style">
        Link
      </Button>
    </Tooltip>
  </ButtonGroup>
))

export const ButtonGroupSingleButton = meta.story(() => (
  <ButtonGroup>
    <IconButton icon={CopilotIcon} aria-label="Open GitHub Copilot chat" />
    <div></div>
  </ButtonGroup>
))

export const LinkButtonWithIconButtons = meta.story(() => (
  <ButtonGroup>
    <LinkButton size="small" style={{color: 'deeppink'}} href="https://primer.style">
      Small link
    </LinkButton>
    <Button className="testCustomClassnameColor">Pink link</Button>
    <IconButton icon={CopilotIcon} aria-label="Open GitHub Copilot chat" />
    <IconButton icon={CopilotIcon} aria-label="Open GitHub Copilot chat" />
  </ButtonGroup>
))
