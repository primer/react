import preview from '../../.storybook/preview'
import Truncate from './Truncate'
import Link from '../Link'
import {ArrowLeftIcon, ArrowRightIcon} from '@primer/octicons-react'

const meta = preview.meta({
  title: 'Components/Truncate/Features',
  component: Truncate,
})

export const Expandable = meta.story(() => (
  <Truncate title="Hover this example text" expandable>
    Hover this example text
  </Truncate>
))

export const Inline = meta.story(() => (
  <>
    <ArrowRightIcon />
    <Truncate title="Inline example text" inline>
      Inline example text
    </Truncate>
    <ArrowLeftIcon />
  </>
))

export const MaxWidth = meta.story(() => (
  <Truncate title="Some example text with a max width" maxWidth={200}>
    Some example text with a max width
  </Truncate>
))

export const AsLink = meta.story(() => {
  const url = 'https://github.com/primer/react/blob/main/packages/react/src/Truncate/Truncate.tsx'
  return (
    <p>
      Mirror:{' '}
      <Truncate as={Link} href={url} title={url} maxWidth={300} inline>
        {url}
      </Truncate>{' '}
      (inline link inside text)
    </p>
  )
})
