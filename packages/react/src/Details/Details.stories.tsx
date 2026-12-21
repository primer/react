import preview from '../../.storybook/preview'
import Details from './Details'
import {Button} from '../Button'
import useDetails from '../hooks/useDetails'

const meta = preview.meta({
  title: 'Components/Details',
  component: Details,
})
export const Default = meta.story(() => {
  const {getDetailsProps} = useDetails({closeOnOutsideClick: true})
  return (
    <Details {...getDetailsProps()}>
      <Details.Summary as={Button}>See Details</Details.Summary>
      This is some content
    </Details>
  )
})
