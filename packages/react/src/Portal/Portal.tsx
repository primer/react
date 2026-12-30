import React, {useContext} from 'react'
import {createPortal} from 'react-dom'
import useLayoutEffect from '../utils/useIsomorphicLayoutEffect'
import {useIsClientRender} from '../internal/hooks/useIsClientRender'
import {AppearanceContext} from '../internal/AppearanceContext'
import {PortalContext} from './PortalContext'
import {DEFAULT_PORTAL_CONTAINER_NAME, ensureDefaultPortal, getPortalRoot} from './portalRoot'

export interface PortalProps {
  /**
   * Called when this portal is added to the DOM
   */
  onMount?: () => void

  /**
   * Renders the portal children into the container registered with the given name (see `registerPortalRoot`). If omitted, children are rendered into the default portal root.
   */
  containerName?: string
}

/**
 * Creates a React Portal, placing all children in a separate physical DOM root node.
 * @see https://reactjs.org/docs/portals.html
 */
export const Portal: React.FC<React.PropsWithChildren<PortalProps>> = ({
  children,
  onMount,
  containerName: _containerName,
}) => {
  const {portalContainerName} = useContext(PortalContext)
  const appearance = useContext(AppearanceContext)
  // React's server renderer throws on a portal, and portaled content is never part
  // of the server markup. Client-only renders still mount the children in the same
  // commit as the `Portal`, so refs into them are set when the parent's layout
  // effects run.
  const isClientRender = useIsClientRender()

  // `onMount` is read from a ref so that it is not part of the effect below's
  // dependencies. Depending on it directly would detach and re-attach the portal
  // — unmounting and remounting every portaled DOM node — whenever a consumer
  // passes an inline callback.
  const onMountRef = React.useRef(onMount)
  useLayoutEffect(() => {
    onMountRef.current = onMount
  })

  // The host element is created once per `Portal` instance. A lazy state initializer
  // is used instead of an effect so that the portal, and its children, mount in the
  // same commit as the `Portal` itself. `document` is not available while server
  // rendering, where the element is never needed because nothing is rendered.
  const [element] = React.useState<HTMLDivElement | null>(() => {
    if (typeof document === 'undefined') return null

    const div = document.createElement('div')
    div.setAttribute('data-component', 'Portal')
    // Portaled content should get their own stacking context so they don't interfere
    // with each other in unexpected ways. One should never find themselves tempted
    // to change the zIndex to a value other than "1".
    div.style.position = 'relative'
    div.style.zIndex = '1'
    return div
  })

  // Update the individual host without detaching its children or affecting sibling portals.
  useLayoutEffect(() => {
    if (!element) return
    if (appearance) {
      element.setAttribute('data-appearance', appearance)
    } else {
      element.removeAttribute('data-appearance')
    }
  }, [element, appearance])

  useLayoutEffect(() => {
    if (!element || !isClientRender) return

    let containerName = _containerName ?? portalContainerName
    if (containerName === undefined) {
      containerName = DEFAULT_PORTAL_CONTAINER_NAME
      ensureDefaultPortal()
    }
    const parentElement = getPortalRoot(containerName)

    if (!parentElement) {
      throw new Error(
        `Portal container '${containerName}' is not yet registered. Container must be registered with registerPortalRoot before use.`,
      )
    }
    parentElement.appendChild(element)
    onMountRef.current?.()

    return () => {
      parentElement.removeChild(element)
    }
  }, [element, isClientRender, _containerName, portalContainerName])

  return element && isClientRender ? createPortal(children, element) : null
}
