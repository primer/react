import {page, userEvent} from 'vitest/browser'
import {render} from '@testing-library/react'
import Checkbox from '../Checkbox'
import CheckboxGroup from '.'
import FormControl from '../FormControl'
import TextInput from '../TextInput'
import {describe, expect, it, vi, beforeAll, afterAll} from 'vitest'
import {asSlot} from '../utils/as-slot'
import {implementsClassName} from '../utils/testing'
import classes from '../internal/components/CheckboxOrRadioGroup/CheckboxOrRadioGroup.module.css'

describe('CheckboxGroup', () => {
  implementsClassName(
    props => (
      <CheckboxGroup {...props}>
        <CheckboxGroup.Label>Choices</CheckboxGroup.Label>
      </CheckboxGroup>
    ),
    classes.GroupFieldset,
  )
  implementsClassName(CheckboxGroup.Caption, classes.CheckboxOrRadioGroupCaption)
  implementsClassName(CheckboxGroup.Label, classes.RadioGroupLabel)
  const mockWarningFn = vi.fn()

  beforeAll(() => {
    vi.spyOn(console, 'warn').mockImplementation(mockWarningFn)
  })

  afterAll(() => {
    vi.restoreAllMocks()
  })

  it('renders data-component attribute', async () => {
    render(
      <CheckboxGroup>
        <CheckboxGroup.Label>Choices</CheckboxGroup.Label>
        <FormControl>
          <Checkbox value="one" />
          <FormControl.Label>Choice one</FormControl.Label>
        </FormControl>
      </CheckboxGroup>,
    )

    await expect.element(page.getByRole('group')).toHaveAttribute('data-component', 'CheckboxGroup')
  })

  it('renders data-component attributes for subcomponents', async () => {
    const {container} = render(
      <CheckboxGroup>
        <CheckboxGroup.Label>Choices</CheckboxGroup.Label>
        <CheckboxGroup.Caption>Help text</CheckboxGroup.Caption>
        <CheckboxGroup.Validation variant="error">Error text</CheckboxGroup.Validation>

        <FormControl>
          <Checkbox value="one" />
          <FormControl.Label>Choice one</FormControl.Label>
        </FormControl>
      </CheckboxGroup>,
    )

    await expect
      .element(container.querySelector<HTMLElement>('[data-component="CheckboxGroup.Label"]'))
      .toBeInTheDocument()
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="CheckboxGroup.Caption"]'))
      .toBeInTheDocument()
    await expect
      .element(container.querySelector<HTMLElement>('[data-component="CheckboxGroup.Validation"]'))
      .toBeInTheDocument()
  })

  it.each(['legend', 'external label'])('exposes each visible choice as a list item with a %s', async labelType => {
    const externalLabel = labelType === 'external label'
    const groupName = externalLabel ? 'Notification channels' : 'Contact preferences'

    render(
      <>
        {externalLabel && <h2 id="notification-channels">{groupName}</h2>}
        <CheckboxGroup aria-labelledby={externalLabel ? 'notification-channels' : undefined}>
          {!externalLabel && <CheckboxGroup.Label>{groupName}</CheckboxGroup.Label>}
          {externalLabel && <CheckboxGroup.Caption>Select all that apply.</CheckboxGroup.Caption>}
          <>
            <FormControl>
              <Checkbox value="email" />
              <FormControl.Label>Email updates</FormControl.Label>
            </FormControl>
            <FormControl style={{display: 'none'}}>
              <Checkbox value="voice" />
              <FormControl.Label>Phone calls</FormControl.Label>
            </FormControl>
            <FormControl>
              <Checkbox value="sms" />
              <FormControl.Label>Text messages</FormControl.Label>
            </FormControl>
          </>
        </CheckboxGroup>
      </>,
    )

    const group = page.getByRole('group', {name: groupName, exact: true})
    if (externalLabel) {
      await expect.element(group).toHaveAccessibleDescription('Select all that apply.')
    }

    const items = group.getByRole('list').getByRole('listitem')
    expect(items.elements()).toHaveLength(2)
    await expect.element(items.nth(0).getByRole('checkbox', {name: 'Email updates', exact: true})).toBeVisible()
    await expect.element(items.nth(1).getByRole('checkbox', {name: 'Text messages', exact: true})).toBeVisible()
  })

  it('exposes custom checkbox FormControls as list items in both layouts', async () => {
    function CustomCheckbox({id}: {id: string}) {
      return <input id={id} type="checkbox" />
    }

    render(
      <CheckboxGroup>
        <CheckboxGroup.Label>Contact preferences</CheckboxGroup.Label>
        <FormControl layout="horizontal">
          <CustomCheckbox id="custom-email" />
          <FormControl.Label htmlFor="custom-email">Email updates</FormControl.Label>
        </FormControl>
        <FormControl>
          <CustomCheckbox id="custom-sms" />
          <FormControl.Label htmlFor="custom-sms">Text messages</FormControl.Label>
        </FormControl>
      </CheckboxGroup>,
    )

    const group = page.getByRole('group', {name: 'Contact preferences', exact: true})
    const items = group.getByRole('list').getByRole('listitem')
    expect(items.elements()).toHaveLength(2)
    await expect.element(items.nth(0).getByRole('checkbox', {name: 'Email updates', exact: true})).toBeVisible()
    await expect.element(items.nth(1).getByRole('checkbox', {name: 'Text messages', exact: true})).toBeVisible()
  })

  it('keeps wrapped options and supplementary content in the named group without list roles', async () => {
    render(
      <CheckboxGroup>
        <CheckboxGroup.Label>Languages</CheckboxGroup.Label>
        <div>
          <FormControl>
            <Checkbox value="swift" />
            <FormControl.Label>Swift</FormControl.Label>
          </FormControl>
        </div>
        <span>Swift requires a macOS runner.</span>
      </CheckboxGroup>,
    )

    const group = page.getByRole('group', {name: 'Languages', exact: true})
    await expect.element(group.getByRole('checkbox', {name: 'Swift', exact: true})).toBeVisible()
    await expect.element(group.getByText('Swift requires a macOS runner.')).toBeVisible()
    expect(group.getByRole('list').elements()).toHaveLength(0)
    expect(group.getByRole('listitem').elements()).toHaveLength(0)
  })

  it('keeps wrapped options in the externally named group without list roles', async () => {
    const RuleRow = asSlot(function RuleRow() {
      return (
        <div>
          <FormControl>
            <Checkbox value="linear-history" />
            <FormControl.Label>Require linear history</FormControl.Label>
          </FormControl>
        </div>
      )
    }, FormControl)

    render(
      <>
        <h2 id="branch-protections">Branch protections</h2>
        <CheckboxGroup aria-labelledby="branch-protections">
          <RuleRow />
        </CheckboxGroup>
      </>,
    )

    const group = page.getByRole('group', {name: 'Branch protections', exact: true})
    await expect.element(group.getByRole('checkbox', {name: 'Require linear history', exact: true})).toBeVisible()
    expect(group.getByRole('list').elements()).toHaveLength(0)
    expect(group.getByRole('listitem').elements()).toHaveLength(0)
  })

  it('preserves selection and focus when help text changes the list composition', async () => {
    function Preferences({showHelp}: {showHelp: boolean}) {
      return (
        <>
          <h2 id="notifications">Notifications</h2>
          <CheckboxGroup aria-labelledby="notifications">
            <FormControl>
              <Checkbox value="email" />
              <FormControl.Label>Email updates</FormControl.Label>
            </FormControl>
            {showHelp && <span>You can unsubscribe at any time.</span>}
          </CheckboxGroup>
        </>
      )
    }

    const {rerender} = render(<Preferences showHelp={false} />)
    const group = page.getByRole('group', {name: 'Notifications', exact: true})
    const checkbox = group.getByRole('checkbox', {name: 'Email updates', exact: true})
    expect(group.getByRole('listitem').elements()).toHaveLength(1)
    await userEvent.click(checkbox)

    rerender(<Preferences showHelp />)

    expect(checkbox.element()).toBeChecked()
    expect(checkbox.element()).toHaveFocus()
    expect(group.getByRole('list').elements()).toHaveLength(0)
    expect(group.getByRole('listitem').elements()).toHaveLength(0)
  })

  it('does not expose a nested form control as a separate list item', async () => {
    function CustomContactOption() {
      return (
        <>
          <input id="custom-contact" type="checkbox" />
          <FormControl>
            <FormControl.Label>Contact details</FormControl.Label>
            <TextInput />
          </FormControl>
        </>
      )
    }

    render(
      <CheckboxGroup>
        <CheckboxGroup.Label>Contact preferences</CheckboxGroup.Label>
        <FormControl>
          <FormControl.Label htmlFor="custom-contact">Use another contact method</FormControl.Label>
          <CustomContactOption />
        </FormControl>
      </CheckboxGroup>,
    )

    const group = page.getByRole('group', {name: 'Contact preferences', exact: true})
    const items = group.getByRole('list').getByRole('listitem')
    expect(items.elements()).toHaveLength(1)
    const item = items.nth(0)
    await expect.element(item.getByRole('checkbox', {name: 'Use another contact method', exact: true})).toBeVisible()
    await expect.element(item.getByRole('textbox', {name: 'Contact details', exact: true})).toBeVisible()
  })

  it('renders a disabled group of inputs', async () => {
    render(
      <CheckboxGroup disabled>
        <CheckboxGroup.Label>Choices</CheckboxGroup.Label>
        <FormControl>
          <Checkbox value="one" />
          <FormControl.Label>Choice one</FormControl.Label>
        </FormControl>
        <FormControl>
          <Checkbox value="two" />
          <FormControl.Label>Choice two</FormControl.Label>
        </FormControl>
        <FormControl>
          <Checkbox value="three" />
          <FormControl.Label>Choice three</FormControl.Label>
        </FormControl>
      </CheckboxGroup>,
    )
    const checkboxInputs = page.getByRole('checkbox').all()
    const fieldset = page.getByRole('group')

    for (const checkboxInput of checkboxInputs) {
      await expect.element(checkboxInput).toBeDisabled()
    }

    await expect.element(fieldset).toBeDisabled()
  })

  it('renders a required group of inputs', async () => {
    render(
      <CheckboxGroup required>
        <CheckboxGroup.Label>Choices</CheckboxGroup.Label>
        <FormControl>
          <Checkbox value="one" />
          <FormControl.Label>Choice one</FormControl.Label>
        </FormControl>
        <FormControl>
          <Checkbox value="two" />
          <FormControl.Label>Choice two</FormControl.Label>
        </FormControl>
        <FormControl>
          <Checkbox value="three" />
          <FormControl.Label>Choice three</FormControl.Label>
        </FormControl>
      </CheckboxGroup>,
    )
    const requiredIndicator = page.getByTitle('required field')

    await expect.element(requiredIndicator).toBeInTheDocument()
  })

  it('calls onChange handlers passed to CheckboxGroup and Checkbox', async () => {
    const handleParentChange = vi.fn()
    const handleCheckboxChange = vi.fn()
    render(
      <CheckboxGroup onChange={handleParentChange}>
        <CheckboxGroup.Label>Choices</CheckboxGroup.Label>
        <FormControl>
          <Checkbox value="one" onChange={handleCheckboxChange} />
          <FormControl.Label>Choice one</FormControl.Label>
        </FormControl>
        <FormControl>
          <Checkbox value="two" />
          <FormControl.Label>Choice two</FormControl.Label>
        </FormControl>
        <FormControl>
          <Checkbox value="three" />
          <FormControl.Label>Choice three</FormControl.Label>
        </FormControl>
      </CheckboxGroup>,
    )
    const checkbox = page.getByLabelText('Choice one')

    expect(handleParentChange).not.toHaveBeenCalled()
    expect(handleCheckboxChange).not.toHaveBeenCalled()
    await userEvent.click(checkbox)
    expect(handleParentChange).toHaveBeenCalled()
    expect(handleCheckboxChange).toHaveBeenCalled()
  })

  it('calls onChange handler on CheckboxGroup with selected values', async () => {
    const handleParentChange = vi.fn()
    render(
      <CheckboxGroup onChange={handleParentChange}>
        <CheckboxGroup.Label>Choices</CheckboxGroup.Label>
        <FormControl>
          <Checkbox value="one" />
          <FormControl.Label>Choice one</FormControl.Label>
        </FormControl>
        <FormControl>
          <Checkbox value="two" defaultChecked />
          <FormControl.Label>Choice two</FormControl.Label>
        </FormControl>
        <FormControl>
          <Checkbox value="three" />
          <FormControl.Label>Choice three</FormControl.Label>
        </FormControl>
      </CheckboxGroup>,
    )

    const checkbox = page.getByLabelText('Choice one')

    expect(handleParentChange).not.toHaveBeenCalled()
    await userEvent.click(checkbox)
    expect(handleParentChange).toHaveBeenCalledWith(
      ['two', 'one'],
      expect.objectContaining({
        target: expect.objectContaining({
          value: 'one',
        }),
      }),
    )
    await userEvent.click(checkbox)
    expect(handleParentChange).toHaveBeenCalledWith(
      ['two'],
      expect.objectContaining({
        target: expect.objectContaining({
          value: 'one',
        }),
      }),
    )
  })
})
