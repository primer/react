import {describe, expect, it} from 'vitest'
import StateLabel from '../StateLabel'
import {render as HTMLRender} from '@testing-library/react'
import {page} from 'vitest/browser'
import {implementsClassName} from '../../utils/testing'
import classes from '../StateLabel.module.css'

describe('StateLabel', () => {
  implementsClassName(props => <StateLabel {...props} status="issueOpened" />, classes.StateLabel)

  it('renders data-component attribute', async () => {
    const {container} = HTMLRender(<StateLabel status="issueOpened" />)
    await expect
      .element(container.querySelector<HTMLElement>(':first-child'))
      .toHaveAttribute('data-component', 'StateLabel')
  })

  it.each([
    {status: 'issueOpened', label: 'Issue', iconClass: 'octicon-issue-opened'},
    {status: 'issueClosed', label: 'Issue', iconClass: 'octicon-issue-closed'},
    {status: 'issueClosedNotPlanned', label: 'Issue, not planned', iconClass: 'octicon-skip'},
    {status: 'pullMerged', label: 'Pull request', iconClass: 'octicon-git-merge'},
    {status: 'pullQueued', label: 'Pull request', iconClass: 'octicon-git-merge-queue'},
    {status: 'alertOpened', label: 'Alert', iconClass: 'octicon-shield'},
    {status: 'alertFixed', label: 'Alert', iconClass: 'octicon-shield-check'},
    {status: 'alertDismissed', label: 'Alert', iconClass: 'octicon-shield-slash'},
    {status: 'alertClosed', label: 'Alert', iconClass: 'octicon-shield-x'},
    {status: 'archived', label: 'Archived', iconClass: 'octicon-archive'},
  ] as const)('respects the status prop for $status', async ({status, label, iconClass}) => {
    const {container} = HTMLRender(<StateLabel status={status} />)
    const root = container.querySelector<HTMLElement>('[data-component="StateLabel"]')
    const icon = page.getByRole('img', {name: label})

    await expect.element(root).toHaveAttribute('data-status', status)
    await expect.element(root).toHaveAttribute('data-size', 'medium')
    await expect.element(icon).toHaveClass(iconClass)
  })

  it('respects the deprecated variant prop', async () => {
    const {container, rerender} = HTMLRender(<StateLabel variant="small" status="issueOpened" />)
    const root = container.querySelector<HTMLElement>('[data-component="StateLabel"]')
    const icon = container.querySelector<SVGElement>('svg')

    await expect.element(root).toHaveAttribute('data-size', 'small')
    await expect.element(icon).toHaveAttribute('data-size-small', '')

    rerender(<StateLabel variant="normal" status="issueOpened" />)
    await expect.element(root).toHaveAttribute('data-size', 'medium')
    await expect.element(container.querySelector<SVGElement>('svg')).not.toHaveAttribute('data-size-small')
  })

  it('respects the size prop', async () => {
    const {container, rerender} = HTMLRender(<StateLabel size="small" status="issueOpened" />)
    const root = container.querySelector<HTMLElement>('[data-component="StateLabel"]')

    await expect.element(root).toHaveAttribute('data-size', 'small')
    await expect.element(container.querySelector<SVGElement>('svg')).toHaveAttribute('data-size-small', '')

    rerender(<StateLabel size="medium" status="issueOpened" />)
    await expect.element(root).toHaveAttribute('data-size', 'medium')
    await expect.element(container.querySelector<SVGElement>('svg')).not.toHaveAttribute('data-size-small')
  })

  it('prefers the size prop over deprecated variant prop', async () => {
    const {container} = HTMLRender(<StateLabel size="small" variant="normal" status="issueOpened" />)
    const root = container.querySelector<HTMLElement>('[data-component="StateLabel"]')

    await expect.element(root).toHaveAttribute('data-size', 'small')
    await expect.element(container.querySelector<SVGElement>('svg')).toHaveAttribute('data-size-small', '')
  })

  it('renders children', async () => {
    HTMLRender(<StateLabel status="issueOpened">hi</StateLabel>)
    await expect.element(page.getByText('hi')).toBeInTheDocument()
  })

  it('adds label to icon', async () => {
    const screen1 = HTMLRender(<StateLabel status="issueOpened">Open</StateLabel>)
    await expect.element(page.getByLabelText('Issue')).toBeInTheDocument() // svg
    await expect.element(page.getByText('Open')).toBeInTheDocument() // text
    screen1.unmount()

    const screen2 = HTMLRender(<StateLabel status="pullMerged">Merged</StateLabel>)
    await expect.element(page.getByLabelText('Pull request')).toBeInTheDocument() // svg
    await expect.element(page.getByText('Merged')).toBeInTheDocument() // text
    screen2.unmount()

    const screen3 = HTMLRender(<StateLabel status="alertFixed">Fixed</StateLabel>)
    await expect.element(page.getByLabelText('Alert')).toBeInTheDocument() // svg
    await expect.element(page.getByText('Fixed')).toBeInTheDocument() // text
    screen3.unmount()

    const screen4 = HTMLRender(<StateLabel status="alertClosed">Closed</StateLabel>)
    await expect.element(page.getByLabelText('Alert')).toBeInTheDocument() // svg
    await expect.element(page.getByText('Closed')).toBeInTheDocument() // text
    screen4.unmount()

    const screenArchived = HTMLRender(<StateLabel status="archived">Archived</StateLabel>)
    await expect.element(page.getByLabelText('Archived')).toBeInTheDocument() // svg
    await expect.element(page.getByText('Archived')).toBeInTheDocument() // text
    screenArchived.unmount()
  })

  it('renders open status without an icon', async () => {
    HTMLRender(<StateLabel status="open">Open</StateLabel>)
    await expect.element(page.getByRole('img')).not.toBeInTheDocument() // svg
    await expect.element(page.getByText('Open')).toBeInTheDocument() // text
  })

  it('renders closed status without an icon', async () => {
    HTMLRender(<StateLabel status="closed">Closed</StateLabel>)
    await expect.element(page.getByRole('img')).not.toBeInTheDocument() // svg
    await expect.element(page.getByText('Closed')).toBeInTheDocument() // text
  })
})
