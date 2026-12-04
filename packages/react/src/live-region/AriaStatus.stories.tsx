import preview from '../../.storybook/preview'
import {useEffect, useState} from 'react'
import {AriaStatus} from './AriaStatus'

const meta = preview.meta({
  title: 'Components/AriaStatus',
  component: AriaStatus,
})

export const Default = meta.story(() => {
  const [message, setMessage] = useState('Default message')

  useEffect(() => {
    const interval = setInterval(() => {
      setMessage(`Last updated at ${new Date().toLocaleTimeString()}`)
    }, 5000)
    return () => {
      clearInterval(interval)
    }
  }, [])

  return <AriaStatus>{message}</AriaStatus>
})

export const Playground = meta.story({
  argTypes: {
    announceOnShow: {
      control: 'boolean',
    },
    hidden: {
      control: 'boolean',
    },
    delayMs: {
      control: 'number',
    },
  },
  render: args => {
    return <AriaStatus {...args}>Example message</AriaStatus>
  },
})
