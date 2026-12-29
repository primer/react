import preview from '../../.storybook/preview'
import {StarFillIcon} from '@primer/octicons-react'
import {Stack} from '../Stack'

const meta = preview.meta({
  title: 'Octicons/Customization',
})

export const CustomClassname = meta.story(() => {
  return <StarFillIcon className="testCustomClassnameColor" />
})

export const Fill = meta.story(() => {
  return (
    <Stack direction="horizontal">
      <StarFillIcon fill="var(--fgColor-default)" />
      <StarFillIcon fill="var(--fgColor-muted)" />
      <StarFillIcon fill="var(--fgColor-accent)" />
      <StarFillIcon fill="var(--fgColor-danger)" />
      <StarFillIcon fill="var(--fgColor-success)" />
      <StarFillIcon fill="var(--fgColor-attention)" />
      <StarFillIcon fill="var(--fgColor-done)" />
      <StarFillIcon fill="var(--fgColor-sponsors)" />
    </Stack>
  )
})

export const Size = meta.story(() => {
  return (
    <Stack direction="horizontal">
      <StarFillIcon size="small" />
      <StarFillIcon size="medium" />
      <StarFillIcon size="large" />
    </Stack>
  )
})
