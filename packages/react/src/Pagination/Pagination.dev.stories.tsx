import preview from '../../.storybook/preview'
import type {ComponentProps} from '../utils/types'
import Pagination from './Pagination'

const meta = preview.type<{args: ComponentProps<typeof Pagination>}>().meta({
  title: 'Components/Pagination/Dev',
  component: Pagination,
})

export const DevDefault = meta.story(() => (
  <Pagination pageCount={15} currentPage={2} onPageChange={e => e.preventDefault()} showPages={{narrow: false}} />
))
