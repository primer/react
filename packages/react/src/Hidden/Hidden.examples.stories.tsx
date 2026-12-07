import preview from '../../.storybook/preview'
import {Button} from '../Button'
import Link from '../Link'
import Text from '../Text'
import StateLabel from '../StateLabel'
import BranchName from '../BranchName'
import {ArrowRightIcon} from '@primer/octicons-react'

import {PageHeader} from '../PageHeader'
import {Hidden} from '.'
import classes from './Hidden.examples.stories.module.css'

const meta = preview.meta({
  title: 'Experimental/Components/Hidden/Examples',
  parameters: {
    layout: 'fullscreen',
    controls: {expanded: true},
  },
  args: {},
})

const setNarrowViewport = {
  viewport: {
    value: 'small',
    isRotated: false,
  },
}
function WebhooksExample() {
  return (
    <div style={{padding: 'var(--base-size-12)'}}>
      <PageHeader role="banner" aria-label="Webhooks">
        <PageHeader.ContextArea>
          <PageHeader.ParentLink href="http://github.com">Repository settings</PageHeader.ParentLink>
        </PageHeader.ContextArea>
        <PageHeader.TitleArea>
          <PageHeader.Title as="h2">Webhooks</PageHeader.Title>

          <PageHeader.Actions>
            <Hidden when={['narrow']}>
              <Button variant="primary">New webhook</Button>
            </Hidden>

            <Hidden when={['regular', 'wide']}>
              <Button variant="primary">New</Button>
            </Hidden>
          </PageHeader.Actions>
        </PageHeader.TitleArea>
      </PageHeader>
    </div>
  )
}

export const Webhooks = meta.story(() => <WebhooksExample />)

export const WebhooksOnNarrowViewport = meta.story({
  render: () => {
    return <WebhooksExample />
  },
  globals: setNarrowViewport,
})

function PullRequestPageExample() {
  return (
    <div style={{padding: 'var(--base-size-12)'}}>
      <PageHeader role="banner" aria-label="Add Hidden utility component">
        <PageHeader.ContextArea>
          <PageHeader.ParentLink href="http://github.com">Pull requests</PageHeader.ParentLink>
        </PageHeader.ContextArea>
        <PageHeader.TitleArea>
          <PageHeader.Title as="h2">Add Hidden utility component</PageHeader.Title>
        </PageHeader.TitleArea>
        <PageHeader.Description>
          <StateLabel status="pullOpened">Open</StateLabel>
          <Hidden when={['narrow']}>
            <Text className={classes.SmallMutedText}>
              <Link href="#" muted style={{fontWeight: 'var(--base-text-weight-semibold)'}}>
                broccolinisoup
              </Link>{' '}
              wants to merge 3 commits into
              <BranchName href="#" style={{textDecoration: 'underline'}}>
                main
              </BranchName>
              from
              <BranchName href="#" style={{textDecoration: 'underline'}}>
                broccolinisoup/add-hidden-component
              </BranchName>
            </Text>
          </Hidden>
          <Hidden when={['regular', 'wide']}>
            <Text className={classes.SmallMutedText}>
              <BranchName href="#">main</BranchName>
              <ArrowRightIcon />
              <BranchName href="#">page-header-initial</BranchName>
            </Text>
          </Hidden>
        </PageHeader.Description>
      </PageHeader>
    </div>
  )
}

export const PullRequestPage = meta.story(() => <PullRequestPageExample />)

export const PullRequestPageOnNarrowViewport = meta.story({
  render: () => {
    return <PullRequestPageExample />
  },
  globals: setNarrowViewport,
})
