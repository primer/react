import preview from '../../.storybook/preview'
import {useState} from 'react'
import {CheckIcon, NumberIcon} from '@primer/octicons-react'
import FormControl from '../FormControl'
import type {TextInputWithTokensProps} from '../TextInputWithTokens'
import TextInputWithTokens from '../TextInputWithTokens'
import IssueLabelToken from '../Token/IssueLabelToken'
import type {FormControlArgs} from '../utils/story-helpers'
import {formControlArgTypes, textInputExcludedControlKeys} from '../utils/story-helpers'
import classes from './TextInputWithTokens.features.stories.module.css'

const excludedControls = ['tokens', 'onTokenRemove', 'tokenComponent', ...textInputExcludedControlKeys]

const meta = preview.meta({
  title: 'Deprecated/Components/TextInputWithTokens/Features',
})

const mockTokens = [
  {text: 'zero', id: 0},
  {text: 'one', id: 1},
  {text: 'two', id: 2},
  {text: 'three', id: 3},
  {text: 'four', id: 4},
  {text: 'five', id: 5},
  {text: 'six', id: 6},
  {text: 'seven', id: 7},
  {text: 'twenty', id: 20},
  {text: 'twentyone', id: 21},
]

export const WithLeadingVisual = meta.story(() => {
  const [tokens, setTokens] = useState([...mockTokens].slice(0, 3))
  const onTokenRemove: (tokenId: string | number) => void = tokenId => {
    setTokens(tokens.filter(token => token.id !== tokenId))
  }

  return (
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <TextInputWithTokens leadingVisual={NumberIcon} tokens={tokens} onTokenRemove={onTokenRemove} />
    </FormControl>
  )
})

export const WithTrailingVisual = meta.story(() => {
  const [tokens, setTokens] = useState([...mockTokens].slice(0, 3))
  const onTokenRemove: (tokenId: string | number) => void = tokenId => {
    setTokens(tokens.filter(token => token.id !== tokenId))
  }

  return (
    <FormControl>
      <FormControl.Label>Default label</FormControl.Label>
      <TextInputWithTokens trailingVisual={CheckIcon} tokens={tokens} onTokenRemove={onTokenRemove} />
    </FormControl>
  )
})

export const WithLoadingIndicator = meta.type<{args: FormControlArgs<TextInputWithTokensProps>}>().story({
  render: (args: FormControlArgs<TextInputWithTokensProps>) => {
    const inputArgs = {...args}
    delete inputArgs.labelChildren
    delete inputArgs.visuallyHidden
    delete inputArgs.captionChildren
    delete inputArgs.validationChildren
    delete inputArgs.variant
    const textInputArgs: Omit<
      FormControlArgs<TextInputWithTokensProps>,
      'labelChildren' | 'visuallyHidden' | 'captionChildren' | 'validationChildren' | 'variant'
    > = inputArgs
    const [tokens, setTokens] = useState([...mockTokens].slice(0, 3))
    const onTokenRemove: (tokenId: string | number) => void = tokenId => {
      setTokens(tokens.filter(token => token.id !== tokenId))
    }

    return (
      <form className={classes.Grid}>
        <FormControl>
          <FormControl.Label>No visual</FormControl.Label>
          <TextInputWithTokens {...textInputArgs} tokens={tokens} onTokenRemove={onTokenRemove} />
        </FormControl>

        <FormControl>
          <FormControl.Label>Leading visual</FormControl.Label>
          <TextInputWithTokens
            {...textInputArgs}
            tokens={tokens}
            onTokenRemove={onTokenRemove}
            leadingVisual={NumberIcon}
          />
        </FormControl>

        <FormControl>
          <FormControl.Label>Both visuals</FormControl.Label>
          <TextInputWithTokens
            {...textInputArgs}
            tokens={tokens}
            onTokenRemove={onTokenRemove}
            leadingVisual={NumberIcon}
            trailingVisual={CheckIcon}
          />
        </FormControl>
      </form>
    )
  },
  args: {
    loading: true,
    tokens: [],
    onTokenRemove: () => {},
  },
  parameters: {
    controls: {
      exclude: [...excludedControls, 'loaderPosition', ...Object.keys(formControlArgTypes), 'children'],
    },
  },
})

export const UsingIssueLabelTokens = meta.story(() => {
  const [tokens, setTokens] = useState([
    {text: 'enhancement', id: 1, fillColor: '#a2eeef'},
    {text: 'bug', id: 2, fillColor: '#d73a4a'},
    {text: 'good first issue', id: 3, fillColor: '#0cf478'},
  ])
  const onTokenRemove: (tokenId: string | number) => void = tokenId => {
    setTokens(tokens.filter(token => token.id !== tokenId))
  }

  return (
    <form>
      <FormControl>
        <FormControl.Label>Default label</FormControl.Label>
        <TextInputWithTokens tokenComponent={IssueLabelToken} tokens={tokens} onTokenRemove={onTokenRemove} />
      </FormControl>
    </form>
  )
})

export const Unstyled = meta.story(() => {
  const [tokens, setTokens] = useState([...mockTokens].slice(0, 2))
  const onTokenRemove: (tokenId: string | number) => void = tokenId => {
    setTokens(tokens.filter(token => token.id !== tokenId))
  }

  return (
    <form>
      <FormControl>
        <FormControl.Label visuallyHidden>Default label</FormControl.Label>
        <TextInputWithTokens tokens={tokens} onTokenRemove={onTokenRemove} className={classes.Unstyled} />
      </FormControl>
    </form>
  )
})

export const PreventTokensFromWrapping = meta.story(() => {
  const [tokens, setTokens] = useState([...mockTokens].slice(0, 3))
  const onTokenRemove: (tokenId: string | number) => void = tokenId => {
    setTokens(tokens.filter(token => token.id !== tokenId))
  }

  return (
    <form>
      <FormControl>
        <FormControl.Label>Default label</FormControl.Label>
        <TextInputWithTokens tokens={tokens} onTokenRemove={onTokenRemove} preventTokenWrapping />
      </FormControl>
    </form>
  )
})

export const MaxHeight = meta.story(() => {
  const [tokens, setTokens] = useState([...mockTokens].slice(0, 7))
  const onTokenRemove: (tokenId: string | number) => void = tokenId => {
    setTokens(tokens.filter(token => token.id !== tokenId))
  }

  return (
    <div className={classes.MaxWidth}>
      {/* Setting max-width to force tokens to wrap and demo `maxHeight` behavior */}
      <FormControl>
        <FormControl.Label>Default label</FormControl.Label>
        <TextInputWithTokens
          tokens={tokens}
          onTokenRemove={onTokenRemove}
          maxHeight={70}
          block // `block` only needed to fill parent width without overflowing
        />
      </FormControl>
    </div>
  )
})

export const Size = meta.story(() => {
  const [tokens, setTokens] = useState([...mockTokens].slice(0, 3))
  const onTokenRemove: (tokenId: string | number) => void = tokenId => {
    setTokens(tokens.filter(token => token.id !== tokenId))
  }

  return (
    <form>
      <FormControl>
        <FormControl.Label>Default label</FormControl.Label>
        <TextInputWithTokens tokens={tokens} onTokenRemove={onTokenRemove} size="small" />
      </FormControl>
    </form>
  )
})

export const Truncated = meta.story(() => {
  const [tokens, setTokens] = useState(mockTokens)
  const onTokenRemove: (tokenId: string | number) => void = tokenId => {
    setTokens(tokens.filter(token => token.id !== tokenId))
  }

  return (
    <form>
      <FormControl>
        <FormControl.Label>Default label</FormControl.Label>
        <TextInputWithTokens tokens={tokens} onTokenRemove={onTokenRemove} visibleTokenCount={5} />
      </FormControl>
    </form>
  )
})
