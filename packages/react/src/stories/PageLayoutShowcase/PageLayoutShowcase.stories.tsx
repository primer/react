import type {Meta, StoryObj} from '@storybook/react-vite'
import {expect, fireEvent, userEvent, waitFor} from 'storybook/test'
import {PageLayoutShowcase} from './PageLayoutShowcase'
import {
  CLOSING_START_MS,
  CLOSING_TRANSITION_MS,
  CLOSING_WORD_INTERVAL_MS,
  closingWords,
  CURSOR_CLICK_MS,
  GRID_SWAPS_COMPLETE_MS,
  HERO_COMPLETE_MS,
  MIGRATION_DURATION_MS,
  TITLE_TEXT_START_MS,
  TITLE_TEXT_FADE_MS,
} from './migrationTimeline'

const meta = {
  title: 'Showcases/Page layout migrations',
  component: PageLayoutShowcase,
  args: {shuffle: false, clickTransition: false},
  argTypes: {
    shuffle: {
      control: 'boolean',
      description: 'Restore the original card rotation and arcing grid flights. Off for the straight-slide treatment.',
    },
    clickTransition: {
      control: 'boolean',
      description: 'Restore the decorative click and white wipe instead of the title-card fade.',
    },
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'This shareable animation reference uses only synthetic SVG fixtures, including the hidden logo. It contains no product screenshots. ' +
          'Five scenes share a 150 BPM clock (400ms per beat). Seven screenshots finish entering at 3.2 seconds, hold for one second, and slide into a centered deck from 4.2-5 seconds. After a half-beat pause they slide top-first into a nine-cell grid, with Milestones replacing the center message. The grid completes at 7.2 seconds; four cells swap from 8-9.6 seconds to show all 13 migrations. The hold ends at 13.2 seconds. The grid then fades to white over 400ms. "Build your own layout" fades in from 13.6-13.8 seconds, with black text and "layout" in the same Primer blue as the closing slide. The title holds for eight beats, fades out from 17-17.2 seconds, then white fades away from 17.2-17.6 seconds to reveal Pull requests at 75% of the canvas width. The spotlight holds through 21.2 seconds. The closing slide cycles through "Still accessible.", "performant.", "responsive.", "composable.", and "Primer." every two beats, with half-beat word transitions. The final frame holds from 24.6-26.2 seconds. Labels, Milestones, Branches, Deployments, Releases, and Tags remain explicit screenshot placeholders. Controls can restore the original shuffle or click/white-wipe transition; the original click/wipe timings are unchanged and the logo stays temporarily hidden. A clean take hides controls and adds a three-second countdown. Escape exits, switching tabs pauses, and reduced motion preserves every cue with instant opacity changes. This is a recording surface, not a video export or live implementation of the pictured pages.',
      },
    },
  },
  globals: {showSurroundingElements: false, colorScheme: 'light'},
} satisfies Meta<typeof PageLayoutShowcase>

export default meta
type Story = StoryObj<typeof meta>

export const Migrations: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'The original muted canvas, rounded white screenshot frames, sentence-case typography, and accent-blue closing words are retained. Grid captions use plain white text on a dark backing. Cards slide without shuffling, Milestones occupies the center cell, and the grid fades into a white "Build your own layout" title card with black text and a blue "layout" before the Pull requests spotlight. The click and white wipe are disabled by default but remain available through clickTransition in Controls. The film retains its 26.2-second duration.',
      },
    },
  },
}

export const ClickTransition: Story = {
  args: {clickTransition: true},
  play: async ({canvas}) => {
    await waitFor(() => expect(canvas.getByRole('slider')).toBeEnabled())
    fireEvent.change(canvas.getByRole('slider'), {target: {value: String(CURSOR_CLICK_MS)}})
    await expect(canvas.getByRole('group', {name: 'Migration transition: Selecting Pull requests'})).toBeVisible()
    await expect(canvas.queryByRole('heading', {name: 'Build your own layout'})).not.toBeInTheDocument()
  },
}

export const PlaybackChecks: Story = {
  tags: ['!dev'],
  args: {clickTransition: false},
  play: async ({canvas}) => {
    await waitFor(() => expect(canvas.getByRole('button', {name: 'Replay'})).toBeEnabled())
    const reset = canvas.getByRole('button', {name: 'Reset'})
    await userEvent.click(reset)
    await expect(canvas.getByRole('slider')).toHaveValue('0')
    await userEvent.click(canvas.getByRole('button', {name: 'Start clean take'}))
    await expect(canvas.getByRole('status', {name: 'Recording starts in 3'})).toBeVisible()
    await expect(reset).not.toBeVisible()
    await userEvent.keyboard('{Escape}')
    await expect(canvas.getByRole('button', {name: 'Play'})).toBeVisible()
    fireEvent.change(canvas.getByRole('slider'), {target: {value: String(GRID_SWAPS_COMPLETE_MS)}})
    await expect(canvas.getByRole('group', {name: 'Migration grid: 13 migrated surfaces'})).toBeVisible()
    await expect(canvas.getAllByRole('figure')).toHaveLength(9)
    await expect(canvas.getByRole('figure', {name: 'Milestones (screenshot placeholder)'})).toHaveTextContent(
      'Screenshot pending',
    )
    fireEvent.change(canvas.getByRole('slider'), {
      target: {value: String(TITLE_TEXT_START_MS + TITLE_TEXT_FADE_MS)},
    })
    await expect(canvas.getByRole('group', {name: 'Migration title: Build your own layout'})).toBeVisible()
    await expect(canvas.getByRole('heading', {name: 'Build your own layout'})).toBeVisible()
    await expect(canvas.queryAllByRole('figure')).toHaveLength(0)
    const logo = canvas.getByLabelText('Primer logo')
    await expect(logo).toBeInTheDocument()
    await expect(logo).not.toBeVisible()
    fireEvent.change(canvas.getByRole('slider'), {target: {value: String(HERO_COMPLETE_MS)}})
    await expect(canvas.getByRole('group', {name: 'Migration spotlight: Pull requests'})).toBeVisible()
    await expect(logo).not.toBeVisible()
    await expect(canvas.getAllByRole('figure')).toHaveLength(1)
    await expect(canvas.getByRole('figure', {name: 'Pull requests'})).toBeVisible()
    for (const [index, word] of closingWords.entries()) {
      fireEvent.change(canvas.getByRole('slider'), {
        target: {value: String(CLOSING_START_MS + index * CLOSING_WORD_INTERVAL_MS + CLOSING_TRANSITION_MS)},
      })
      await expect(canvas.getByRole('heading', {name: `Still ${word}`})).toBeVisible()
      await expect(canvas.queryAllByRole('figure')).toHaveLength(0)
    }
    fireEvent.change(canvas.getByRole('slider'), {target: {value: String(MIGRATION_DURATION_MS)}})
    await expect(canvas.getByRole('heading', {name: 'Still Primer.'})).toBeVisible()
    await expect(canvas.getByRole('slider')).toHaveValue(String(MIGRATION_DURATION_MS))
  },
}
