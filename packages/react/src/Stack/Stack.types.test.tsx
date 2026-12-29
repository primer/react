import {Stack} from '../Stack'

export function shouldAcceptStackItemProps() {
  return (
    <Stack>
      <Stack.Item grow shrink={false} />
      <Stack.Item grow={{narrow: true, regular: false}} />
    </Stack>
  )
}

export function shouldRejectInvalidStackItemProps() {
  return (
    <Stack>
      {/* @ts-expect-error grow only accepts boolean or responsive boolean values */}
      <Stack.Item grow="yes" />
    </Stack>
  )
}
