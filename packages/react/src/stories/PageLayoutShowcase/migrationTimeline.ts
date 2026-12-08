const placeholderSrc = new URL('./assets/layout-placeholder.svg', import.meta.url).href

export const migrationSurfaces = [
  {name: 'Actions', src: placeholderSrc},
  {name: 'Projects', src: placeholderSrc},
  {name: 'Agents', src: placeholderSrc},
  {name: 'Discussions', src: placeholderSrc},
  {name: 'Issues', src: placeholderSrc},
  {name: 'Pull requests', src: placeholderSrc},
  {name: 'Insights', src: placeholderSrc},
] as const

export const gridSurfaces = [
  ...migrationSurfaces,
  {name: 'Labels', src: null},
  {name: 'Milestones', src: null},
  {name: 'Branches', src: null},
  {name: 'Deployments', src: null},
  {name: 'Releases', src: null},
  {name: 'Tags', src: null},
] as const

export const screenshotSurfaces = gridSurfaces.filter(surface => surface.src !== null)
export const primerLogoSrc = new URL('./assets/logo-placeholder.svg', import.meta.url).href

export const BEATS_PER_MINUTE = 150
export const BEAT_MS = 60_000 / BEATS_PER_MINUTE
export const FIRST_ENTRANCE_MS = BEAT_MS
export const ENTRANCE_INTERVAL_MS = BEAT_MS
export const ENTRANCE_DURATION_MS = BEAT_MS
export const STACK_COMPLETE_MS =
  FIRST_ENTRANCE_MS + (migrationSurfaces.length - 1) * ENTRANCE_INTERVAL_MS + ENTRANCE_DURATION_MS
export const SHUFFLE_START_MS = STACK_COMPLETE_MS + 2.5 * BEAT_MS
export const SHUFFLE_DURATION_MS = 2 * BEAT_MS
export const SHUFFLE_COMPLETE_MS = SHUFFLE_START_MS + SHUFFLE_DURATION_MS
export const GRID_START_MS = SHUFFLE_COMPLETE_MS + BEAT_MS / 2
export const GRID_DEAL_INTERVAL_MS = BEAT_MS / 2
export const GRID_TRANSITION_MS = BEAT_MS
export const GRID_CENTER_START_MS = GRID_START_MS + 8 * GRID_DEAL_INTERVAL_MS
export const GRID_COMPLETE_MS = GRID_CENTER_START_MS + BEAT_MS
export const GRID_SWAP_START_MS = GRID_COMPLETE_MS + 2 * BEAT_MS
export const GRID_SWAP_DURATION_MS = BEAT_MS
export const GRID_SWAPS_COMPLETE_MS = GRID_SWAP_START_MS + 5 * BEAT_MS
export const GRID_HOLD_MS = 8 * BEAT_MS
export const CURSOR_START_MS = GRID_SWAPS_COMPLETE_MS + GRID_HOLD_MS
export const CURSOR_MOVE_DURATION_MS = 2 * BEAT_MS
export const CURSOR_ARRIVAL_MS = CURSOR_START_MS + CURSOR_MOVE_DURATION_MS
export const CURSOR_CLICK_MS = CURSOR_ARRIVAL_MS + BEAT_MS / 2
export const CURSOR_CLICK_DURATION_MS = BEAT_MS / 2
export const WIPE_START_MS = CURSOR_CLICK_MS + CURSOR_CLICK_DURATION_MS
export const WIPE_DURATION_MS = 2 * BEAT_MS
export const WIPE_COMPLETE_MS = WIPE_START_MS + WIPE_DURATION_MS
export const LOGO_START_MS = WIPE_COMPLETE_MS + BEAT_MS
export const LOGO_TRAVEL_MS = 4 * BEAT_MS
export const LOGO_TURN_MS = 2 * BEAT_MS
export const LOGO_COMPLETE_MS = LOGO_START_MS + LOGO_TRAVEL_MS
export const HERO_START_MS = LOGO_COMPLETE_MS
export const HERO_REVEAL_DURATION_MS = 2 * BEAT_MS
export const HERO_COMPLETE_MS = HERO_START_MS + HERO_REVEAL_DURATION_MS
export const HERO_HOLD_MS = 8 * BEAT_MS
export const TITLE_START_MS = CURSOR_START_MS
export const TITLE_FADE_MS = BEAT_MS
export const TITLE_TEXT_START_MS = TITLE_START_MS + TITLE_FADE_MS
export const TITLE_TEXT_FADE_MS = BEAT_MS / 2
export const TITLE_TEXT_OUT_MS = HERO_START_MS - TITLE_TEXT_FADE_MS
export const TITLE_COMPLETE_MS = HERO_START_MS + TITLE_FADE_MS
export const closingWords = ['accessible.', 'performant.', 'responsive.', 'composable.', 'Primer.'] as const
export const CLOSING_START_MS = HERO_COMPLETE_MS + HERO_HOLD_MS
export const CLOSING_WORD_INTERVAL_MS = 2 * BEAT_MS
export const CLOSING_TRANSITION_MS = BEAT_MS / 2
export const CLOSING_COMPLETE_MS =
  CLOSING_START_MS + (closingWords.length - 1) * CLOSING_WORD_INTERVAL_MS + CLOSING_TRANSITION_MS
export const FINAL_HOLD_MS = 4 * BEAT_MS
export const MIGRATION_DURATION_MS = CLOSING_COMPLETE_MS + FINAL_HOLD_MS

export const SCREENSHOT_WIDTH_PERCENT = 42
export const SCREENSHOT_HEIGHT_PERCENT = SCREENSHOT_WIDTH_PERCENT * (768 / 1345) * (16 / 9)
export const GRID_WIDTH_PERCENT = 28
export const GRID_HEIGHT_PERCENT = GRID_WIDTH_PERCENT * (768 / 1345) * (16 / 9)
export const HERO_SURFACE_NAME = 'Pull requests'
export const HERO_WIDTH_PERCENT = 75
export const HERO_HEIGHT_PERCENT = HERO_WIDTH_PERCENT * (768 / 1345) * (16 / 9)

function getProgress(elapsedMs: number, startMs: number, durationMs: number, reducedMotion: boolean, exponent = 3) {
  const time = elapsedMs - startMs
  if (time < 0) return 0
  return reducedMotion ? 1 : 1 - (1 - Math.min(time / durationMs, 1)) ** exponent
}

function getArc(progress: number) {
  return progress > 0 && progress < 1 ? Math.sin(Math.PI * progress) : 0
}

function validatePlaybackTime(elapsedMs: number) {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 || elapsedMs > MIGRATION_DURATION_MS) {
    throw new RangeError(`Playback time must be between 0 and ${MIGRATION_DURATION_MS} milliseconds.`)
  }
}

export function getMigrationFrame(elapsedMs: number, reducedMotion = false, shuffle = false) {
  validatePlaybackTime(elapsedMs)

  const progress = migrationSurfaces.map((_, index) =>
    getProgress(elapsedMs, FIRST_ENTRANCE_MS + index * ENTRANCE_INTERVAL_MS, ENTRANCE_DURATION_MS, reducedMotion, 5),
  )
  const depth = progress.slice(1).reduce((total, value) => total + value, 0)
  const shuffleProgress = getProgress(elapsedMs, SHUFFLE_START_MS, SHUFFLE_DURATION_MS, reducedMotion)
  const deckX = (100 - SCREENSHOT_WIDTH_PERCENT) / 2
  const deckY = (100 - SCREENSHOT_HEIGHT_PERCENT) / 2
  const inHero = elapsedMs >= HERO_START_MS

  return gridSurfaces.slice(0, 9).map((surface, index) => {
    const hero = inHero && surface.name === HERO_SURFACE_NAME
    const inMontage = index < migrationSurfaces.length
    const position = index === 8 ? 4 : index < 4 ? index : index + 1
    const row = Math.floor(position / 3)
    const column = position % 3
    const gridX = (100 - (3 * GRID_WIDTH_PERCENT + 6)) / 2 + column * (GRID_WIDTH_PERCENT + 3)
    const gridY = (100 - (3 * GRID_HEIGHT_PERCENT + 6)) / 2 + row * (GRID_HEIGHT_PERCENT + 3)
    // Deal the top card first, then add Labels and Milestones after the deck clears.
    const dealOrder = inMontage ? migrationSurfaces.length - 1 - index : index
    const dealStart = GRID_START_MS + dealOrder * GRID_DEAL_INTERVAL_MS
    const gridProgress = getProgress(elapsedMs, dealStart, GRID_TRANSITION_MS, reducedMotion)
    const width = hero
      ? HERO_WIDTH_PERCENT
      : SCREENSHOT_WIDTH_PERCENT + (GRID_WIDTH_PERCENT - SCREENSHOT_WIDTH_PERCENT) * gridProgress
    const stackX = inMontage ? deckX + index * 2.4 - depth * 1.2 + (1 - progress[index]) * 100 : deckX
    const gatheredX = stackX + (deckX - stackX) * shuffleProgress
    const flightArc = shuffle ? getArc(gridProgress) : 0
    const nextSurface = index < 4 ? gridSurfaces[index + 9] : undefined
    const swapProgress = nextSurface
      ? getProgress(elapsedMs, GRID_SWAP_START_MS + index * BEAT_MS, GRID_SWAP_DURATION_MS, reducedMotion)
      : 0

    return {
      ...surface,
      hero,
      activeSurface: nextSurface && swapProgress >= 0.5 ? nextSurface : surface,
      slides: [
        {...surface, x: -swapProgress * 100, visible: swapProgress < 1},
        ...(nextSurface ? [{...nextSurface, x: (1 - swapProgress) * 100, visible: swapProgress > 0}] : []),
      ],
      visible:
        elapsedMs >= CLOSING_START_MS ? false : inHero ? hero : inMontage ? progress[index] > 0 : gridProgress > 0,
      x: hero ? (100 - HERO_WIDTH_PERCENT) / 2 : gatheredX + (gridX - gatheredX) * gridProgress,
      y: hero ? (100 - HERO_HEIGHT_PERCENT) / 2 : deckY + (gridY - deckY) * gridProgress - flightArc * 6,
      width,
      height: width * (768 / 1345) * (16 / 9),
      rotation:
        !shuffle || hero
          ? 0
          : gridProgress > 0
            ? flightArc * (column - 1) * 8
            : getArc(shuffleProgress) * (index % 2 === 0 ? -2 : 2),
      opacity: inMontage ? 1 : gridProgress,
      gridProgress,
    }
  })
}

export function getGridExitFrame(elapsedMs: number, reducedMotion = false) {
  const target = getMigrationFrame(elapsedMs, reducedMotion).find(surface => surface.name === HERO_SURFACE_NAME)
  if (!target) throw new Error('The grid exit requires the Pull requests screenshot.')

  const moveProgress = getProgress(elapsedMs, CURSOR_START_MS, CURSOR_MOVE_DURATION_MS, reducedMotion)
  const clickProgress = getProgress(elapsedMs, CURSOR_CLICK_MS, CURSOR_CLICK_DURATION_MS, reducedMotion)
  const clicking = elapsedMs >= CURSOR_CLICK_MS && elapsedMs < WIPE_START_MS
  const wipeProgress = getProgress(elapsedMs, WIPE_START_MS, WIPE_DURATION_MS, reducedMotion)
  const revealProgress = getProgress(elapsedMs, HERO_START_MS, HERO_REVEAL_DURATION_MS, reducedMotion)

  return {
    target: target.name,
    cursor: {
      visible: elapsedMs >= CURSOR_START_MS && wipeProgress < 1,
      x: 94 + (target.x + target.width / 2 - 94) * moveProgress,
      y: 94 + (target.y + target.height / 2 - 94) * moveProgress,
      opacity: getProgress(elapsedMs, CURSOR_START_MS, BEAT_MS / 2, reducedMotion),
      scale: reducedMotion ? 1 : 1 - getArc(clickProgress) * 0.18,
      clickOpacity: clicking ? (reducedMotion ? 1 : 1 - clickProgress) : 0,
      clickScale: reducedMotion ? 1 : 0.6 + clickProgress * 0.8,
      clicking,
    },
    wipeX: (wipeProgress - 1 + revealProgress) * 100,
    wipeEdgeWidth: (getArc(wipeProgress) + getArc(revealProgress)) * 6,
    covered: wipeProgress === 1 && revealProgress === 0,
  }
}

export function getLayoutTitleFrame(elapsedMs: number, reducedMotion = false) {
  validatePlaybackTime(elapsedMs)
  const backgroundOpacity =
    getProgress(elapsedMs, TITLE_START_MS, TITLE_FADE_MS, reducedMotion, 1) *
    (1 - getProgress(elapsedMs, HERO_START_MS, TITLE_FADE_MS, reducedMotion, 1))
  const textOpacity =
    getProgress(elapsedMs, TITLE_TEXT_START_MS, TITLE_TEXT_FADE_MS, reducedMotion, 1) *
    (1 - getProgress(elapsedMs, TITLE_TEXT_OUT_MS, TITLE_TEXT_FADE_MS, reducedMotion, 1))

  return {
    visible: elapsedMs >= TITLE_START_MS && elapsedMs < TITLE_COMPLETE_MS,
    textVisible: textOpacity > 0,
    backgroundOpacity,
    textOpacity,
    covered: backgroundOpacity === 1,
  }
}

export function getLogoFrame(elapsedMs: number, reducedMotion = false) {
  validatePlaybackTime(elapsedMs)
  const progress = Math.max(0, Math.min(1, (elapsedMs - LOGO_START_MS) / LOGO_TRAVEL_MS))

  return {
    visible: elapsedMs >= LOGO_START_MS && elapsedMs < LOGO_COMPLETE_MS,
    x: reducedMotion ? 50 : 120 - progress * 140,
    rotation: reducedMotion ? 0 : ((progress * LOGO_TRAVEL_MS) / LOGO_TURN_MS) * 360,
  }
}

export function getClosingFrame(elapsedMs: number, reducedMotion = false) {
  validatePlaybackTime(elapsedMs)
  const index = Math.min(
    closingWords.length - 1,
    Math.max(0, Math.floor((elapsedMs - CLOSING_START_MS) / CLOSING_WORD_INTERVAL_MS)),
  )
  const progress = getProgress(
    elapsedMs,
    CLOSING_START_MS + index * CLOSING_WORD_INTERVAL_MS,
    CLOSING_TRANSITION_MS,
    reducedMotion,
  )
  const visible = elapsedMs >= CLOSING_START_MS

  return {
    visible,
    word: closingWords[index],
    words: closingWords.map((word, wordIndex) => {
      const entering = wordIndex === index
      const leaving = wordIndex === index - 1
      return {
        word,
        visible: visible && (entering || (leaving && progress < 1)),
        y: entering ? (1 - progress) * 100 : -progress * 100,
        opacity: entering ? progress : leaving ? 1 - progress : 0,
        widthWeight: entering ? (index === 0 ? 1 : progress) : leaving ? 1 - progress : 0,
      }
    }),
  }
}
