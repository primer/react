---
'@primer/react': minor
---

Dialog: `Dialog` and `Dialog.CloseButton` forward HTML attributes, and `Dialog.CloseButton` forwards its ref. `Dialog` adds a consumer `aria-describedby` to its description, and only references its subtitle when one can render. A `Dialog` with no tabbable content now receives focus itself. `Dialog.Header`, `Dialog.Title`, `Dialog.Subtitle`, `Dialog.Body`, `Dialog.Footer`, and `Dialog.CloseButton` support `as` and `render`.
