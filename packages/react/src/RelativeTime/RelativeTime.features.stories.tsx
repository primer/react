import preview from '../../.storybook/preview'
import type React from 'react'
import RelativeTime, {type RelativeTimeProps} from './RelativeTime'

type RelativeTimeStoryArgs = {
  children?: React.ReactNode
  date?: Date | number
  datetime?: RelativeTimeProps['datetime']
  second?: '' | RelativeTimeProps['second']
  minute?: '' | RelativeTimeProps['minute']
  hour?: '' | RelativeTimeProps['hour']
  weekday?: '' | RelativeTimeProps['weekday']
  day?: '' | RelativeTimeProps['day']
  month?: '' | RelativeTimeProps['month']
  year?: '' | RelativeTimeProps['year']
  timeZoneName?: '' | RelativeTimeProps['timeZoneName']
  format?: RelativeTimeProps['format']
  tense?: RelativeTimeProps['tense']
  noTitle?: RelativeTimeProps['noTitle']
}

function RelativeTimeStoryComponent({
  date,
  second,
  minute,
  hour,
  weekday,
  day,
  month,
  year,
  timeZoneName,
  ...props
}: RelativeTimeStoryArgs) {
  return (
    <RelativeTime
      {...props}
      date={new Date(date ?? 0)}
      second={second === '' ? undefined : second}
      minute={minute === '' ? undefined : minute}
      hour={hour === '' ? undefined : hour}
      weekday={weekday === '' ? undefined : weekday}
      day={day === '' ? undefined : day}
      month={month === '' ? undefined : month}
      year={year === '' ? undefined : year}
      timeZoneName={timeZoneName === '' ? undefined : timeZoneName}
    />
  )
}

const meta = preview.type<{args: RelativeTimeStoryArgs}>().meta({
  title: 'Components/RelativeTime/Features',
  component: RelativeTimeStoryComponent,
  parameters: {
    layout: 'fullscreen',
    controls: {
      // StoryBook infers from type info of the component which includes CE Lifecycle,
      // SX props, and methods we want to otherwise ignore
      exclude: /^(getFormatted.*|datetime|as|theme|forwardedAs|.*Callback|update)$/g,
    },
  },
  args: {
    date: new Date('2020-01-01T00:00:00Z'),
    second: '',
    minute: '',
    hour: '',
    weekday: '',
    day: 'numeric',
    month: 'short',
    year: '',
    timeZoneName: '',
  },
  argTypes: {
    hour: {
      type: {
        name: 'enum',
        value: ['', 'numeric', '2-digit'],
      },
      control: {
        type: 'select',
        labels: {
          '': '(None)',
        },
      },
    },
    minute: {
      type: {
        name: 'enum',
        value: ['', 'numeric', '2-digit'],
      },
      control: {
        type: 'select',
        labels: {
          '': '(None)',
        },
      },
    },
    second: {
      type: {
        name: 'enum',
        value: ['', 'numeric', '2-digit'],
      },
      control: {
        type: 'select',
        labels: {
          '': '(None)',
        },
      },
    },
    weekday: {
      type: {
        name: 'enum',
        value: ['', 'short', 'long', 'narrow'],
      },
      control: {
        type: 'select',
        labels: {
          '': '(None)',
        },
      },
    },
    day: {
      type: {
        name: 'enum',
        value: ['', 'numeric', '2-digit'],
      },
      control: {
        type: 'select',
        labels: {
          '': '(None)',
        },
      },
    },
    month: {
      type: {
        name: 'enum',
        value: ['', 'numeric', '2-digit', 'long', 'short', 'narrow'],
      },
      control: {
        type: 'select',
        labels: {
          '': '(None)',
        },
      },
    },
    year: {
      type: {
        name: 'enum',
        value: ['', 'numeric', '2-digit'],
      },
      control: {
        type: 'select',
        labels: {
          '': '(None)',
        },
      },
    },
    timeZoneName: {
      type: {
        name: 'enum',
        value: ['', 'long', 'short', 'longOffset', 'shortOffset', 'longGeneric', 'shortGeneric'],
      },
      control: {
        type: 'select',
        labels: {
          '': '(None)',
        },
      },
    },
    date: {
      control: 'date',
    },
    format: {
      control: 'text',
    },
  },
})
type Story = ReturnType<typeof meta.story>

export const MicroFormat: Story = meta.story({
  render: args => {
    const {date, ...rest} = args
    return <RelativeTimeStoryComponent noTitle={true} {...rest} date={date} format="micro" />
  },
  args: {tense: 'past'},
  argTypes: {format: {control: false}},
})

export const RecentTime: Story = meta.story({
  render: args => {
    const {...rest} = args
    return <RelativeTimeStoryComponent noTitle={true} {...rest} date={new Date()} />
  },
  argTypes: {date: {control: false}},
})

export const CountDownTimer: Story = meta.story({
  render: args => {
    const {...rest} = args
    return <RelativeTimeStoryComponent noTitle={true} {...rest} />
  },
  args: {
    date: new Date('2038-01-19T03:14:08Z'),
    format: 'elapsed',
    day: '',
    month: '',
  },
  argTypes: {date: {control: false}, format: {control: false}},
})

export const CompactAbsoluteFormat: Story = meta.story({
  render: () => {
    const today = new Date()

    return (
      <dl>
        <dt>Compact today</dt>
        <dd>
          <RelativeTime date={today} format="datetime" absoluteFormat="compact" />
        </dd>
        <dt>Compact on another day</dt>
        <dd>
          <RelativeTime datetime="2020-01-01T00:00:00Z" format="datetime" absoluteFormat="compact" />
        </dd>
        <dt>Standard absolute time today</dt>
        <dd>
          <RelativeTime date={today} format="datetime" hour="numeric" minute="2-digit" timeZoneName="short" />
        </dd>
      </dl>
    )
  },
  parameters: {controls: {disable: true}},
})
