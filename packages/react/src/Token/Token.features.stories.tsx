import preview from '../../.storybook/preview'
import {action} from 'storybook/actions'
import Token from './Token'
import {GitBranchIcon} from '@primer/octicons-react'
import IssueLabelToken from './IssueLabelToken'
import classes from './Token.features.stories.module.css'

const meta = preview.meta({
  title: 'Components/Token/Features',
  component: Token,
})

export const InteractiveToken = meta.story(() => {
  return (
    <div className={classes.TokenRow}>
      <Token as="a" href="/?path=/story/components-token-features--issue-label-token-custom-colors" text="Link" />
      <Token as="button" onClick={action('clicked')} text="Button" />
    </div>
  )
})

export const TokenWithLeadingVisual = meta.story(() => {
  return <Token text="token" leadingVisual={GitBranchIcon} />
})

export const TokenWithOnRemoveFn = meta.story({
  render: ({text, ...args}) => {
    return (
      <div className={classes.TokenRow}>
        <Token onRemove={action('remove me')} {...args} text={text} />
        <Token
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          onRemove={action('remove me')}
          {...args}
          text="Link"
        />
        <Token as="button" onClick={action('clicked')} onRemove={action('remove me')} {...args} text="Button" />
      </div>
    )
  },
  name: 'Token with onRemove fn',
  args: {
    text: 'token',
    size: 'medium',
  },
  argTypes: {
    text: {
      control: false,
    },
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large', 'xlarge'],
    },
  },
})

export const DefaultIssueLabelToken = meta.story({
  render: () => {
    return <IssueLabelToken text="good first issue" />
  },
  name: 'Default IssueLabelToken',
})

export const InteractiveIssueLabelToken = meta.story({
  render: () => {
    return (
      <div className={classes.TokenRow}>
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Link"
        />
        <IssueLabelToken as="button" onClick={action('clicked')} text="Button" />
      </div>
    )
  },
  name: 'Interactive IssueLabelToken',
})

export const IssueLabelTokenWithOnRemoveFn = meta.story({
  render: () => {
    return (
      <div className={classes.TokenRow}>
        <IssueLabelToken text="token" onRemove={action('remove me')} />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          onRemove={action('remove me')}
          text="Link"
        />
        <IssueLabelToken as="button" onClick={action('clicked')} onRemove={action('remove me')} text="Button" />
      </div>
    )
  },
  name: 'IssueLabelToken with onRemove fn',
})

export const SmallToken = meta.story(() => <Token text="token" size="small" />)
export const MediumlToken = meta.story(() => <Token text="token" size="medium" />)
export const LargeToken = meta.story(() => <Token text="token" size="xlarge" />)
export const XLargeToken = meta.story(() => <Token text="token" size="xlarge" />)

export const IssueLabelTokenCustomColors = meta.story(() => {
  return (
    <div className={classes.TokenColumn}>
      <div className={classes.TokenRow}>
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Link"
          fillColor="#0366d6"
        />
        <IssueLabelToken as="button" onClick={action('clicked')} text="Button" fillColor="lightpink" />
      </div>
      <h3>Color examples</h3>
      <div className={classes.TokenWrapRow}>
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="😀 Link"
          fillColor="#8c50c8"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Token"
          fillColor="#a9d3bc"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="🚨 Problem"
          fillColor="#98afa7"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="📥 Inbox"
          fillColor="#573807"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="deeppink"
          fillColor="#b7b41e"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="👹 Link"
          fillColor="#0f65b1"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Tiger"
          fillColor="#e7bc68"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="🐛 coral"
          fillColor="#D6F2DE"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Long label"
          fillColor="#161E37"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="✅ Done"
          fillColor="#232323"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Hello"
          fillColor="#E0E0E0"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Lorem"
          fillColor="#aed531"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Lorem"
          fillColor="#d980fc"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Lorem"
          fillColor="#e7f922"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="🚀 Lorem"
          fillColor="#ef70e9"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Lorem"
          fillColor="#72ea84"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="Lorem"
          fillColor="#87e50b"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="🤷 Lorem"
          fillColor="#fcf646"
        />
        <IssueLabelToken
          as="a"
          href="/?path=/story/components-token-features--issue-label-token-custom-colors"
          text="💡 Light"
          fillColor="#E40C74"
        />
      </div>
    </div>
  )
})
