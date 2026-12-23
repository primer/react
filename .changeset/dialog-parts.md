---
'@primer/react': minor
---

Dialog: Add experimental `Dialog.Root`, `Dialog.Trigger`, `Dialog.Popup`, `Dialog.ContextArea`, `Dialog.LeadingAction`, `Dialog.Navigation`, `Dialog.Description`, `Dialog.Actions`, and `Dialog.Close` parts and the `DialogPolymorphicProps` type to `@primer/react/experimental` for composing custom dialogs. `Dialog.Header`, `Dialog.Title`, `Dialog.Body`, and `Dialog.Footer` work in both the composed and configured Dialog. `Dialog.Body` takes a `padding` prop, and `Dialog.Close` takes `closeOnFirstEscape` so a tooltip on it can handle the first Escape.
