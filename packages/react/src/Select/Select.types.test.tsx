import React, {createRef} from 'react'
import Select, {type SelectProps} from '../Select'

type CustomSelectHandle = {focusFirstOption: () => void}
const CustomSelect = React.forwardRef<CustomSelectHandle, React.ComponentPropsWithoutRef<'select'>>((props, _ref) => (
  <select {...props} />
))

export function shouldInferNativeSelectByDefault() {
  return (
    <Select
      ref={createRef<HTMLSelectElement>()}
      size="large"
      onChange={(event: React.ChangeEvent<HTMLSelectElement>) => event.target.value}
    />
  )
}

export function shouldUseTheAsComponentRef() {
  return <Select as={CustomSelect} ref={createRef<CustomSelectHandle>()} />
}

export function shouldRejectAnIncompatibleRef() {
  // @ts-expect-error a div ref is not a select ref
  return <Select ref={createRef<HTMLDivElement>()} />
}

export function shouldAcceptSpreadSelectProps(props: SelectProps) {
  return <Select {...props} />
}

export function shouldRejectANativeSelectRefForACustomComponent() {
  // @ts-expect-error the ref receives the custom component's handle, not a select
  return <Select as={CustomSelect} ref={createRef<HTMLSelectElement>()} />
}

export function shouldRejectFunctionClassNameFromCustomAs() {
  const RouterSelect: React.FC<{className?: string | ((state: {isActive: boolean}) => string)}> = () => null
  // @ts-expect-error className styles the wrapper and must be a string
  return <Select as={RouterSelect} className={({isActive}) => (isActive ? 'active' : '')} />
}

export function shouldCheckRefsWhenSpreadingAs() {
  // @ts-expect-error the ref receives the custom component's handle, not a select
  return <Select {...{as: CustomSelect, ref: createRef<HTMLSelectElement>()}} />
}
