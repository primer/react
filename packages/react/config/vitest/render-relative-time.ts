import {createElement} from 'react'
import {renderToString} from 'react-dom/server'
import RelativeTime, {type RelativeTimeProps} from '../../src/RelativeTime'

export type HydrationProps = Pick<RelativeTimeProps, 'datetime' | 'format' | 'absoluteFormat'>

export function renderRelativeTime(props: HydrationProps) {
  return renderToString(createElement(RelativeTime, props))
}

declare module 'vitest/browser' {
  interface BrowserCommands {
    renderRelativeTime: (props: HydrationProps) => Promise<string>
  }
}
