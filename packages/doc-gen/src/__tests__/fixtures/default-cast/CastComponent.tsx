import type React from 'react'

type WithMarker<T> = T & {marker?: symbol}

function CastComponent(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} />
}

export default CastComponent as WithMarker<typeof CastComponent>
