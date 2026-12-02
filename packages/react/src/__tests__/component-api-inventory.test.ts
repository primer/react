import {expect, it} from 'vitest'
import {buildInventory} from './component-api-inventory'

// The component API grader reads this inventory from the Vitest JSON report.
it('records the public components and their parts', ({task}) => {
  const inventory = buildInventory()
  expect(inventory.Button.entries).toContain('main')
  expect(inventory.ActionMenu.parts.map(part => part.name)).toContain('Overlay')
  expect(inventory.Dialog.alternates?.deprecated).toBeDefined()
  task.meta.componentApiInventory = inventory
})
