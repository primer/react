import preview from '../../.storybook/preview'
import React from 'react'
import {PageLayout} from '../PageLayout'
import {NavList} from './NavList'
import {
  type Icon,
  ArrowRightIcon,
  ArrowLeftIcon,
  BookIcon,
  FileDirectoryIcon,
  CodeIcon,
  RepoIcon,
  IssueOpenedIcon,
  GitPullRequestIcon,
  CommentDiscussionIcon,
  PeopleIcon,
  GitCommitIcon,
  PackageIcon,
  MilestoneIcon,
  TelescopeIcon,
} from '@primer/octicons-react'
import Octicon from '../Octicon'
import VisuallyHidden from '../_VisuallyHidden'
import {ReactRouterLikeLink} from '../Pagination/mocks/ReactRouterLink'
import {FeatureFlags} from '../FeatureFlags'

const meta = preview.meta({
  title: 'Components/NavList/Features',
  component: NavList,
  parameters: {
    layout: 'fullscreen',
  },
})

export const WithSubItems = meta.story(() => (
  <PageLayout>
    <PageLayout.Pane position="start">
      <NavList>
        <NavList.Item href="#">Item 1</NavList.Item>
        <NavList.Item>
          Item 2
          <NavList.SubNav>
            <NavList.Item href="#" aria-current="page">
              Sub item 1
            </NavList.Item>
            <NavList.Item href="#">Sub item 2</NavList.Item>
          </NavList.SubNav>
        </NavList.Item>
        <NavList.Item href="#">Item 3</NavList.Item>
      </NavList>
    </PageLayout.Pane>
    <PageLayout.Content></PageLayout.Content>
  </PageLayout>
))

export const WithSubItemsAndIcons = meta.story(() => (
  <PageLayout>
    <PageLayout.Pane position="start">
      <NavList>
        <NavList.Item defaultOpen>
          <NavList.LeadingVisual>
            <RepoIcon />
          </NavList.LeadingVisual>
          Repository
          <NavList.SubNav>
            <NavList.Item href="#" aria-current="page">
              Code
            </NavList.Item>
            <NavList.Item href="#">Issues</NavList.Item>
          </NavList.SubNav>
        </NavList.Item>
        <NavList.Item defaultOpen>
          <NavList.LeadingVisual>
            <PeopleIcon />
          </NavList.LeadingVisual>
          Community
          <NavList.SubNav>
            <NavList.Item href="#">Discussions</NavList.Item>
            <NavList.Item href="#">Contributors</NavList.Item>
          </NavList.SubNav>
        </NavList.Item>
        <NavList.Item href="#">
          <NavList.LeadingVisual>
            <PackageIcon />
          </NavList.LeadingVisual>
          Packages
        </NavList.Item>
      </NavList>
    </PageLayout.Pane>
    <PageLayout.Content></PageLayout.Content>
  </PageLayout>
))

export const WithNestedSubItems = meta.story(() => (
  <PageLayout>
    <PageLayout.Pane position="start">
      <NavList>
        <NavList.Item defaultOpen={true} href="#">
          Item 1
          <NavList.SubNav>
            <NavList.Item href="#">Sub item 1</NavList.Item>
          </NavList.SubNav>
        </NavList.Item>
        <NavList.Item href="#">
          Item 2{/* NOTE: Don't nest SubNavs. For testing purposes only */}
          <NavList.SubNav>
            <NavList.Item href="#">
              Sub item 1
              <NavList.SubNav>
                <NavList.Item href="#">
                  Sub item 1.1
                  <NavList.SubNav>
                    <NavList.Item href="#">Sub item 1.1.1</NavList.Item>
                    <NavList.Item href="#">
                      Sub item 1.1.2
                      <NavList.SubNav>
                        <NavList.Item href="#">Sub item 1.1.2.1</NavList.Item>
                        <NavList.Item href="#" aria-current="page">
                          Sub item 1.1.2.2
                        </NavList.Item>
                      </NavList.SubNav>
                    </NavList.Item>
                  </NavList.SubNav>
                </NavList.Item>
                <NavList.Item href="#">Sub item 1.2</NavList.Item>
              </NavList.SubNav>
            </NavList.Item>
            <NavList.Item href="#">Sub item 2</NavList.Item>
          </NavList.SubNav>
        </NavList.Item>
        <NavList.Item href="#">Item 3</NavList.Item>
      </NavList>
    </PageLayout.Pane>
    <PageLayout.Content></PageLayout.Content>
  </PageLayout>
))

export const WithReactRouterLink = meta.story(() => (
  <PageLayout>
    <PageLayout.Pane position="start">
      <NavList>
        <NavList.Item as={ReactRouterLikeLink} to="#" aria-current="page">
          Item 1
        </NavList.Item>
        <NavList.Item as={ReactRouterLikeLink} to="#">
          Item 2
        </NavList.Item>
        <NavList.Item as={ReactRouterLikeLink} to="#">
          Item 3
        </NavList.Item>
      </NavList>
    </PageLayout.Pane>
    <PageLayout.Content></PageLayout.Content>
  </PageLayout>
))

type NextJSLinkProps = {href: string; children: React.ReactNode}

const NextJSLikeLink = React.forwardRef<HTMLAnchorElement, NextJSLinkProps>(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ({href, children}, ref): React.ReactElement<any> => {
    const child = React.Children.only(children)
    const childProps = {
      ref,
      href,
    }
    return <>{React.isValidElement(child) ? React.cloneElement(child, childProps) : null}</>
  },
)

export const WithNextJsLink = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Pane position="start">
        <NavList>
          <NextJSLikeLink href="#">
            <NavList.Item aria-current="page">Item 1</NavList.Item>
          </NextJSLikeLink>
          <NextJSLikeLink href="#">
            <NavList.Item>Item 2</NavList.Item>
          </NextJSLikeLink>
          <NextJSLikeLink href="#">
            <NavList.Item>Item 3</NavList.Item>
          </NextJSLikeLink>
        </NavList>
      </PageLayout.Pane>
      <PageLayout.Content></PageLayout.Content>
    </PageLayout>
  ),
  name: 'With Next JS Link',
})

export const WithReloads = meta.story(() => {
  const location = window.location

  const storyId = new URLSearchParams(location.search).get('id')
  const urlBase = `${location.origin + location.pathname}?id=${storyId}`
  const itemId = new URLSearchParams(location.search).get('itemId')

  return (
    <>
      <PageLayout>
        <PageLayout.Pane position="start">
          <NavList>
            <NavList.Item href={`${urlBase}&itemId=1`} aria-current={itemId === '1' ? 'page' : 'false'}>
              Item 1
            </NavList.Item>
            <NavList.Item>
              Item 2
              <NavList.SubNav>
                <NavList.Item href={`${urlBase}&itemId=2.1`} aria-current={itemId === '2.1' ? 'page' : 'false'}>
                  Sub item 2.1
                </NavList.Item>
                <NavList.Item href={`${urlBase}&itemId=2.2`} aria-current={itemId === '2.2' ? 'page' : 'false'}>
                  Sub item 2.2
                </NavList.Item>
              </NavList.SubNav>
            </NavList.Item>
            <NavList.Item>
              Item 3
              <NavList.SubNav>
                <NavList.Item href={`${urlBase}&itemId=3.1`} aria-current={itemId === '3.1' ? 'page' : 'false'}>
                  Sub item 3.1
                </NavList.Item>
                <NavList.Item href={`${urlBase}&itemId=3.2`} aria-current={itemId === '3.2' ? 'page' : 'false'}>
                  Sub item 3.2
                </NavList.Item>
              </NavList.SubNav>
            </NavList.Item>
          </NavList>
        </PageLayout.Pane>
        <PageLayout.Content></PageLayout.Content>
      </PageLayout>
    </>
  )
})

export const WithInactiveItems = meta.story(() => (
  <PageLayout>
    <PageLayout.Pane position="start">
      <NavList>
        <NavList.Item href="#" inactiveText="Unavailable due to an outage">
          Item 1
        </NavList.Item>
        <NavList.Item>
          Item 2
          <NavList.SubNav>
            <NavList.Item href="#" aria-current="page">
              Sub item 1
            </NavList.Item>
            <NavList.Item href="#" inactiveText="Unavailable due to an outage">
              Sub item 2
            </NavList.Item>
          </NavList.SubNav>
        </NavList.Item>
        <NavList.Item href="#">Item 3</NavList.Item>
      </NavList>
    </PageLayout.Pane>
    <PageLayout.Content></PageLayout.Content>
  </PageLayout>
))

export const WithGroup = meta.story(() => (
  <PageLayout>
    <PageLayout.Pane position="start">
      <NavList>
        <NavList.Group title="Group 1">
          <NavList.Item aria-current="true" href="#">
            Item 1A
          </NavList.Item>
          <NavList.Item href="#">Item 1B</NavList.Item>
          <NavList.Item href="#">Item 1C</NavList.Item>
        </NavList.Group>
        <NavList.Group title="Group 2">
          <NavList.Item href="#">Item 2A</NavList.Item>
          <NavList.Item href="#">Item 2B</NavList.Item>
          <NavList.Item href="#">Item 2C</NavList.Item>
        </NavList.Group>
      </NavList>
    </PageLayout.Pane>
    <PageLayout.Content></PageLayout.Content>
  </PageLayout>
))

export const WithGroupHeadingLinks = meta.story(() => (
  <PageLayout>
    <PageLayout.Pane position="start">
      <NavList>
        <NavList.Group>
          <NavList.GroupHeading>
            <a href="#group-1">Group 1</a>
          </NavList.GroupHeading>
          <NavList.Item aria-current="true" href="#">
            Item 1A
          </NavList.Item>
          <NavList.Item href="#">Item 1B</NavList.Item>
          <NavList.Item href="#">Item 1C</NavList.Item>
        </NavList.Group>
        <NavList.Group>
          <NavList.GroupHeading>
            <a href="#group-2">Group 2</a>
          </NavList.GroupHeading>
          <NavList.Item href="#">Item 2A</NavList.Item>
          <NavList.Item href="#">Item 2B</NavList.Item>
          <NavList.Item href="#">Item 2C</NavList.Item>
        </NavList.Group>
      </NavList>
    </PageLayout.Pane>
    <PageLayout.Content></PageLayout.Content>
  </PageLayout>
))

export const WithTrailingAction = meta.story(() => {
  return (
    <PageLayout>
      <PageLayout.Pane position="start">
        <NavList>
          <NavList.Item>
            <NavList.LeadingVisual>
              <FileDirectoryIcon />
            </NavList.LeadingVisual>
            Item 1
            <NavList.TrailingAction label="Expand sidebar" icon={ArrowLeftIcon} />
          </NavList.Item>
          <NavList.Item>
            Item 2
            <NavList.TrailingAction as="a" href="#" label="Some action" icon={ArrowRightIcon} />
          </NavList.Item>
        </NavList>
      </PageLayout.Pane>
    </PageLayout>
  )
})

export const WithTrailingActionInSubItem = meta.story(() => {
  return (
    <PageLayout>
      <PageLayout.Pane position="start">
        <NavList>
          <NavList.Item>
            <NavList.LeadingVisual>
              <FileDirectoryIcon />
            </NavList.LeadingVisual>
            Item 1
            <NavList.TrailingAction label="Expand sidebar" icon={ArrowLeftIcon} />
          </NavList.Item>
          <NavList.Item>
            Item 2
            <NavList.TrailingAction as="a" href="#" label="Some action" icon={ArrowRightIcon} />
          </NavList.Item>
          <NavList.Item>
            Item 3
            <NavList.SubNav>
              <NavList.Item href="#">
                Sub item 1
                <NavList.TrailingAction label="Another action" icon={BookIcon} />
              </NavList.Item>
            </NavList.SubNav>
          </NavList.Item>
        </NavList>
      </PageLayout.Pane>
    </PageLayout>
  )
})

export const WithExpand = meta.story(() => {
  const items = [
    {href: '#', text: 'Item 4'},
    {href: '#', text: 'Item 5'},
    {href: '#', text: 'Item 6'},
    {href: '#', text: 'Item 7'},
    {href: '#', text: 'Item 8'},
    {href: '#', text: 'Item 9'},
  ]

  return (
    <PageLayout>
      <PageLayout.Pane position="start">
        <NavList>
          <NavList.Item href="#" aria-current="page">
            Item 1
          </NavList.Item>
          <NavList.Item href="#">Item 2</NavList.Item>
          <NavList.Item href="#">Item 3</NavList.Item>
          <NavList.GroupExpand label="Show more" items={items} />
        </NavList>
      </PageLayout.Pane>
      <PageLayout.Content></PageLayout.Content>
    </PageLayout>
  )
})

export const WithExpandAndIcons = meta.story(() => {
  const items = [
    {href: '#', text: 'Item 4', leadingVisual: CommentDiscussionIcon},
    {href: '#', text: 'Item 5', leadingVisual: PeopleIcon},
    {href: '#', text: 'Item 6', leadingVisual: GitCommitIcon},
    {href: '#', text: 'Item 7', leadingVisual: PackageIcon},
    {href: '#', text: 'Item 8', leadingVisual: BookIcon},
    {href: '#', text: 'Item 9', leadingVisual: MilestoneIcon},
  ]

  return (
    <PageLayout>
      <PageLayout.Pane position="start">
        <NavList>
          <NavList.Item href="#" aria-current="page">
            <NavList.LeadingVisual>
              <CodeIcon />
            </NavList.LeadingVisual>
            Item 1
          </NavList.Item>
          <NavList.Item href="#">
            <NavList.LeadingVisual>
              <IssueOpenedIcon />
            </NavList.LeadingVisual>
            Item 2
          </NavList.Item>
          <NavList.Item href="#">
            <NavList.LeadingVisual>
              <GitPullRequestIcon />
            </NavList.LeadingVisual>
            Item 3
          </NavList.Item>
          <NavList.GroupExpand label="Show more" items={items} />
        </NavList>
      </PageLayout.Pane>
      <PageLayout.Content></PageLayout.Content>
    </PageLayout>
  )
})

type CustomItemProps = {
  text: string
  leadingVisual?: Icon
  trailingVisual?: Icon | string
}

export const ExpandWithCustomItems = meta.story(() => {
  const items: {href: string; text: string; 'aria-current'?: 'page'}[] = [
    {href: '#', text: 'Item 4', 'aria-current': 'page'},
    {href: '#', text: 'Item 5'},
    {href: '#', text: 'Item 6'},
    {href: '#', text: 'Item 7'},
    {href: '#', text: 'Item 8'},
    {href: '#', text: 'Item 9'},
  ]

  const Item = ({leadingVisual, text, trailingVisual, ...rest}: CustomItemProps) => {
    return (
      <NavList.Item key={text} onClick={() => {}} href="#" {...rest}>
        {leadingVisual ? (
          <NavList.LeadingVisual>
            <Octicon icon={leadingVisual} />
          </NavList.LeadingVisual>
        ) : null}
        {text}

        {trailingVisual ? (
          <NavList.TrailingVisual>
            {typeof trailingVisual === 'string' ? (
              trailingVisual
            ) : (
              <Octicon icon={trailingVisual as React.ElementType} />
            )}
            <VisuallyHidden>results</VisuallyHidden>
          </NavList.TrailingVisual>
        ) : null}
      </NavList.Item>
    )
  }

  return (
    <PageLayout>
      <PageLayout.Pane position="start">
        <NavList>
          <NavList.Item href="#">Item 1</NavList.Item>
          <NavList.Item href="#">Item 2</NavList.Item>
          <NavList.Item href="#">Item 3</NavList.Item>
          <NavList.GroupExpand label="Show more" items={items} renderItem={Item} />
        </NavList>
      </PageLayout.Pane>
      <PageLayout.Content></PageLayout.Content>
    </PageLayout>
  )
})

export const ExpandWithPages = meta.story(() => {
  const items = [
    {href: '#', text: 'Item 4'},
    {href: '#', text: 'Item 5'},
    {href: '#', text: 'Item 6'},
    {href: '#', text: 'Item 7'},
    {href: '#', text: 'Item 8'},
    {href: '#', text: 'Item 9'},
  ]

  return (
    <PageLayout>
      <PageLayout.Pane position="start">
        <NavList>
          <NavList.Item href="#" aria-current="page">
            Item 1
          </NavList.Item>
          <NavList.Item href="#">Item 2</NavList.Item>
          <NavList.Item href="#">Item 3</NavList.Item>
          <NavList.GroupExpand pages={2} label="Show more" items={items} />
        </NavList>
      </PageLayout.Pane>
      <PageLayout.Content></PageLayout.Content>
    </PageLayout>
  )
})

export const WithGroupExpand = meta.story(() => {
  const items1 = [
    {href: '#', text: 'Item 1D'},
    {href: '#', text: 'Item 1E', trailingAction: {label: 'Some action', icon: ArrowRightIcon}},
  ]

  const items2 = [
    {href: '#', text: 'Item 2D', trailingVisual: BookIcon},
    {href: '#', text: 'Item 2E', trailingVisual: FileDirectoryIcon},
  ]

  return (
    <PageLayout>
      <PageLayout.Pane position="start">
        <NavList>
          <NavList.Group title="Group 1">
            <NavList.Item aria-current="true" href="#">
              Item 1A
            </NavList.Item>
            <NavList.Item href="#">Item 1B</NavList.Item>
            <NavList.Item href="#">Item 1C</NavList.Item>
            <NavList.GroupExpand label="More" items={items1} />
          </NavList.Group>
          <NavList.Group title="Group 2">
            <NavList.Item href="#">Item 2A</NavList.Item>
            <NavList.Item href="#">Item 2B</NavList.Item>
            <NavList.Item href="#">Item 2C</NavList.Item>
            <NavList.GroupExpand label="Show" items={items2} />
          </NavList.Group>
        </NavList>
      </PageLayout.Pane>
      <PageLayout.Content></PageLayout.Content>
    </PageLayout>
  )
})

export const GroupWithExpandAndCustomItems = meta.story(() => {
  const Item = ({leadingVisual: LeadingVisual, text, trailingVisual: TrailingVisual, ...rest}: CustomItemProps) => {
    return (
      <NavList.Item onClick={() => {}} href="#" {...rest} key={text}>
        {LeadingVisual ? (
          <NavList.LeadingVisual>
            <LeadingVisual />
          </NavList.LeadingVisual>
        ) : null}
        {text}

        {TrailingVisual ? (
          <NavList.TrailingVisual>
            {typeof TrailingVisual === 'string' ? TrailingVisual : <TrailingVisual />}
            <VisuallyHidden>results</VisuallyHidden>
          </NavList.TrailingVisual>
        ) : null}
      </NavList.Item>
    )
  }

  const items = [
    {href: '#', text: 'Commits', leadingVisual: GitCommitIcon, trailingVisual: '32k'},
    {href: '#', text: 'Packages', leadingVisual: PackageIcon, trailingVisual: '1k'},
    {href: '#', text: 'Wikis', leadingVisual: BookIcon, trailingVisual: '121'},
    {href: '#', text: 'Topics', leadingVisual: MilestoneIcon, trailingVisual: '12k'},
    {href: '#', text: 'Marketplace', leadingVisual: TelescopeIcon, trailingVisual: ArrowRightIcon},
  ]

  return (
    <NavList>
      <NavList.Group>
        <NavList.Item aria-current="page">
          <NavList.LeadingVisual>
            <CodeIcon />
          </NavList.LeadingVisual>
          Code
          <NavList.TrailingVisual>3k</NavList.TrailingVisual>
        </NavList.Item>
        <NavList.Item>
          <NavList.LeadingVisual>
            <RepoIcon />
          </NavList.LeadingVisual>
          Repositories
          <NavList.TrailingVisual>713</NavList.TrailingVisual>
        </NavList.Item>
        <NavList.Item>
          <NavList.LeadingVisual>
            <IssueOpenedIcon />
          </NavList.LeadingVisual>
          Issues
          <NavList.TrailingVisual>6k</NavList.TrailingVisual>
        </NavList.Item>
        <NavList.Item>
          <NavList.LeadingVisual>
            <GitPullRequestIcon />
          </NavList.LeadingVisual>
          Pull requests
          <NavList.TrailingVisual>4k</NavList.TrailingVisual>
        </NavList.Item>
        <NavList.Item>
          <NavList.LeadingVisual>
            <CommentDiscussionIcon />
          </NavList.LeadingVisual>
          Discussions
          <NavList.TrailingVisual>236</NavList.TrailingVisual>
        </NavList.Item>
        <NavList.Item>
          <NavList.LeadingVisual>
            <PeopleIcon />
          </NavList.LeadingVisual>
          Users
          <NavList.TrailingVisual>10k</NavList.TrailingVisual>
        </NavList.Item>
        <NavList.GroupExpand items={items} renderItem={Item} />
      </NavList.Group>
    </NavList>
  )
})

export const WithDescription = meta.story(() => (
  <NavList>
    <NavList.Item href="#" aria-current="page">
      <NavList.LeadingVisual>
        <RepoIcon />
      </NavList.LeadingVisual>
      Main Repository
      <NavList.Description>Primary project repository</NavList.Description>
    </NavList.Item>
    <NavList.Item href="#">
      <NavList.LeadingVisual>
        <BookIcon />
      </NavList.LeadingVisual>
      Documentation
      <NavList.Description>User guides and API documentation</NavList.Description>
    </NavList.Item>
    <NavList.Item href="#">
      <NavList.LeadingVisual>
        <IssueOpenedIcon />
      </NavList.LeadingVisual>
      Bug Reports
      <NavList.Description variant="block">
        Submit and track bug reports for the project. Include detailed steps to reproduce, expected behavior, and system
        information.
      </NavList.Description>
    </NavList.Item>
    <NavList.Item href="#">
      <NavList.LeadingVisual>
        <PeopleIcon />
      </NavList.LeadingVisual>
      Community
      <NavList.Description variant="block">
        Connect with other developers, share ideas, and collaborate on features and improvements.
      </NavList.Description>
    </NavList.Item>
    <NavList.Item href="#">
      <NavList.LeadingVisual>
        <GitCommitIcon />
      </NavList.LeadingVisual>
      Recent Changes
      <NavList.Description>Latest commits and releases</NavList.Description>
    </NavList.Item>
  </NavList>
))

export const WithItemGap = meta.story({
  render: () => (
    <FeatureFlags flags={{primer_react_action_list_item_gap: true}}>
      <PageLayout>
        <PageLayout.Pane position="start">
          <NavList>
            <NavList.Item href="#" aria-current="page">
              Home
            </NavList.Item>
            <NavList.Item defaultOpen href="#">
              About
              <NavList.SubNav>
                <NavList.Item href="#">Team</NavList.Item>
                <NavList.Item href="#">History</NavList.Item>
              </NavList.SubNav>
            </NavList.Item>
            <NavList.Item href="#">Contact</NavList.Item>
          </NavList>
        </PageLayout.Pane>
      </PageLayout>
    </FeatureFlags>
  ),
  name: 'With gap between items (behind feature flag)',
})

export const WithoutItemGap = meta.story({
  render: () => (
    <FeatureFlags flags={{primer_react_action_list_item_gap: true}}>
      <PageLayout>
        <PageLayout.Pane position="start">
          <NavList disableItemGap>
            <NavList.Item href="#" aria-current="page">
              Home
            </NavList.Item>
            <NavList.Item defaultOpen href="#">
              About
              <NavList.SubNav>
                <NavList.Item href="#">Team</NavList.Item>
                <NavList.Item href="#">History</NavList.Item>
              </NavList.SubNav>
            </NavList.Item>
            <NavList.Item href="#">Contact</NavList.Item>
          </NavList>
        </PageLayout.Pane>
      </PageLayout>
    </FeatureFlags>
  ),
  name: 'Without gap between items (opt out)',
})

export const WithoutDivider = meta.story(() => (
  <PageLayout>
    <PageLayout.Pane position="start">
      <NavList>
        <NavList.Item href="#" aria-current="page">
          Home
        </NavList.Item>
        <NavList.Group hideDivider={true}>
          <NavList.Item defaultOpen href="#">
            About
            <NavList.SubNav>
              <NavList.Item href="#">Team</NavList.Item>
              <NavList.Item href="#">History</NavList.Item>
            </NavList.SubNav>
          </NavList.Item>
          <NavList.Item href="#">Settings</NavList.Item>
        </NavList.Group>
        <NavList.Group>
          <NavList.Item href="#">Contact</NavList.Item>
        </NavList.Group>
      </NavList>
    </PageLayout.Pane>
  </PageLayout>
))

export const WithHeading = meta.story(() => (
  <PageLayout>
    <PageLayout.Pane position="start">
      <NavList>
        <NavList.Heading>Settings</NavList.Heading>
        <NavList.Group title="Account">
          <NavList.Item href="#" aria-current="page">
            Profile
          </NavList.Item>
          <NavList.Item href="#">Appearance</NavList.Item>
        </NavList.Group>
        <NavList.Group title="Security">
          <NavList.Item href="#">Password and authentication</NavList.Item>
          <NavList.Item href="#">Sessions</NavList.Item>
        </NavList.Group>
      </NavList>
    </PageLayout.Pane>
    <PageLayout.Content></PageLayout.Content>
  </PageLayout>
))

export const WithVisuallyHiddenHeading = meta.story({
  render: () => (
    <PageLayout>
      <PageLayout.Pane position="start">
        <NavList>
          <NavList.Heading visuallyHidden>Settings</NavList.Heading>
          <NavList.Group title="Account">
            <NavList.Item href="#" aria-current="page">
              Profile
            </NavList.Item>
            <NavList.Item href="#">Appearance</NavList.Item>
          </NavList.Group>
          <NavList.Group title="Security">
            <NavList.Item href="#">Password and authentication</NavList.Item>
            <NavList.Item href="#">Sessions</NavList.Item>
          </NavList.Group>
        </NavList>
      </PageLayout.Pane>
      <PageLayout.Content></PageLayout.Content>
    </PageLayout>
  ),
  name: 'With Heading (hidden)',
})
