import type React from 'react'
import {Banner, type BannerProps} from '.'

export function shouldAcceptReactNodeTitles() {
  const title: React.ReactNode = <span>Important update</span>
  const props: BannerProps = {title}
  return <Banner {...props} />
}

export function shouldAcceptNativeSectionProps() {
  return <Banner title="Important update" id="notice" aria-label="Notice" className="notice" tabIndex={0} />
}

export function shouldRejectInvalidTitles() {
  // @ts-expect-error plain objects are not React nodes
  return <Banner title={{message: 'Important update'}} />
}
