import preview from '../../.storybook/preview'
import BranchName from './BranchName'

const meta = preview.meta({
  title: 'Components/BranchName',
  component: BranchName,
})

export const Default = meta.story(() => <BranchName href="#">branch_name</BranchName>)
