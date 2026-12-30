// The focus-visible polyfill registers document listeners that read `event.target.nodeName`.
// Some environments invoke them with an event that has no target, which throws.
// While the polyfill loads, wrap listeners registered on `document` so such events are ignored.
type Listener = EventListenerOrEventListenerObject | null

const wrappers = new WeakMap<object, EventListener>()
let originals: {add: Document['addEventListener']; remove: Document['removeEventListener']} | undefined

function wrap(listener: Listener): Listener {
  if (typeof listener !== 'function') return listener
  let wrapped = wrappers.get(listener)
  if (!wrapped) {
    wrapped = function (this: unknown, event: Event | undefined) {
      if (event?.target == null) return
      return listener.call(this, event as Event)
    }
    wrappers.set(listener, wrapped)
  }
  return wrapped
}

export function installGuard(doc: Document = document) {
  if (originals) return
  const add = doc.addEventListener
  const remove = doc.removeEventListener
  originals = {add, remove}
  doc.addEventListener = function (type: string, listener: Listener, options?: boolean | AddEventListenerOptions) {
    return add.call(this, type, wrap(listener), options)
  } as Document['addEventListener']
  doc.removeEventListener = function (type: string, listener: Listener, options?: boolean | EventListenerOptions) {
    return remove.call(this, type, wrap(listener), options)
  } as Document['removeEventListener']
}

export function uninstallGuard(doc: Document = document) {
  if (!originals) return
  doc.addEventListener = originals.add
  doc.removeEventListener = originals.remove
  originals = undefined
}
