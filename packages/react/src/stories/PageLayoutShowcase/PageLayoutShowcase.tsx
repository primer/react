import {useCallback, useEffect, useRef, useState} from 'react'
import type {CSSProperties} from 'react'
import {Button} from '../../Button'
import {useMedia} from '../../hooks/useMedia'
import {useResizeObserver} from '../../hooks/useResizeObserver'
import {
  BEATS_PER_MINUTE,
  closingWords,
  CURSOR_START_MS,
  getClosingFrame,
  getGridExitFrame,
  getLayoutTitleFrame,
  getLogoFrame,
  getMigrationFrame,
  GRID_START_MS,
  gridSurfaces,
  HERO_START_MS,
  HERO_SURFACE_NAME,
  LOGO_START_MS,
  MIGRATION_DURATION_MS,
  primerLogoSrc,
  SHUFFLE_START_MS,
  WIPE_START_MS,
} from './migrationTimeline'
import classes from './PageLayoutShowcase.module.css'

const logoFaces = ['front', 'back'] as const

export function PageLayoutShowcase({
  shuffle = false,
  clickTransition = false,
}: {
  shuffle?: boolean
  clickTransition?: boolean
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const filmRef = useRef<HTMLDivElement>(null)
  const closingWordsRef = useRef<HTMLSpanElement>(null)
  const clockRef = useRef(MIGRATION_DURATION_MS)
  const [elapsedMs, setElapsedMs] = useState(MIGRATION_DURATION_MS)
  const [playing, setPlaying] = useState(false)
  const [recording, setRecording] = useState(false)
  const [loaded, setLoaded] = useState<string[]>([])
  const [failed, setFailed] = useState<string[]>([])
  const [attempt, setAttempt] = useState(0)
  const [fontsReady, setFontsReady] = useState(false)
  const [wordWidths, setWordWidths] = useState<number[]>([])
  const reducedMotion = useMedia('(prefers-reduced-motion: reduce)', false)
  const filmTime = Math.max(0, elapsedMs)
  const frame = getMigrationFrame(filmTime, reducedMotion, shuffle)
  const exitFrame = getGridExitFrame(filmTime, reducedMotion)
  const titleFrame = getLayoutTitleFrame(filmTime, reducedMotion)
  const covered = clickTransition ? exitFrame.covered : titleFrame.covered
  const logoFrame = getLogoFrame(filmTime, reducedMotion)
  const closingFrame = getClosingFrame(filmTime, reducedMotion)
  const closingWidth = closingFrame.words.reduce(
    (width, word, index) => width + (wordWidths[index] ?? 0) * word.widthWeight,
    0,
  )
  const imageCount = frame.reduce<number>(
    (count, surface) => count + surface.slides.filter(slide => slide.src !== null).length,
    logoFaces.length,
  )
  const ready =
    loaded.length === imageCount &&
    fontsReady &&
    wordWidths.length === closingWords.length &&
    wordWidths.every(width => width > 0) &&
    failed.length === 0
  const countdown = elapsedMs < 0 ? Math.ceil(-elapsedMs / 1_000) : null
  const currentSurface = frame.findLast(surface => surface.visible)?.name ?? 'Opening'
  const inGrid = filmTime >= GRID_START_MS
  const inTransition = filmTime >= CURSOR_START_MS
  const inLogo = filmTime >= LOGO_START_MS
  const inHero = filmTime >= HERO_START_MS
  const inTitleTransition = !clickTransition && inTransition && !inHero
  let sceneName = covered
    ? 'Ready for next slide'
    : filmTime >= WIPE_START_MS
      ? 'Wiping to next slide'
      : inTransition
        ? `Selecting ${exitFrame.target}`
        : inGrid
          ? `${gridSurfaces.length} migrated surfaces`
          : filmTime >= SHUFFLE_START_MS
            ? shuffle
              ? 'Shuffling cards'
              : 'Gathering cards'
            : currentSurface
  if (inLogo) sceneName = logoFrame.visible ? 'Primer' : 'Complete'
  if (inTitleTransition) sceneName = 'Build your own layout'
  if (inHero) sceneName = HERO_SURFACE_NAME
  if (closingFrame.visible) sceneName = `Still ${closingFrame.word}`
  const scene = closingFrame.visible
    ? 'closing'
    : inHero
      ? 'spotlight'
      : inTitleTransition
        ? 'title'
        : inLogo
          ? 'logo'
          : inTransition
            ? 'transition'
            : inGrid
              ? 'grid'
              : 'montage'

  const measureClosingWords = useCallback(() => {
    if (!closingWordsRef.current) return
    const widths = Array.from(closingWordsRef.current.children, word => word.getBoundingClientRect().width)
    setWordWidths(previous =>
      previous.length === widths.length && previous.every((width, index) => width === widths[index])
        ? previous
        : widths,
    )
  }, [])
  useResizeObserver(measureClosingWords, filmRef, [fontsReady], fontsReady)

  const seek = useCallback((time: number) => {
    clockRef.current = time
    setElapsedMs(time)
  }, [])

  const exitRecording = useCallback(() => {
    setPlaying(false)
    setRecording(false)
    seek(Math.max(0, clockRef.current))
  }, [seek])

  useEffect(() => {
    let active = true
    async function waitForFonts() {
      await rootRef.current?.ownerDocument.fonts.ready
      if (active) {
        setFontsReady(true)
        measureClosingWords()
      }
    }
    void waitForFonts()
    return () => {
      active = false
    }
  }, [measureClosingWords])

  useEffect(() => {
    const ownerDocument = rootRef.current?.ownerDocument
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') exitRecording()
    }
    function onVisibilityChange() {
      if (ownerDocument?.hidden) exitRecording()
    }
    ownerDocument?.addEventListener('keydown', onKeyDown)
    ownerDocument?.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      ownerDocument?.removeEventListener('keydown', onKeyDown)
      ownerDocument?.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [exitRecording])

  useEffect(() => {
    if (!playing) return
    let previous = performance.now()
    let handle: number
    function tick(now: number) {
      // A frame timestamp can precede the effect that requested that frame.
      clockRef.current = Math.min(MIGRATION_DURATION_MS, clockRef.current + Math.max(0, now - previous))
      previous = Math.max(previous, now)
      setElapsedMs(clockRef.current)
      if (clockRef.current === MIGRATION_DURATION_MS) {
        setPlaying(false)
      } else {
        handle = requestAnimationFrame(tick)
      }
    }
    handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(handle)
  }, [playing])

  function startTake() {
    seek(-3_000)
    setRecording(true)
    setPlaying(true)
    rootRef.current?.focus()
  }

  function retryImages() {
    setLoaded([])
    setFailed([])
    setAttempt(value => value + 1)
  }

  function imageFailed(name: string) {
    setFailed(previous => (previous.includes(name) ? previous : [...previous, name]))
    exitRecording()
  }

  async function imageLoaded(image: HTMLImageElement, key: string, name: string) {
    try {
      await image.decode()
      if (image.isConnected) {
        setLoaded(previous => (previous.includes(key) ? previous : [...previous, key]))
      }
    } catch {
      if (image.isConnected) imageFailed(name)
    }
  }

  return (
    <div
      ref={rootRef}
      className={classes.Showcase}
      data-recording={recording}
      tabIndex={-1}
      role="region"
      aria-label="Page layout migration showcase"
    >
      <div className={classes.Controls} role="group" aria-label="Playback controls" hidden={recording}>
        <div className={classes.Toolbar}>
          <div>
            <h1 className={classes.Title}>Unified page layouts</h1>
            <p className={classes.Description}>
              5 scenes / {gridSurfaces.length} migrated surfaces / {BEATS_PER_MINUTE} BPM /{' '}
              {MIGRATION_DURATION_MS / 1_000} seconds
            </p>
          </div>
          <div className={classes.Buttons}>
            <Button
              disabled={!ready}
              onClick={() => {
                if (elapsedMs === MIGRATION_DURATION_MS) seek(0)
                setPlaying(value => !value)
              }}
            >
              {playing ? 'Pause' : elapsedMs === MIGRATION_DURATION_MS ? 'Replay' : 'Play'}
            </Button>
            <Button
              disabled={!ready}
              onClick={() => {
                seek(0)
                setPlaying(false)
              }}
            >
              Reset
            </Button>
            <Button variant="primary" disabled={!ready} onClick={startTake}>
              Start clean take
            </Button>
          </div>
        </div>
        <label className={classes.Scrubber}>
          <span>Playback position</span>
          <input
            aria-valuetext={`${(filmTime / 1_000).toFixed(1)} seconds: ${sceneName}`}
            type="range"
            min={0}
            max={MIGRATION_DURATION_MS}
            step={10}
            value={filmTime}
            disabled={!ready}
            onChange={event => {
              setPlaying(false)
              seek(event.currentTarget.valueAsNumber)
            }}
          />
          <span className={classes.Time}>
            {(filmTime / 1_000).toFixed(1)} / {(MIGRATION_DURATION_MS / 1_000).toFixed(1)}s
          </span>
        </label>
        <p className={classes.Description}>
          Shareable animation reference: all image assets are synthetic fixtures, not product screenshots. 16:9 canvas.
          Nine image cells show all 13 surfaces, with six labeled screenshot placeholders and plain text captions. Cards
          slide into place; the optional shuffle is off by default.{' '}
          {clickTransition
            ? 'The original decorative click and white wipe are enabled. The logo remains hidden during the white hold, then white slides off to the right.'
            : 'After the grid holds, it fades to white. "Build your own layout" fades in with black text and "layout" in Primer blue, then fades out before the Pull requests spotlight fades in. The original click and white wipe are disabled but can be restored in Controls.'}{' '}
          Pull requests is centered at 75% of the canvas width. A clean take hides controls, then counts down for three
          seconds. The closing slide cycles through accessible, performant, responsive, composable, and Primer every two
          beats, with half-beat word transitions. Escape exits and pauses.
          {reducedMotion ? ' Reduced motion is on: scene changes and the cursor appear without movement.' : ''}
        </p>
        {failed.length > 0 ? (
          <div role="alert" className={classes.Error}>
            Could not load: {failed.join(', ')}.<Button onClick={retryImages}>Retry images</Button>
          </div>
        ) : (
          <p role="status" className={classes.Description}>
            {ready ? 'Ready to record' : `Preparing images (${loaded.length}/${imageCount}) and fonts...`}
          </p>
        )}
      </div>
      <div className={classes.Stage}>
        <div
          ref={filmRef}
          className={classes.Film}
          role="group"
          aria-label={`Migration ${scene}: ${sceneName}`}
          aria-busy={!ready}
          data-covered={covered}
        >
          {frame.map(surface => (
            <figure
              key={`${surface.name}-${attempt}`}
              className={classes.Surface}
              data-surface={surface.name}
              data-active-surface={surface.activeSurface.name}
              data-visible={surface.visible}
              aria-label={
                surface.activeSurface.src
                  ? surface.activeSurface.name
                  : `${surface.activeSurface.name} (screenshot placeholder)`
              }
              aria-hidden={!surface.visible || covered}
              style={
                {
                  '--surface-width': `${surface.width}%`,
                  '--surface-x': `${(surface.x / surface.width) * 100}%`,
                  '--surface-y': `${(surface.y / surface.height) * 100}%`,
                  '--surface-opacity': surface.opacity,
                  '--surface-rotation': `${surface.rotation}deg`,
                  '--caption-opacity': surface.gridProgress,
                } as CSSProperties
              }
            >
              <div className={classes.SurfaceViewport}>
                {surface.slides.map(slide => (
                  <div
                    key={slide.name}
                    className={classes.SurfaceSlide}
                    data-slide={slide.name}
                    data-visible={slide.visible}
                    data-placeholder={slide.src === null}
                    aria-hidden={!slide.visible}
                    style={{'--slide-x': `${slide.x}%`} as CSSProperties}
                  >
                    {slide.src ? (
                      <img
                        className={classes.Screenshot}
                        src={slide.src}
                        alt=""
                        width={1345}
                        height={768}
                        draggable={false}
                        onLoad={event => {
                          void imageLoaded(event.currentTarget, `${surface.name}/${slide.name}`, slide.name)
                        }}
                        onError={() => imageFailed(slide.name)}
                      />
                    ) : (
                      <div className={classes.Placeholder}>Screenshot pending</div>
                    )}
                  </div>
                ))}
              </div>
              <figcaption className={classes.Caption} hidden={surface.gridProgress === 0 || surface.hero}>
                {surface.activeSurface.name}
              </figcaption>
            </figure>
          ))}
          <div
            className={classes.Cursor}
            aria-hidden="true"
            data-visible={clickTransition && exitFrame.cursor.visible}
            data-clicking={exitFrame.cursor.clicking}
            style={
              {
                '--cursor-x': `${exitFrame.cursor.x}%`,
                '--cursor-y': `${exitFrame.cursor.y}%`,
                '--cursor-opacity': exitFrame.cursor.opacity,
                '--cursor-scale': exitFrame.cursor.scale,
                '--click-opacity': exitFrame.cursor.clickOpacity,
                '--click-scale': exitFrame.cursor.clickScale,
              } as CSSProperties
            }
          >
            <svg viewBox="0 0 32 40" focusable="false" aria-hidden="true">
              <path d="M1 1v28l8-7 7 15 6-3-7-14h13Z" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
          </div>
          <div
            className={classes.Wipe}
            aria-hidden="true"
            data-visible={clickTransition}
            data-direction={inHero ? 'exit' : 'enter'}
            style={
              {
                '--wipe-x': `${exitFrame.wipeX}%`,
                '--wipe-edge-width': `${exitFrame.wipeEdgeWidth}%`,
              } as CSSProperties
            }
          />
          <div
            key={`logo-${attempt}`}
            className={classes.Logo}
            role="img"
            aria-label="Primer logo"
            aria-hidden={!clickTransition || !logoFrame.visible}
            data-visible={clickTransition && logoFrame.visible}
            style={
              {
                '--logo-x': `${logoFrame.x}%`,
                '--logo-rotation': `${logoFrame.rotation}deg`,
              } as CSSProperties
            }
          >
            <div className={classes.LogoSpin}>
              {logoFaces.map(face => (
                <img
                  key={face}
                  className={classes.LogoFace}
                  data-face={face}
                  src={primerLogoSrc}
                  alt=""
                  width={200}
                  height={200}
                  draggable={false}
                  onLoad={event => {
                    void imageLoaded(event.currentTarget, `Primer/${face}`, 'Primer logo')
                  }}
                  onError={() => imageFailed('Primer logo')}
                />
              ))}
            </div>
          </div>
          <div
            className={classes.TitleTransition}
            data-visible={!clickTransition && titleFrame.visible}
            aria-hidden={clickTransition || !titleFrame.textVisible}
            style={
              {
                '--title-background-opacity': titleFrame.backgroundOpacity,
                '--title-text-opacity': titleFrame.textOpacity,
              } as CSSProperties
            }
          >
            <h2 className={classes.LayoutTitle} data-visible={titleFrame.textVisible}>
              Build your own <span className={classes.TitleAccent}>layout</span>
            </h2>
          </div>
          <div className={classes.Closing} data-visible={closingFrame.visible} aria-hidden={!closingFrame.visible}>
            <h2 className={classes.ClosingText} aria-label={`Still ${closingFrame.word}`}>
              <span aria-hidden="true">Still</span>
              <span
                ref={closingWordsRef}
                className={classes.ClosingWords}
                aria-hidden="true"
                style={wordWidths.length ? ({'--closing-width': `${closingWidth}px`} as CSSProperties) : undefined}
              >
                {closingFrame.words.map(word => (
                  <span
                    key={word.word}
                    className={classes.ClosingWord}
                    data-visible={word.visible}
                    style={{'--word-y': `${word.y}%`, '--word-opacity': word.opacity} as CSSProperties}
                  >
                    {word.word === 'Primer.' ? <strong>{word.word}</strong> : word.word}
                  </span>
                ))}
              </span>
            </h2>
          </div>
          {countdown !== null && (
            <div className={classes.Countdown} role="status" aria-label={`Recording starts in ${countdown}`}>
              {countdown}
            </div>
          )}
        </div>
      </div>
      <Button className={classes.Exit} hidden={!recording} onClick={exitRecording}>
        Exit recording
      </Button>
    </div>
  )
}
