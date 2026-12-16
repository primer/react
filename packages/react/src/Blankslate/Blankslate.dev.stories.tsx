import {Blankslate} from '../Blankslate'
import classes from './Blankslate.dev.stories.module.css'

export default {
  title: 'Experimental/Components/Blankslate/Dev',
  component: Blankslate,
}

export const AllActionCombinations = () => (
  <div className={classes.Combinations}>
    {[
      {name: 'No actions', primary: false, default: false, link: false},
      {name: 'Link only', primary: false, default: false, link: true},
      {name: 'Primary button only', primary: true, default: false, link: false},
      {name: 'Default button only', primary: false, default: true, link: false},
      {name: 'Primary and default buttons', primary: true, default: true, link: false},
      {name: 'Primary button and link', primary: true, default: false, link: true},
      {name: 'Default button and link', primary: false, default: true, link: true},
      {name: 'Both buttons and link', primary: true, default: true, link: true},
    ].map(combination => (
      <Blankslate key={combination.name} border>
        <Blankslate.Heading>{combination.name}</Blankslate.Heading>
        <Blankslate.Description>Create your first project to start organizing your work.</Blankslate.Description>
        <Blankslate.Actions>
          {combination.primary && <Blankslate.PrimaryAction>Get started</Blankslate.PrimaryAction>}
          {combination.default && <Blankslate.DefaultAction>Skip for now</Blankslate.DefaultAction>}
          {combination.link && <Blankslate.Link href="#">Learn more</Blankslate.Link>}
        </Blankslate.Actions>
      </Blankslate>
    ))}
  </div>
)
