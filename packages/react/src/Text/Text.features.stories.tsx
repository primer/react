import preview from '../../.storybook/preview'
import Text from '.'
import classes from './Text.features.stories.module.css'

const meta = preview.meta({
  title: 'Components/Text/Features',
  component: Text,
})

export const Polymorphism = meta.story(() => (
  <div className={classes.PolymorphismContainer}>
    <Text as="em">Emphasized text</Text>
    <Text as="i">Italicized text</Text>
    <Text as="strong">Strong text</Text>
    <Text as="small">Small text</Text>
    <Text as="u">Text with underline</Text>
  </div>
))

export const StyledText = meta.story(() => (
  <Text as="p" className={classes.StyledText} size="small">
    Stylized text
  </Text>
))

export const SizeSmall = meta.story(() => (
  <Text as="span" size="small">
    Stylized text
  </Text>
))

export const SizeMedium = meta.story(() => (
  <Text as="span" size="medium">
    Stylized text
  </Text>
))

export const SizeLarge = meta.story(() => (
  <Text as="span" size="large">
    Stylized text
  </Text>
))

export const LightWeight = meta.story(() => (
  <Text as="span" weight="light">
    Stylized text
  </Text>
))

export const NormalWeight = meta.story(() => (
  <Text as="span" weight="normal">
    Stylized text
  </Text>
))

export const MediumWeight = meta.story(() => (
  <Text as="span" weight="medium">
    Stylized text
  </Text>
))

export const SemiboldWeight = meta.story(() => (
  <Text as="span" weight="semibold">
    Stylized text
  </Text>
))

export const PreWhiteSpace = meta.story(() => (
  <Text as="span" whiteSpace="pre">
    Stylized text
  </Text>
))

export const NormalWhiteSpace = meta.story(() => (
  <Text as="span" whiteSpace="normal">
    Stylized text
  </Text>
))

export const NowrapWhiteSpace = meta.story(() => (
  <Text as="span" whiteSpace="nowrap">
    Stylized text
  </Text>
))

export const PreWrapWhiteSpace = meta.story(() => (
  <Text as="span" whiteSpace="pre-wrap">
    Stylized text
  </Text>
))

export const PreLineWhiteSpace = meta.story(() => (
  <Text as="span" whiteSpace="pre-line">
    Stylized text
  </Text>
))
