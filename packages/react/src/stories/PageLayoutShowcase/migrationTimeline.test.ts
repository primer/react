import {describe, expect, it} from 'vitest'
import {
  BEAT_MS,
  BEATS_PER_MINUTE,
  CLOSING_COMPLETE_MS,
  CLOSING_START_MS,
  CLOSING_TRANSITION_MS,
  CLOSING_WORD_INTERVAL_MS,
  closingWords,
  CURSOR_ARRIVAL_MS,
  CURSOR_CLICK_DURATION_MS,
  CURSOR_CLICK_MS,
  CURSOR_MOVE_DURATION_MS,
  CURSOR_START_MS,
  ENTRANCE_DURATION_MS,
  ENTRANCE_INTERVAL_MS,
  FINAL_HOLD_MS,
  FIRST_ENTRANCE_MS,
  getClosingFrame,
  getGridExitFrame,
  getLayoutTitleFrame,
  getLogoFrame,
  getMigrationFrame,
  GRID_COMPLETE_MS,
  GRID_DEAL_INTERVAL_MS,
  GRID_HOLD_MS,
  GRID_CENTER_START_MS,
  GRID_START_MS,
  GRID_SWAP_DURATION_MS,
  GRID_SWAP_START_MS,
  GRID_SWAPS_COMPLETE_MS,
  GRID_TRANSITION_MS,
  GRID_WIDTH_PERCENT,
  gridSurfaces,
  HERO_COMPLETE_MS,
  HERO_HEIGHT_PERCENT,
  HERO_HOLD_MS,
  HERO_REVEAL_DURATION_MS,
  HERO_START_MS,
  HERO_SURFACE_NAME,
  HERO_WIDTH_PERCENT,
  LOGO_COMPLETE_MS,
  LOGO_START_MS,
  LOGO_TRAVEL_MS,
  LOGO_TURN_MS,
  MIGRATION_DURATION_MS,
  migrationSurfaces,
  primerLogoSrc,
  SCREENSHOT_HEIGHT_PERCENT,
  SCREENSHOT_WIDTH_PERCENT,
  screenshotSurfaces,
  SHUFFLE_COMPLETE_MS,
  SHUFFLE_DURATION_MS,
  SHUFFLE_START_MS,
  STACK_COMPLETE_MS,
  TITLE_START_MS,
  TITLE_FADE_MS,
  TITLE_TEXT_START_MS,
  TITLE_TEXT_FADE_MS,
  TITLE_TEXT_OUT_MS,
  TITLE_COMPLETE_MS,
  WIPE_COMPLETE_MS,
  WIPE_DURATION_MS,
  WIPE_START_MS,
} from './migrationTimeline'

describe('layout title transition', () => {
  it('fits a readable title hold between the grid and the unchanged spotlight cue', () => {
    expect(TITLE_START_MS).toBe(GRID_SWAPS_COMPLETE_MS + GRID_HOLD_MS)
    expect(TITLE_FADE_MS).toBe(400)
    expect(TITLE_TEXT_START_MS).toBe(13_600)
    expect(TITLE_TEXT_FADE_MS).toBe(200)
    expect(TITLE_TEXT_OUT_MS - TITLE_TEXT_START_MS - TITLE_TEXT_FADE_MS).toBe(8 * BEAT_MS)
    expect(TITLE_TEXT_OUT_MS + TITLE_TEXT_FADE_MS).toBe(HERO_START_MS)
    expect(TITLE_COMPLETE_MS).toBe(17_600)
    expect(HERO_COMPLETE_MS).toBe(18_000)
    expect(MIGRATION_DURATION_MS).toBe(26_200)
  })

  it('fades to white before introducing text, then clears text before fading to the spotlight', () => {
    for (const time of [TITLE_START_MS - 1, TITLE_START_MS]) {
      expect(getLayoutTitleFrame(time)).toMatchObject({backgroundOpacity: 0, textVisible: false, covered: false})
    }
    expect(getLayoutTitleFrame(TITLE_START_MS + TITLE_FADE_MS / 2)).toMatchObject({
      backgroundOpacity: 0.5,
      textOpacity: 0,
      covered: false,
    })
    expect(getLayoutTitleFrame(TITLE_TEXT_START_MS)).toMatchObject({
      backgroundOpacity: 1,
      textOpacity: 0,
      textVisible: false,
      covered: true,
    })
    expect(getLayoutTitleFrame(TITLE_TEXT_START_MS + TITLE_TEXT_FADE_MS / 2).textOpacity).toBe(0.5)
    for (const time of [TITLE_TEXT_START_MS + TITLE_TEXT_FADE_MS, TITLE_TEXT_OUT_MS]) {
      expect(getLayoutTitleFrame(time)).toMatchObject({textOpacity: 1, textVisible: true, covered: true})
    }
    expect(getLayoutTitleFrame(TITLE_TEXT_OUT_MS + TITLE_TEXT_FADE_MS / 2).textOpacity).toBe(0.5)
    expect(getLayoutTitleFrame(HERO_START_MS)).toMatchObject({
      backgroundOpacity: 1,
      textVisible: false,
      covered: true,
    })
    expect(getLayoutTitleFrame(HERO_START_MS + TITLE_FADE_MS / 2)).toMatchObject({
      backgroundOpacity: 0.5,
      textVisible: false,
      covered: false,
    })
    expect(getLayoutTitleFrame(TITLE_COMPLETE_MS - 1).backgroundOpacity).toBeGreaterThan(0)
    for (const time of [TITLE_COMPLETE_MS, HERO_COMPLETE_MS, CLOSING_START_MS, MIGRATION_DURATION_MS]) {
      expect(getLayoutTitleFrame(time)).toMatchObject({
        visible: false,
        backgroundOpacity: 0,
        textOpacity: 0,
        textVisible: false,
        covered: false,
      })
    }
  })

  it.each([TITLE_START_MS, TITLE_TEXT_START_MS, TITLE_TEXT_OUT_MS, HERO_START_MS, TITLE_COMPLETE_MS])(
    'seeks deterministically around cue %i and snaps opacity for reduced motion',
    cue => {
      for (const time of [cue - 1, cue, cue + 1]) {
        const frame = getLayoutTitleFrame(time)
        getLayoutTitleFrame(MIGRATION_DURATION_MS)
        getLayoutTitleFrame(0)
        expect(getLayoutTitleFrame(time)).toEqual(frame)
        const reduced = getLayoutTitleFrame(time, true)
        expect([0, 1]).toContain(reduced.backgroundOpacity)
        expect([0, 1]).toContain(reduced.textOpacity)
        expect(reduced.covered).toBe(time >= TITLE_START_MS && time < HERO_START_MS)
        expect(reduced.textVisible).toBe(time >= TITLE_TEXT_START_MS && time < TITLE_TEXT_OUT_MS)
      }
    },
  )

  it.each([-1, NaN, Infinity, MIGRATION_DURATION_MS + 1])('rejects invalid time %s', time => {
    expect(() => getLayoutTitleFrame(time)).toThrow(RangeError)
  })
})

describe('migration montage', () => {
  it('uses only the synthetic fixtures in the shareable showcase', () => {
    for (const surface of screenshotSurfaces) {
      expect(surface.src).toBe(new URL('./assets/layout-placeholder.svg', import.meta.url).href)
    }
    expect(primerLogoSrc).toBe(new URL('./assets/logo-placeholder.svg', import.meta.url).href)
  })

  it('lands the first screenshot sharply without changing its entrance cue or final position', () => {
    const midpoint = getMigrationFrame(FIRST_ENTRANCE_MS + ENTRANCE_DURATION_MS / 2)[0]
    const settled = getMigrationFrame(FIRST_ENTRANCE_MS + ENTRANCE_DURATION_MS)[0]
    expect(midpoint.x - settled.x).toBeCloseTo(3.125)
    expect(midpoint.y).toBe(settled.y)
  })
  it('uses the seven supplied surfaces in order', () => {
    expect(migrationSurfaces.map(surface => surface.name)).toEqual([
      'Actions',
      'Projects',
      'Agents',
      'Discussions',
      'Issues',
      'Pull requests',
      'Insights',
    ])
  })

  it('derives every scene cue and hold from one 150 BPM clock', () => {
    expect(BEATS_PER_MINUTE).toBe(150)
    expect(BEAT_MS).toBe(400)
    expect(FIRST_ENTRANCE_MS).toBe(BEAT_MS)
    expect(ENTRANCE_DURATION_MS).toBe(BEAT_MS)
    expect(ENTRANCE_INTERVAL_MS).toBe(BEAT_MS)
    expect(STACK_COMPLETE_MS).toBe(3_200)
    expect(SHUFFLE_START_MS - STACK_COMPLETE_MS).toBe(1_000)
    expect(SHUFFLE_START_MS).toBe(4_200)
    expect(SHUFFLE_DURATION_MS).toBe(800)
    expect(SHUFFLE_COMPLETE_MS).toBe(5_000)
    expect(GRID_START_MS).toBe(5_200)
    expect(GRID_DEAL_INTERVAL_MS).toBe(200)
    expect(GRID_TRANSITION_MS).toBe(400)
    expect(GRID_CENTER_START_MS).toBe(6_800)
    expect(GRID_COMPLETE_MS).toBe(7_200)
    expect(GRID_SWAP_START_MS).toBe(8_000)
    expect(GRID_SWAP_DURATION_MS).toBe(BEAT_MS)
    expect(GRID_SWAPS_COMPLETE_MS).toBe(10_000)
    expect(GRID_HOLD_MS).toBe(3_200)
    expect(CURSOR_START_MS).toBe(13_200)
    expect(CURSOR_MOVE_DURATION_MS).toBe(800)
    expect(CURSOR_ARRIVAL_MS).toBe(14_000)
    expect(CURSOR_CLICK_MS).toBe(14_200)
    expect(CURSOR_CLICK_DURATION_MS).toBe(200)
    expect(WIPE_START_MS).toBe(14_400)
    expect(WIPE_DURATION_MS).toBe(800)
    expect(WIPE_COMPLETE_MS).toBe(15_200)
    expect(LOGO_START_MS).toBe(15_600)
    expect(LOGO_TRAVEL_MS).toBe(1_600)
    expect(LOGO_TURN_MS).toBe(800)
    expect(LOGO_COMPLETE_MS).toBe(17_200)
    expect(HERO_START_MS).toBe(LOGO_COMPLETE_MS)
    expect(HERO_REVEAL_DURATION_MS).toBe(800)
    expect(HERO_COMPLETE_MS).toBe(18_000)
    expect(HERO_HOLD_MS).toBe(3_200)
    expect(CLOSING_START_MS).toBe(21_200)
    expect(CLOSING_WORD_INTERVAL_MS).toBe(800)
    expect(CLOSING_TRANSITION_MS).toBe(200)
    expect(CLOSING_COMPLETE_MS).toBe(24_600)
    expect(FINAL_HOLD_MS).toBe(1_600)
    expect(MIGRATION_DURATION_MS).toBe(26_200)
    expect(MIGRATION_DURATION_MS + 3_000).toBeLessThan(30_000)
    for (const time of [
      STACK_COMPLETE_MS,
      SHUFFLE_START_MS,
      SHUFFLE_COMPLETE_MS,
      GRID_START_MS,
      GRID_DEAL_INTERVAL_MS,
      GRID_CENTER_START_MS,
      GRID_TRANSITION_MS,
      GRID_COMPLETE_MS,
      GRID_SWAP_START_MS,
      GRID_SWAPS_COMPLETE_MS,
      GRID_HOLD_MS,
      CURSOR_START_MS,
      CURSOR_MOVE_DURATION_MS,
      CURSOR_ARRIVAL_MS,
      CURSOR_CLICK_MS,
      CURSOR_CLICK_DURATION_MS,
      WIPE_START_MS,
      WIPE_DURATION_MS,
      WIPE_COMPLETE_MS,
      LOGO_START_MS,
      LOGO_TRAVEL_MS,
      LOGO_TURN_MS,
      LOGO_COMPLETE_MS,
      HERO_START_MS,
      HERO_REVEAL_DURATION_MS,
      HERO_COMPLETE_MS,
      HERO_HOLD_MS,
      CLOSING_START_MS,
      CLOSING_WORD_INTERVAL_MS,
      CLOSING_TRANSITION_MS,
      CLOSING_COMPLETE_MS,
      FINAL_HOLD_MS,
    ]) {
      expect(time % (BEAT_MS / 2)).toBe(0)
    }
  })

  it.each(migrationSurfaces.map((surface, index) => ({...surface, index})))(
    'slides $name in at its cue and keeps all previous images visible',
    ({index}) => {
      const start = FIRST_ENTRANCE_MS + index * ENTRANCE_INTERVAL_MS
      for (const time of [start - 1, start]) {
        expect(getMigrationFrame(time)[index].visible).toBe(false)
      }
      const entering = getMigrationFrame(start + 1)
      expect(entering.filter(surface => surface.visible)).toHaveLength(index + 1)
      expect(entering[index].x).toBeGreaterThan(100)

      const midpoint = getMigrationFrame(start + ENTRANCE_DURATION_MS / 2)[index]
      const settled = getMigrationFrame(start + ENTRANCE_DURATION_MS)[index]
      expect(midpoint.x).toBeLessThan(entering[index].x)
      expect(midpoint.x).toBeGreaterThan(settled.x)
      expect(settled.x).toBeLessThan(40)
      expect(settled.y).toBe((100 - SCREENSHOT_HEIGHT_PERCENT) / 2)
      expect(entering[index].y).toBe(settled.y)
      expect(midpoint.y).toBe(settled.y)
      const afterEntrance = getMigrationFrame(start + ENTRANCE_DURATION_MS + 1)
      if (index < migrationSurfaces.length - 1) {
        expect(getMigrationFrame(start + ENTRANCE_DURATION_MS)[index + 1].visible).toBe(false)
        expect(afterEntrance[index + 1].visible).toBe(true)
        expect(afterEntrance[index].x).toBeLessThan(settled.x)
        expect(afterEntrance[index].y).toBe(settled.y)
      } else {
        expect(afterEntrance[index]).toEqual(settled)
      }
    },
  )

  it('holds seven distinct left edges at the same height for a full second before gathering', () => {
    const stack = getMigrationFrame(STACK_COMPLETE_MS)
    const frame = stack.filter(surface => surface.visible)
    expect(frame).toHaveLength(7)
    expect(SCREENSHOT_WIDTH_PERCENT).toBe(42)
    for (const [index, surface] of frame.entries()) {
      expect(surface.visible).toBe(true)
      expect(surface.x).toBeGreaterThan(0)
      expect(surface.y).toBeGreaterThan(0)
      expect(surface.x + SCREENSHOT_WIDTH_PERCENT).toBeLessThan(100)
      expect(surface.y + SCREENSHOT_HEIGHT_PERCENT).toBeLessThan(100)
      if (index > 0) {
        expect(surface.x - frame[index - 1].x).toBeCloseTo(2.4)
        expect(surface.y).toBe(frame[index - 1].y)
      }
    }
    expect(frame[6].x + SCREENSHOT_WIDTH_PERCENT - frame[0].x).toBeCloseTo(56.4)
    expect(frame[6].y + SCREENSHOT_HEIGHT_PERCENT - frame[0].y).toBeCloseTo(SCREENSHOT_HEIGHT_PERCENT)
    expect(getMigrationFrame(SHUFFLE_START_MS - 1)).toEqual(stack)
    expect(getMigrationFrame(SHUFFLE_START_MS)).toEqual(stack)
  })

  it('gathers every screenshot into one exact deck and holds it before dealing', () => {
    const before = getMigrationFrame(SHUFFLE_START_MS).filter(surface => surface.visible)
    const midpoint = getMigrationFrame(SHUFFLE_START_MS + SHUFFLE_DURATION_MS / 2).filter(surface => surface.visible)
    const deckX = (100 - SCREENSHOT_WIDTH_PERCENT) / 2
    const deckY = (100 - SCREENSHOT_HEIGHT_PERCENT) / 2
    expect(midpoint).toHaveLength(7)
    for (const [index, surface] of midpoint.entries()) {
      expect(Math.abs(surface.x - deckX)).toBeLessThanOrEqual(Math.abs(before[index].x - deckX))
      expect(surface.width).toBe(SCREENSHOT_WIDTH_PERCENT)
      expect(surface.y).toBe(deckY)
      expect(surface.rotation).toBe(0)
    }
    const gathered = getMigrationFrame(SHUFFLE_COMPLETE_MS)
    expect(gathered.filter(surface => surface.visible)).toHaveLength(7)
    for (const surface of gathered.filter(item => item.visible)) {
      expect(surface.x).toBe(deckX)
      expect(surface.y).toBe(deckY)
      expect(surface.rotation).toBeCloseTo(0)
      expect(surface.width).toBe(SCREENSHOT_WIDTH_PERCENT)
    }
    expect(getMigrationFrame(GRID_START_MS - 1)).toEqual(gathered)
    expect(getMigrationFrame(GRID_START_MS)).toEqual(gathered)
    expect(getMigrationFrame(SHUFFLE_START_MS - 1, true)).toEqual(getMigrationFrame(STACK_COMPLETE_MS))
    expect(getMigrationFrame(SHUFFLE_START_MS, true)).toEqual(gathered)
  })

  it('keeps the optional shuffle available without changing cues or settled frames', () => {
    for (const time of [
      SHUFFLE_START_MS + SHUFFLE_DURATION_MS / 2,
      GRID_START_MS + GRID_DEAL_INTERVAL_MS + GRID_TRANSITION_MS / 2,
    ]) {
      const sliding = getMigrationFrame(time)
      const shuffled = getMigrationFrame(time, false, true)
      expect(sliding.every(surface => surface.rotation === 0)).toBe(true)
      expect(shuffled.some(surface => surface.rotation !== 0)).toBe(true)
      expect(getMigrationFrame(time, true, true)).toEqual(
        getMigrationFrame(time, true).map(surface => ({...surface, rotation: expect.closeTo(0)})),
      )
    }
    for (const time of [0, STACK_COMPLETE_MS, SHUFFLE_COMPLETE_MS, GRID_COMPLETE_MS, MIGRATION_DURATION_MS]) {
      expect(getMigrationFrame(time, false, true)).toEqual(
        getMigrationFrame(time).map(surface => ({...surface, rotation: expect.closeTo(0)})),
      )
    }
  })

  it.each([
    FIRST_ENTRANCE_MS + ENTRANCE_INTERVAL_MS + ENTRANCE_DURATION_MS / 2,
    SHUFFLE_START_MS + SHUFFLE_DURATION_MS / 2,
    GRID_START_MS + BEAT_MS + GRID_TRANSITION_MS / 2,
    GRID_SWAP_START_MS + GRID_SWAP_DURATION_MS / 2,
  ])('seeks backward to %i reproducibly without depending on previously played frames', time => {
    const frame = getMigrationFrame(time)
    getMigrationFrame(MIGRATION_DURATION_MS)
    getMigrationFrame(0)
    expect(getMigrationFrame(time)).toEqual(frame)
  })

  it('includes all 13 migrated surfaces with six explicit screenshot placeholders', () => {
    expect(gridSurfaces.map(surface => surface.name)).toEqual([
      'Actions',
      'Projects',
      'Agents',
      'Discussions',
      'Issues',
      'Pull requests',
      'Insights',
      'Labels',
      'Milestones',
      'Branches',
      'Deployments',
      'Releases',
      'Tags',
    ])
    expect(screenshotSurfaces).toHaveLength(7)
    expect(gridSurfaces.filter(surface => surface.src === null)).toHaveLength(6)
  })

  const dealtCards = [
    {order: 0, name: 'Insights'},
    {order: 1, name: 'Pull requests'},
    {order: 2, name: 'Issues'},
    {order: 3, name: 'Discussions'},
    {order: 4, name: 'Agents'},
    {order: 5, name: 'Projects'},
    {order: 6, name: 'Actions'},
    {order: 7, name: 'Labels'},
    {order: 8, name: 'Milestones'},
  ]

  it.each(dealtCards)('deals $name from the deck on half-beat $order', ({order, name}) => {
    const start = GRID_START_MS + order * GRID_DEAL_INTERVAL_MS
    for (const time of [start - 1, start]) {
      for (const surface of getMigrationFrame(time).filter(item => item.name === name)) {
        expect(surface.gridProgress).toBe(0)
        expect(surface.x).toBe((100 - SCREENSHOT_WIDTH_PERCENT) / 2)
        expect(surface.y).toBe((100 - SCREENSHOT_HEIGHT_PERCENT) / 2)
        expect(surface.visible).toBe(migrationSurfaces.some(item => item.name === surface.name))
      }
    }
    const entering = getMigrationFrame(start + 1).filter(surface => surface.name === name)
    for (const surface of entering) {
      expect(surface.visible).toBe(true)
      expect(surface.gridProgress).toBeGreaterThan(0)
      expect(surface.gridProgress).toBeLessThan(1)
    }
    const midpoint = getMigrationFrame(start + GRID_TRANSITION_MS / 2).filter(surface => surface.name === name)
    for (const surface of midpoint) {
      expect(surface.gridProgress).toBeGreaterThan(0)
      expect(surface.gridProgress).toBeLessThan(1)
      if (migrationSurfaces.some(item => item.name === surface.name)) {
        expect(surface.width).toBeGreaterThan(GRID_WIDTH_PERCENT)
        expect(surface.width).toBeLessThan(SCREENSHOT_WIDTH_PERCENT)
        expect(surface.opacity).toBe(1)
      }
    }
    for (const surface of getMigrationFrame(start + GRID_TRANSITION_MS).filter(item => item.name === name)) {
      expect(surface.gridProgress).toBe(1)
      expect(surface.width).toBe(GRID_WIDTH_PERCENT)
      expect(surface.opacity).toBe(1)
      expect(surface.rotation).toBeCloseTo(0)
    }
  })

  it.each(dealtCards)('preserves the $name deal cue without movement in reduced motion', ({order, name}) => {
    const start = GRID_START_MS + order * GRID_DEAL_INTERVAL_MS
    const before = getMigrationFrame(start - 1, true).filter(surface => surface.name === name)
    const atCue = getMigrationFrame(start, true).filter(surface => surface.name === name)
    expect(before.every(surface => surface.gridProgress === 0)).toBe(true)
    expect(atCue.every(surface => surface.gridProgress === 1)).toBe(true)
    expect(atCue).toEqual(getMigrationFrame(start + GRID_TRANSITION_MS).filter(surface => surface.name === name))
  })

  it('keeps nine fixed cells in a centered, non-overlapping 3-by-3 grid throughout the swaps', () => {
    const frame = getMigrationFrame(GRID_COMPLETE_MS)
    expect(frame.filter(surface => surface.visible)).toHaveLength(9)
    const rows = new Map<number, typeof frame>()
    for (const surface of frame) {
      expect(surface.width).toBe(GRID_WIDTH_PERCENT)
      expect(surface.x).toBeGreaterThan(0)
      expect(surface.y).toBeGreaterThan(0)
      expect(surface.x + surface.width).toBeLessThan(100)
      expect(surface.y + surface.height).toBeLessThan(100)
      rows.set(surface.y, [...(rows.get(surface.y) ?? []), surface])
      for (const other of frame) {
        if (surface === other) continue
        const overlaps =
          surface.x < other.x + other.width &&
          surface.x + surface.width > other.x &&
          surface.y < other.y + other.height &&
          surface.y + surface.height > other.y
        expect(overlaps).toBe(false)
      }
    }
    expect([...rows.values()].map(row => row.length)).toEqual([3, 3, 3])
    for (const row of rows.values()) {
      const positions = row.map(surface => surface.x)
      expect(Math.min(...positions) + Math.max(...positions) + GRID_WIDTH_PERCENT).toBeCloseTo(100)
    }
    const geometry = frame.map(({x, y, width, height}) => ({x, y, width, height}))
    for (const time of [GRID_SWAP_START_MS, GRID_SWAP_START_MS + BEAT_MS / 2, GRID_SWAPS_COMPLETE_MS]) {
      expect(getMigrationFrame(time).map(({x, y, width, height}) => ({x, y, width, height}))).toEqual(geometry)
    }
    expect(getMigrationFrame(HERO_START_MS - 1)).toEqual(getMigrationFrame(GRID_SWAPS_COMPLETE_MS))
  })

  it.each([0, 1, 2, 3])('slides cell %i to its second surface on one beat without a gap', index => {
    const start = GRID_SWAP_START_MS + index * BEAT_MS
    for (const time of [start - 1, start]) {
      const cell = getMigrationFrame(time)[index]
      expect(cell.activeSurface.name).toBe(gridSurfaces[index].name)
      expect(cell.slides[0].visible).toBe(true)
      expect(cell.slides[1].visible).toBe(false)
    }
    for (const time of [start + 1, start + GRID_SWAP_DURATION_MS / 2, start + GRID_SWAP_DURATION_MS - 1]) {
      const cell = getMigrationFrame(time)[index]
      expect(cell.slides.every(slide => slide.visible)).toBe(true)
      expect(cell.slides[0].x).toBeLessThan(0)
      expect(cell.slides[1].x).toBeGreaterThan(0)
      expect(cell.slides[1].x).toBeCloseTo(cell.slides[0].x + 100)
    }
    const completed = getMigrationFrame(start + GRID_SWAP_DURATION_MS)[index]
    expect(completed.activeSurface.name).toBe(['Branches', 'Deployments', 'Releases', 'Tags'][index])
    expect(completed.slides[0].visible).toBe(false)
    expect(completed.slides[1].visible).toBe(true)
    expect(completed.slides[1].x).toBe(0)
    expect(getMigrationFrame(start, true)[index]).toEqual(completed)
  })

  it('shows all 13 migrations over time while keeping exactly nine grid cells', () => {
    const seen = new Set<string>()
    for (const time of [GRID_COMPLETE_MS, GRID_SWAPS_COMPLETE_MS]) {
      const frame = getMigrationFrame(time)
      expect(frame).toHaveLength(9)
      for (const cell of frame) {
        expect(cell.visible).toBe(true)
        seen.add(cell.activeSurface.name)
      }
      expect(new Set(frame.map(cell => cell.activeSurface.name)).size).toBe(9)
    }
    expect(seen).toEqual(new Set(gridSurfaces.map(surface => surface.name)))
  })

  it('slides Milestones into the center only after the screenshots clear the deck', () => {
    const before = getMigrationFrame(GRID_CENTER_START_MS)[8]
    expect(before.visible).toBe(false)
    expect(before.gridProgress).toBe(0)
    const during = getMigrationFrame(GRID_CENTER_START_MS + GRID_TRANSITION_MS / 2)[8]
    expect(during.gridProgress).toBeGreaterThan(0)
    expect(during.gridProgress).toBeLessThan(1)
    for (const reducedMotion of [false, true]) {
      const frame = getMigrationFrame(GRID_SWAPS_COMPLETE_MS, reducedMotion)
      const center = frame[8]
      expect(center.activeSurface.name).toBe('Milestones')
      expect(center.slides).toHaveLength(1)
      expect(center.slides[0]).toMatchObject({name: 'Milestones', src: null, visible: true})
      expect(center.x + center.width / 2).toBeCloseTo(50)
      expect(center.y + center.height / 2).toBeCloseTo(50)
      expect(frame[6].activeSurface.name).toBe('Insights')
      expect(frame[6].slides[0].visible).toBe(true)
    }
  })

  it.each(migrationSurfaces.map((_, index) => index))('preserves cue %i and its reading time without motion', index => {
    const start = FIRST_ENTRANCE_MS + index * ENTRANCE_INTERVAL_MS
    expect(getMigrationFrame(start - 1, true)[index].visible).toBe(false)
    expect(getMigrationFrame(start, true)[index].visible).toBe(true)
    expect(getMigrationFrame(start, true)).toEqual(getMigrationFrame(start + ENTRANCE_INTERVAL_MS - 1, true))
    expect(getMigrationFrame(start, true)[index]).toEqual(getMigrationFrame(start + ENTRANCE_DURATION_MS)[index])
  })

  it.each([-1, NaN, Infinity, MIGRATION_DURATION_MS + 1])('rejects invalid time %s', time => {
    expect(() => getMigrationFrame(time)).toThrow(RangeError)
    expect(() => getGridExitFrame(time)).toThrow(RangeError)
    expect(() => getLogoFrame(time)).toThrow(RangeError)
  })

  describe('rotating Primer logo', () => {
    it('starts only after the completed wipe and one beat of white', () => {
      expect(LOGO_START_MS - WIPE_COMPLETE_MS).toBe(BEAT_MS)
      for (const time of [0, WIPE_START_MS, WIPE_COMPLETE_MS, LOGO_START_MS - 1]) {
        expect(getLogoFrame(time).visible).toBe(false)
      }
      expect(getGridExitFrame(LOGO_START_MS).covered).toBe(true)
      expect(getLogoFrame(LOGO_START_MS)).toEqual({visible: true, x: 120, rotation: 0})
      expect(getLogoFrame(LOGO_START_MS + 1).visible).toBe(true)
    })

    it('travels linearly from fully offscreen right to fully offscreen left', () => {
      let previousX = 120
      for (const [offset, x] of [
        [LOGO_TRAVEL_MS / 4, 85],
        [LOGO_TRAVEL_MS / 2, 50],
        [(LOGO_TRAVEL_MS * 3) / 4, 15],
        [LOGO_TRAVEL_MS, -20],
      ]) {
        const frame = getLogoFrame(LOGO_START_MS + offset)
        expect(frame.x).toBe(x)
        expect(frame.x).toBeLessThan(previousX)
        previousX = frame.x
        expect(getGridExitFrame(LOGO_START_MS + offset).covered).toBe(true)
      }
    })

    it.each([0, 1, 2, 3, 4, 5, 6, 7, 8])('preserves continuous rotation through quarter turn %i', quarter => {
      const time = LOGO_START_MS + (quarter * LOGO_TURN_MS) / 4
      const frame = getLogoFrame(time)
      expect(frame.rotation).toBe(quarter * 90)
      if (quarter > 0) {
        const before = getLogoFrame(time - 1)
        expect(before.rotation).toBeLessThan(frame.rotation)
        expect(frame.rotation - before.rotation).toBeLessThan(1)
      }
      if (quarter < 8) {
        const after = getLogoFrame(time + 1)
        expect(after.rotation).toBeGreaterThan(frame.rotation)
        expect(after.rotation - frame.rotation).toBeLessThan(1)
      }
    })

    it('keeps the logo offscreen throughout the final screenshot reveal and hold', () => {
      expect(getLogoFrame(LOGO_COMPLETE_MS - 1).visible).toBe(true)
      const completed = getLogoFrame(LOGO_COMPLETE_MS)
      expect(completed).toEqual({visible: false, x: -20, rotation: 720})
      expect(getLogoFrame(LOGO_COMPLETE_MS + 1)).toEqual(completed)
      expect(getLogoFrame(MIGRATION_DURATION_MS)).toEqual(completed)
      expect(HERO_START_MS).toBe(LOGO_COMPLETE_MS)
    })

    it('shows a centered, front-facing logo for the same scene duration with reduced motion', () => {
      expect(getLogoFrame(LOGO_START_MS - 1, true).visible).toBe(false)
      for (const time of [LOGO_START_MS, LOGO_START_MS + 1, LOGO_START_MS + LOGO_TRAVEL_MS / 2, LOGO_COMPLETE_MS - 1]) {
        expect(getLogoFrame(time, true)).toEqual({visible: true, x: 50, rotation: 0})
      }
      for (const time of [LOGO_COMPLETE_MS, LOGO_COMPLETE_MS + 1, MIGRATION_DURATION_MS]) {
        expect(getLogoFrame(time, true)).toEqual({visible: false, x: 50, rotation: 0})
      }
    })

    it('restores travel and rotation together when seeking backward', () => {
      const time = LOGO_START_MS + LOGO_TURN_MS / 8
      const frame = getLogoFrame(time)
      getLogoFrame(MIGRATION_DURATION_MS)
      getLogoFrame(0)
      expect(getLogoFrame(time)).toEqual(frame)
    })
  })
})

describe('grid exit transition', () => {
  it.each([
    {start: WIPE_START_MS, duration: WIPE_DURATION_MS},
    {start: HERO_START_MS, duration: HERO_REVEAL_DURATION_MS},
  ])('drives the angled wipe edge from the same clock at $start', ({start, duration}) => {
    for (const time of [start - 1, start, start + duration, start + duration + 1]) {
      expect(getGridExitFrame(time).wipeEdgeWidth).toBe(0)
    }
    for (const time of [start + 1, start + duration / 2, start + duration - 1]) {
      expect(getGridExitFrame(time).wipeEdgeWidth).toBeGreaterThan(0)
      expect(getGridExitFrame(time).wipeEdgeWidth).toBeLessThanOrEqual(6)
      expect(getGridExitFrame(time, true).wipeEdgeWidth).toBe(0)
    }
    const frame = getGridExitFrame(start + duration / 2)
    getGridExitFrame(MIGRATION_DURATION_MS)
    expect(getGridExitFrame(start + duration / 2)).toEqual(frame)
  })
  it('keeps the cursor and wipe out of the grid scene and its entire reading hold', () => {
    for (const time of [0, GRID_COMPLETE_MS, GRID_SWAPS_COMPLETE_MS, CURSOR_START_MS - 1]) {
      const frame = getGridExitFrame(time)
      expect(frame.cursor.visible).toBe(false)
      expect(frame.cursor.opacity).toBe(0)
      expect(frame.cursor.clicking).toBe(false)
      expect(frame.wipeX).toBe(-100)
      expect(frame.covered).toBe(false)
    }
    expect(getMigrationFrame(CURSOR_START_MS)).toEqual(getMigrationFrame(GRID_SWAPS_COMPLETE_MS))
  })

  it('moves to the center of the Pull requests cell, then settles before clicking', () => {
    const target = getMigrationFrame(CURSOR_ARRIVAL_MS).find(surface => surface.name === 'Pull requests')
    if (!target) throw new Error('Missing Pull requests cell')
    expect(target.activeSurface.src).not.toBeNull()
    const start = getGridExitFrame(CURSOR_START_MS)
    expect(start.cursor.visible).toBe(true)
    expect(start.cursor.x).toBe(94)
    expect(start.cursor.y).toBe(94)
    expect(start.cursor.opacity).toBe(0)
    const arrived = getGridExitFrame(CURSOR_ARRIVAL_MS)
    expect(arrived.cursor.x).toBeCloseTo(target.x + target.width / 2)
    expect(arrived.cursor.y).toBeCloseTo(target.y + target.height / 2)
    expect(arrived.cursor.opacity).toBe(1)
    for (const time of [CURSOR_START_MS + 1, CURSOR_START_MS + CURSOR_MOVE_DURATION_MS / 2, CURSOR_ARRIVAL_MS - 1]) {
      const {cursor} = getGridExitFrame(time)
      expect(cursor.x).toBeLessThan(start.cursor.x)
      expect(cursor.x).toBeGreaterThan(arrived.cursor.x)
      expect(cursor.y).toBeLessThan(start.cursor.y)
      expect(cursor.y).toBeGreaterThan(arrived.cursor.y)
      expect(cursor.opacity).toBeGreaterThan(0)
      expect(cursor.clicking).toBe(false)
    }
    for (const time of [CURSOR_ARRIVAL_MS + 1, CURSOR_CLICK_MS - 1]) {
      expect(getGridExitFrame(time)).toEqual(arrived)
    }
  })

  it('shows a single press-and-release cue before starting the wipe', () => {
    expect(getGridExitFrame(CURSOR_CLICK_MS - 1).cursor.clickOpacity).toBe(0)
    const start = getGridExitFrame(CURSOR_CLICK_MS)
    expect(start.cursor.clicking).toBe(true)
    expect(start.cursor.clickOpacity).toBe(1)
    expect(start.cursor.scale).toBe(1)
    for (const time of [CURSOR_CLICK_MS + 1, CURSOR_CLICK_MS + CURSOR_CLICK_DURATION_MS / 2, WIPE_START_MS - 1]) {
      const frame = getGridExitFrame(time)
      expect(frame.cursor.clicking).toBe(true)
      expect(frame.cursor.clickOpacity).toBeGreaterThan(0)
      expect(frame.cursor.scale).toBeLessThan(1)
      expect(frame.cursor.x).toBe(start.cursor.x)
      expect(frame.cursor.y).toBe(start.cursor.y)
      expect(frame.wipeX).toBe(-100)
    }
    const released = getGridExitFrame(WIPE_START_MS)
    expect(released.cursor.clicking).toBe(false)
    expect(released.cursor.clickOpacity).toBe(0)
    expect(released.cursor.scale).toBe(1)
  })

  it('wipes an opaque panel in from the left and holds complete coverage until the screenshot reveal', () => {
    expect(getGridExitFrame(WIPE_START_MS).wipeX).toBe(-100)
    let previous = -100
    for (const time of [WIPE_START_MS + 1, WIPE_START_MS + WIPE_DURATION_MS / 2, WIPE_COMPLETE_MS - 1]) {
      const frame = getGridExitFrame(time)
      expect(frame.wipeX).toBeGreaterThan(previous)
      expect(frame.wipeX).toBeLessThan(0)
      expect(frame.covered).toBe(false)
      previous = frame.wipeX
    }
    const completed = getGridExitFrame(WIPE_COMPLETE_MS)
    expect(completed.wipeX).toBe(0)
    expect(completed.covered).toBe(true)
    expect(completed.cursor.visible).toBe(false)
    expect(getGridExitFrame(WIPE_COMPLETE_MS + 1)).toEqual(completed)
    expect(getGridExitFrame(HERO_START_MS - 1)).toEqual(completed)
  })

  it('preserves every cue with a stationary cursor, static click ring and instant coverage in reduced motion', () => {
    expect(getGridExitFrame(CURSOR_START_MS - 1, true).cursor.visible).toBe(false)
    const arrived = getGridExitFrame(CURSOR_ARRIVAL_MS)
    for (const time of [CURSOR_START_MS, CURSOR_START_MS + 1, CURSOR_ARRIVAL_MS, CURSOR_CLICK_MS - 1]) {
      const {cursor} = getGridExitFrame(time, true)
      expect(cursor.visible).toBe(true)
      expect(cursor.opacity).toBe(1)
      expect(cursor.x).toBe(arrived.cursor.x)
      expect(cursor.y).toBe(arrived.cursor.y)
      expect(cursor.scale).toBe(1)
      expect(cursor.clickOpacity).toBe(0)
    }
    for (const time of [CURSOR_CLICK_MS, CURSOR_CLICK_MS + 1, WIPE_START_MS - 1]) {
      const frame = getGridExitFrame(time, true)
      expect(frame.cursor.clicking).toBe(true)
      expect(frame.cursor.clickOpacity).toBe(1)
      expect(frame.cursor.clickScale).toBe(1)
      expect(frame.cursor.scale).toBe(1)
      expect(frame.wipeX).toBe(-100)
    }
    for (const time of [WIPE_START_MS, WIPE_START_MS + 1, WIPE_COMPLETE_MS, HERO_START_MS - 1]) {
      const frame = getGridExitFrame(time, true)
      expect(frame.wipeX).toBe(0)
      expect(frame.covered).toBe(true)
      expect(frame.cursor.visible).toBe(false)
    }
  })

  it.each([CURSOR_START_MS + BEAT_MS, CURSOR_CLICK_MS + BEAT_MS / 4, WIPE_START_MS + BEAT_MS])(
    'restores every transition layer when seeking backward to %i',
    time => {
      const frame = getGridExitFrame(time)
      getGridExitFrame(MIGRATION_DURATION_MS)
      getGridExitFrame(0)
      expect(getGridExitFrame(time)).toEqual(frame)
    },
  )
})

describe('final screenshot reveal', () => {
  it('prepares only the clicked screenshot behind white at the moment the logo exits', () => {
    expect(getMigrationFrame(HERO_START_MS - 1).some(surface => surface.hero)).toBe(false)
    expect(getLogoFrame(HERO_START_MS - 1).visible).toBe(true)
    expect(getLogoFrame(HERO_START_MS).visible).toBe(false)
    const frame = getMigrationFrame(HERO_START_MS)
    const visible = frame.filter(surface => surface.visible)
    expect(visible).toHaveLength(1)
    expect(visible[0].name).toBe(HERO_SURFACE_NAME)
    expect(visible[0].name).toBe(getGridExitFrame(CURSOR_CLICK_MS).target)
    expect(visible[0].hero).toBe(true)
    expect(visible[0].activeSurface.src).not.toBeNull()
    expect(getGridExitFrame(HERO_START_MS).covered).toBe(true)
    expect(getGridExitFrame(HERO_START_MS).wipeX).toBe(0)
  })

  it('moves white continuously offscreen right without bringing the cursor back', () => {
    let previous = 0
    for (const time of [HERO_START_MS + 1, HERO_START_MS + HERO_REVEAL_DURATION_MS / 2, HERO_COMPLETE_MS - 1]) {
      const frame = getGridExitFrame(time)
      expect(frame.wipeX).toBeGreaterThan(previous)
      expect(frame.wipeX).toBeLessThan(100)
      expect(frame.covered).toBe(false)
      expect(frame.cursor.visible).toBe(false)
      previous = frame.wipeX
    }
    const completed = getGridExitFrame(HERO_COMPLETE_MS)
    expect(completed.wipeX).toBe(100)
    expect(completed.covered).toBe(false)
    expect(completed.cursor.visible).toBe(false)
    expect(getGridExitFrame(HERO_COMPLETE_MS + 1)).toEqual(completed)
    expect(getGridExitFrame(MIGRATION_DURATION_MS)).toEqual(completed)
  })

  it.each([false, true])(
    'holds a centered, uncropped screenshot at 75 percent width with reduced motion=%s',
    reducedMotion => {
      const frame = getMigrationFrame(HERO_START_MS, reducedMotion)
      const hero = frame.find(surface => surface.hero)
      if (!hero) throw new Error('Missing final screenshot')
      expect(hero.width).toBe(75)
      expect(hero.width).toBe(HERO_WIDTH_PERCENT)
      expect(hero.height).toBe(HERO_HEIGHT_PERCENT)
      expect(hero.height).toBeGreaterThanOrEqual(70)
      expect(hero.height).toBeLessThanOrEqual(80)
      expect(hero.x + hero.width / 2).toBe(50)
      expect(hero.y + hero.height / 2).toBe(50)
      expect(hero.rotation).toBe(0)
      expect(hero.slides.filter(slide => slide.visible)).toHaveLength(1)
      expect(hero.slides[0].x).toBeCloseTo(0)
      for (const time of [HERO_START_MS + 1, HERO_COMPLETE_MS, CLOSING_START_MS - 1]) {
        expect(getMigrationFrame(time, reducedMotion)).toEqual(frame)
      }
      expect(CLOSING_START_MS - HERO_COMPLETE_MS).toBe(HERO_HOLD_MS)
    },
  )

  it('reveals the screenshot instantly at the same cue in reduced motion', () => {
    expect(getGridExitFrame(HERO_START_MS - 1, true).covered).toBe(true)
    const revealed = getGridExitFrame(HERO_START_MS, true)
    expect(revealed.covered).toBe(false)
    expect(revealed.wipeX).toBe(100)
    expect(revealed.cursor.visible).toBe(false)
    expect(getMigrationFrame(HERO_START_MS, true).filter(surface => surface.visible)).toHaveLength(1)
    expect(getGridExitFrame(HERO_START_MS + 1, true)).toEqual(revealed)
  })

  describe('closing slide', () => {
    it('uses the requested words in order and replaces the hero at the closing cue', () => {
      expect(closingWords).toEqual(['accessible.', 'performant.', 'responsive.', 'composable.', 'Primer.'])
      expect(getClosingFrame(CLOSING_START_MS - 1).visible).toBe(false)
      expect(getMigrationFrame(CLOSING_START_MS - 1).filter(surface => surface.visible)).toHaveLength(1)
      expect(getClosingFrame(CLOSING_START_MS).visible).toBe(true)
      expect(getMigrationFrame(CLOSING_START_MS).every(surface => !surface.visible)).toBe(true)
    })

    it.each(closingWords.map((word, index) => ({word, index})))(
      'rolls $word in over exactly half a beat at its two-beat cue',
      ({word, index}) => {
        const start = CLOSING_START_MS + index * CLOSING_WORD_INTERVAL_MS
        if (index > 0) expect(getClosingFrame(start - 1).word).toBe(closingWords[index - 1])
        const initial = getClosingFrame(start)
        expect(initial.word).toBe(word)
        expect(initial.words[index]).toMatchObject({visible: true, y: 100, opacity: 0})
        const middle = getClosingFrame(start + CLOSING_TRANSITION_MS / 2)
        expect(middle.words[index].y).toBeGreaterThan(0)
        expect(middle.words[index].y).toBeLessThan(100)
        expect(middle.words[index].opacity).toBeGreaterThan(0)
        expect(middle.words[index].opacity).toBeLessThan(1)
        expect(middle.words.reduce((sum, item) => sum + item.widthWeight, 0)).toBeCloseTo(1)
        if (index > 0) {
          expect(middle.words[index - 1].visible).toBe(true)
          expect(middle.words[index - 1].y).toBeLessThan(0)
          expect(middle.words[index - 1].opacity + middle.words[index].opacity).toBeCloseTo(1)
        }
        const complete = getClosingFrame(start + CLOSING_TRANSITION_MS)
        expect(complete.words.filter(item => item.visible)).toEqual([
          {word, visible: true, y: 0, opacity: 1, widthWeight: 1},
        ])
        expect(getClosingFrame(start + CLOSING_WORD_INTERVAL_MS - 1)).toEqual(complete)
        const reduced = getClosingFrame(start, true)
        expect(reduced.words.filter(item => item.visible)).toEqual([
          {word, visible: true, y: 0, opacity: 1, widthWeight: 1},
        ])
      },
    )

    it('holds Still Primer. for four beats and restores exact poses when seeking backward', () => {
      const final = getClosingFrame(CLOSING_COMPLETE_MS)
      expect(final.word).toBe('Primer.')
      expect(MIGRATION_DURATION_MS - CLOSING_COMPLETE_MS).toBe(4 * BEAT_MS)
      expect(getClosingFrame(MIGRATION_DURATION_MS)).toEqual(final)
      const time = CLOSING_START_MS + CLOSING_WORD_INTERVAL_MS + CLOSING_TRANSITION_MS / 2
      const middle = getClosingFrame(time)
      getClosingFrame(MIGRATION_DURATION_MS)
      getClosingFrame(0)
      expect(getClosingFrame(time)).toEqual(middle)
    })

    it.each([-1, NaN, Infinity, MIGRATION_DURATION_MS + 1])('rejects invalid time %s', time => {
      expect(() => getClosingFrame(time)).toThrow(RangeError)
    })
  })

  it('restores the original grid and all transition geometry when seeking backward', () => {
    const grid = getMigrationFrame(GRID_SWAPS_COMPLETE_MS)
    const time = HERO_START_MS + HERO_REVEAL_DURATION_MS / 2
    const revealing = getGridExitFrame(time)
    getMigrationFrame(MIGRATION_DURATION_MS)
    getGridExitFrame(MIGRATION_DURATION_MS)
    expect(getMigrationFrame(GRID_SWAPS_COMPLETE_MS)).toEqual(grid)
    expect(getGridExitFrame(time)).toEqual(revealing)
  })
})
