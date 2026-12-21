import preview from '../../.storybook/preview'
import SubNav from './SubNav'
import type {ComponentProps} from '../utils/types'

import styles from './SubNav.dev.module.css'

const meta = preview.type<{args: ComponentProps<typeof SubNav>}>().meta({
  title: 'Components/SubNav/Dev',
  component: SubNav,
  subcomponents: {
    'SubNav.Link': SubNav.Link,
  },
})

export const WithCss = meta.story(() => (
  <SubNav aria-label="Main" className={styles.SubNavDev}>
    <SubNav.Links className={styles.SubNavLinksDev}>
      <SubNav.Link href="#home" selected className={styles.SubNavLinkDev}>
        Home
      </SubNav.Link>
      <SubNav.Link href="#documentation" className={styles.SubNavLinkDev}>
        Documentation
      </SubNav.Link>
      <SubNav.Link href="#support" className={styles.SubNavLinkDev}>
        Support
      </SubNav.Link>
    </SubNav.Links>
  </SubNav>
))
