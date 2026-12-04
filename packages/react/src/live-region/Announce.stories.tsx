import preview from '../../.storybook/preview'
import {useEffect, useState} from 'react'
import {Announce} from './Announce'

const meta = preview.meta({
  title: 'Experimental/Components/Announce',
  component: Announce,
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

  return <Announce>{message}</Announce>
})

export const Playground = meta.story({
  render: args => {
    return <Announce {...args}>Example message</Announce>
  },
})
