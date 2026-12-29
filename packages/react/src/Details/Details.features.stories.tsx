import preview from '../../.storybook/preview'
import Details from './Details'
import useDetails from '../hooks/useDetails'

const meta = preview.meta({
  title: 'Components/Details/Features',
  component: Details,
})

export const WithCustomSummary = meta.story(() => {
  const {getDetailsProps} = useDetails({closeOnOutsideClick: true})
  return (
    <Details {...getDetailsProps()}>
      <summary>Custom see Details</summary>
      This is some content
    </Details>
  )
})
