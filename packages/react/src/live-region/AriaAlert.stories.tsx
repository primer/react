import preview from '../../.storybook/preview'
import {useEffect, useState} from 'react'
import {AriaAlert} from './AriaAlert'

const meta = preview.meta({
  title: 'Components/AriaAlert',
  component: AriaAlert,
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

  return <AriaAlert>{message}</AriaAlert>
})

export const Playground = meta.story({
  argTypes: {
    announceOnShow: {
      control: 'boolean',
    },
  },
  render: args => {
    return <AriaAlert {...args}>Example message</AriaAlert>
  },
})
