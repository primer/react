import preview from '../../.storybook/preview'
import {useState} from 'react'
import type {ComponentProps} from '../utils/types'
import Pagination from './Pagination'

const meta = preview.type<{args: ComponentProps<typeof Pagination>}>().meta({
  title: 'Components/Pagination',
  component: Pagination,
})

const parseShowPagesArg = (value: boolean | string) => {
  if (typeof value === 'boolean') {
    return value
  }

  if (value === 'hide at narrow') {
    return {narrow: false}
  }

  if (value === 'hide at regular') {
    return {regular: false}
  }

  if (value === 'hide at wide') {
    return {wide: false}
  }
}

export const Default = meta.story(() => {
  const [page, setPage] = useState(2)

  return (
    <Pagination
      pageCount={15}
      currentPage={page}
      onPageChange={(e, n) => {
        e.preventDefault()
        setPage(n)
      }}
      showPages={{narrow: false}}
    />
  )
})

export const Playground = meta.story({
  render: ({showPages, ...args}) => {
    return (
      <Pagination
        onPageChange={e => e.preventDefault()}
        showPages={parseShowPagesArg(showPages as boolean | string)}
        {...args}
      />
    )
  },
  args: {
    currentPage: 5,
    marginPageCount: 1,
    pageCount: 15,
    showPages: true,
    surroundingPageCount: 2,
  },
  argTypes: {
    showPages: {
      control: {
        type: 'radio',
      },
      options: [true, false, 'hide at narrow', 'hide at regular', 'hide at wide'],
    },
    hrefBuilder: {
      control: false,
      table: {
        disable: true,
      },
    },
    onPageChange: {
      control: false,
      table: {
        disable: true,
      },
    },
  },
})
