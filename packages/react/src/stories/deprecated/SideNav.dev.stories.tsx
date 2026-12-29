import preview from '../../../.storybook/preview'
import Avatar from '../../Avatar'
import CounterLabel from '../../CounterLabel'
import Heading from '../../Heading'
import Label from '../../Label'
import SideNav from '../../SideNav'
import Text from '../../Text'
import type {ComponentProps} from '../../utils/types'
import Octicon from '../../Octicon'
import {DotIcon, MailIcon, PersonIcon, SmileyIcon, ZapIcon} from '@primer/octicons-react'

import classes from './SideNav.dev.stories.module.css'

const meta = preview.type<{args: ComponentProps<typeof SideNav>}>().meta({
  title: 'Deprecated/Components/SideNav/Dev',
  component: SideNav,
})

export const Default = meta.story(() => (
  <SideNav bordered aria-label="Main">
    <SideNav.Link href="#account">
      <Text>Account</Text>
    </SideNav.Link>
    <SideNav.Link href="#home" selected>
      <Text>Profile</Text>
    </SideNav.Link>
    <SideNav.Link href="#emails">
      <Text>Emails</Text>
    </SideNav.Link>
    <SideNav.Link href="#notifications">
      <Text>Notifications</Text>
    </SideNav.Link>
  </SideNav>
))

export const FullVariant = meta.story(() => (
  <SideNav bordered aria-label="Main">
    <SideNav.Link href="#url">
      <Text>Text Only</Text>
    </SideNav.Link>
    <SideNav.Link href="#url">
      <Avatar size={16} src="https://avatars.githubusercontent.com/hubot?s=32" />
      <Text>With an avatar</Text>
    </SideNav.Link>
    <SideNav.Link href="#url">
      <Octicon size={16} icon={ZapIcon} />
      <Text>With an Octicon</Text>
    </SideNav.Link>
    <SideNav.Link href="#url" variant="full" selected>
      <Text>With a status icon</Text>
      <Octicon size={16} icon={DotIcon} className={classes.SuccessIcon} />
    </SideNav.Link>
    <SideNav.Link href="#url" variant="full">
      <Text>With a label</Text>
      <Label>label</Label>
    </SideNav.Link>
    <SideNav.Link href="#url" variant="full">
      <Text>With a counter</Text>
      <CounterLabel>16</CounterLabel>
    </SideNav.Link>
    <SideNav.Link href="#url">
      <Heading as="h5">A heading</Heading>
      <Text>and some more content</Text>
    </SideNav.Link>
  </SideNav>
))

export const LightweightVariant = meta.story(() => (
  <div
    style={{
      borderWidth: 'var(--borderWidth-thin)',
      borderStyle: 'solid',
      borderColor: 'var(--borderColor-default)',
      borderRadius: 'var(--borderRadius-medium)',
      padding: 'var(--base-size-16)',
      backgroundColor: 'var(--bgColor-muted)',
      maxWidth: '360px',
    }}
  >
    <div
      style={{
        borderStyle: 'solid',
        borderColor: 'var(--borderColor-default)',
        borderWidth: '0',
        borderBottomWidth: 'var(--borderWidth-thin)',
        borderRadius: '0',
        marginBottom: 'var(--base-size-8)',
        paddingBottom: 'var(--base-size-4)',
      }}
    >
      <Heading as="h2" color="fg.muted">
        Menu
      </Heading>
    </div>
    <SideNav variant="lightweight">
      <SideNav.Link href="#url">
        <Text>Account</Text>
      </SideNav.Link>
      <SideNav.Link href="#url" selected>
        <Text>Profile</Text>
      </SideNav.Link>
      <SideNav.Link href="#url">
        <Text>Emails</Text>
      </SideNav.Link>
      <SideNav.Link href="#url">
        <Text>Notifications</Text>
      </SideNav.Link>
    </SideNav>
  </div>
))

export const LightweightNestedVariant = meta.story(() => (
  <SideNav bordered aria-label="Main">
    <SideNav.Link href="#url">
      <Octicon size={16} icon={PersonIcon} />
      <Text>Account</Text>
    </SideNav.Link>
    <SideNav.Link href="#url" selected>
      <Octicon size={16} icon={SmileyIcon} />
      <Text>Profile</Text>
    </SideNav.Link>

    <SideNav bordered variant="lightweight">
      <SideNav.Link href="#url" selected>
        <Text>Sub item 1</Text>
      </SideNav.Link>
      <SideNav.Link href="#url">
        <Text>Sub item 2</Text>
      </SideNav.Link>
      <SideNav.Link href="#url">
        <Text>Sub item 3</Text>
      </SideNav.Link>
    </SideNav>

    <SideNav.Link href="#url">
      <Octicon size={16} icon={MailIcon} />
      <Text>Emails</Text>
    </SideNav.Link>
  </SideNav>
))
