import preview from '../../.storybook/preview'
import {ThemeProvider} from '../next/ThemeProvider'
import Avatar from './Avatar'
import {CSSSizeOverrideRegression} from './Avatar.dev.stories'
import {TransparentCopilot} from './Avatar.examples.stories'
import {Size, SizeResponsive, Square} from './Avatar.features.stories'
import {Default} from './Avatar.stories'

const meta = preview.meta({title: 'Components/Avatar/Gallery', component: Avatar})
const examples = [
  {title: 'Default', description: 'The default avatar is round and 20 px wide.', Example: Default.input.render},
  {title: 'Square', description: 'The square prop changes the shape, not the size.', Example: Square.input.render},
  {
    title: 'Transparent Copilot',
    description: 'The transparent avatar shows the background behind the icon.',
    Example: TransparentCopilot.input.render,
  },
  {title: 'Size', description: 'Compare fixed sizes from 4 to 64 px.', Example: Size.input.render},
  {
    title: 'Size Responsive',
    description: 'Resize the window to change the avatar sizes.',
    Example: SizeResponsive.input.render,
  },
  {
    title: 'CSS Size Override Regression',
    description: 'The inline width and height keep the avatar at 16 px.',
    Example: CSSSizeOverrideRegression,
  },
]

export const Appearance = meta.story(() => (
  <div id="avatar-gallery" style={{maxWidth: 920, padding: 24, background: 'var(--bgColor-default)'}}>
    {examples.map(({title, description, Example}) => (
      <section key={title}>
        <h2 style={{margin: 0, fontSize: 18}}>{title}</h2>
        <p style={{margin: '4px 0 12px'}}>{description}</p>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 20}}>
          {(['legacy', 'modern'] as const).map(appearance => (
            <div
              key={appearance}
              style={{
                flex: '1 1 360px',
                minWidth: 0,
                padding: 12,
                border: '1px solid var(--borderColor-default)',
                borderRadius: 8,
              }}
            >
              <strong>{`appearance="${appearance}"`}</strong>
              <ThemeProvider appearance={appearance}>
                <div style={{marginTop: 12}}>
                  <Example />
                </div>
              </ThemeProvider>
            </div>
          ))}
        </div>
      </section>
    ))}
  </div>
))
