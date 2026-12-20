import classes from './fixture.module.css'

classes.Root
classes.Nested
// @ts-expect-error CSS modules do not export global selectors
classes.External
// @ts-expect-error CSS modules do not export missing class names
classes.Missing
