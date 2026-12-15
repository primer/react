import {PublicComponent, type PublicComponentProps} from '../PublicComponent/PublicComponent'

export function Wrapper(props: {extra?: boolean} & PublicComponentProps) {
  return <PublicComponent {...props} />
}
