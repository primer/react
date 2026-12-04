import preview from '../../.storybook/preview'
import {EyeIcon, ChevronRightIcon, HeartIcon, DownloadIcon} from '@primer/octicons-react'
import {LinkButton} from '.'
import {ReactRouterLikeLink} from '../Pagination/mocks/ReactRouterLink'

const meta = preview.meta({
  title: 'Components/LinkButton/Features',
})

export const Primary = meta.story(() => (
  <LinkButton href="#" variant="primary">
    Primary
  </LinkButton>
))

export const Danger = meta.story(() => (
  <LinkButton href="#" variant="danger">
    Danger
  </LinkButton>
))

export const Invisible = meta.story(() => (
  <LinkButton href="#" variant="invisible">
    Invisible
  </LinkButton>
))

export const Link = meta.story(() => (
  <LinkButton href="#" variant="link">
    Button that looks like a link
  </LinkButton>
))

export const LeadingVisual = meta.story(() => (
  <LinkButton href="#" leadingVisual={HeartIcon}>
    Leading visual
  </LinkButton>
))

export const TrailingVisual = meta.story(() => (
  <LinkButton href="#" trailingVisual={EyeIcon}>
    Trailing visual
  </LinkButton>
))

export const TrailingAction = meta.story(() => (
  <LinkButton href="#" trailingAction={ChevronRightIcon}>
    Trailing action
  </LinkButton>
))

export const Block = meta.story(() => (
  <LinkButton href="#" block>
    Default
  </LinkButton>
))

export const Small = meta.story(() => (
  <LinkButton href="#" size="small">
    Default
  </LinkButton>
))

export const Medium = meta.story(() => (
  <LinkButton href="#" size="medium">
    Default
  </LinkButton>
))

export const Large = meta.story(() => (
  <LinkButton href="#" size="large">
    Default
  </LinkButton>
))

export const WithReactRouter = meta.story(() => (
  <LinkButton to="/dummy" as={ReactRouterLikeLink}>
    Default
  </LinkButton>
))

export const Loading = meta.story(() => <LinkButton loading>Default</LinkButton>)

export const LoadingCustomAnnouncement = meta.story(() => (
  <LinkButton href="#" loading loadingAnnouncement="This is a custom loading announcement">
    Default
  </LinkButton>
))

export const LoadingWithLeadingVisual = meta.story(() => (
  <LinkButton href="#" loading leadingVisual={DownloadIcon}>
    Export
  </LinkButton>
))

export const LoadingWithTrailingVisual = meta.story(() => (
  <LinkButton href="#" loading trailingVisual={DownloadIcon}>
    Export
  </LinkButton>
))
