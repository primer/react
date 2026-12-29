import preview from '../../.storybook/preview'
import {ProgressBar} from '.'

const meta = preview.meta({
  title: 'Components/ProgressBar/Features',
  component: ProgressBar,
})

export const ProgressZero = meta.story(() => <ProgressBar progress="0" aria-label="Upload test.png" />)
export const ProgressHalf = meta.story(() => <ProgressBar progress="50" aria-label="Upload test.png" />)
export const ProgressDone = meta.story(() => <ProgressBar progress="100" aria-label="Upload test.png" />)

export const SizeSmall = meta.story(() => <ProgressBar progress="66" barSize="small" aria-label="Upload test.png" />)
export const SizeLarge = meta.story(() => <ProgressBar progress="66" barSize="large" aria-label="Upload test.png" />)

export const Inline = meta.story(() => (
  <ProgressBar inline progress="66" style={{width: '100px'}} aria-label="Upload test.png" />
))

export const AllColors = meta.story(() => (
  <ProgressBar aria-label="Upload test.png">
    <ProgressBar.Item progress={20} aria-label="Photo Usage" bg="accent.emphasis" />
    <ProgressBar.Item progress={15} aria-label="Application Usage" bg="danger.emphasis" />
    <ProgressBar.Item progress={12} aria-label="Music Usage" bg="severe.emphasis" />
    <ProgressBar.Item progress={11} aria-label="Music Usage" bg="done.emphasis" />
    <ProgressBar.Item progress={8} aria-label="Music Usage" bg="sponsors.emphasis" />
    <ProgressBar.Item progress={7} aria-label="Music Usage" bg="neutral.emphasis" />
    <ProgressBar.Item progress={7} aria-label="Music Usage" bg="attention.emphasis" />
  </ProgressBar>
))

export const MultipleItems = meta.story(() => (
  <ProgressBar>
    <ProgressBar.Item progress={33} aria-label="Photo Usage" bg="accent.emphasis" />
    <ProgressBar.Item progress={23} aria-label="Application Usage" bg={'danger.emphasis'} />
    <ProgressBar.Item progress={14} aria-label="Music Usage" bg={'severe.emphasis'} />
  </ProgressBar>
))

export const Animated = meta.story(() => <ProgressBar progress="50" aria-label="Upload test.png" animated />)
