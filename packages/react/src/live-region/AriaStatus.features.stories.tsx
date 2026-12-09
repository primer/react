import preview from '../../.storybook/preview'
import {useEffect, useState} from 'react'
import {AriaStatus} from './AriaStatus'
import {VisuallyHidden} from '../VisuallyHidden'

const meta = preview.meta({
  title: 'Components/AriaStatus/Features',
  component: AriaStatus,
})

export const VisuallyHiddenStory = meta.story({
  name: 'VisuallyHidden',
  render: () => {
    return (
      <>
        <p>This is an example</p>
        <VisuallyHidden>
          <AriaStatus>A visually hidden message</AriaStatus>
        </VisuallyHidden>
      </>
    )
  },
})

export const WithDelay = meta.story(() => {
  const [message, setMessage] = useState('Default message')

  useEffect(() => {
    const interval = setInterval(() => {
      setMessage(`Last updated at ${new Date().toLocaleTimeString()}`)
    }, 5000)
    return () => {
      clearInterval(interval)
    }
  }, [])

  return <AriaStatus delayMs={1000}>{message}</AriaStatus>
})
