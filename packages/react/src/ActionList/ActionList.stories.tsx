import preview from '../../.storybook/preview'
import type {ComponentProps} from 'react'
import type {ActionListProps, ActionListGroupProps} from '.'
import {ActionList} from '.'
import {Item} from './Item'
import {LinkItem} from './LinkItem'
import {Group} from './Group'
import {Divider} from './Divider'
import {Description} from './Description'
import {TypographyIcon, VersionsIcon, SearchIcon, ArrowRightIcon, ArrowLeftIcon} from '@primer/octicons-react'

const meta = preview.type<{args: ActionListMetaArgs}>().meta({
  title: 'Components/ActionList',
  subcomponents: {Item, LinkItem, Group, Divider, Description},
})

export const Default = meta.story(() => (
  <ActionList>
    <ActionList.Item>Copy link</ActionList.Item>
    <ActionList.Item>Quote reply</ActionList.Item>
    <ActionList.Item>Edit comment</ActionList.Item>
  </ActionList>
))

export const Playground = meta.type<{args: ActionListProps}>().story({
  render: args => (
    <ActionList {...args}>
      <ActionList.Item>Copy link</ActionList.Item>
      <ActionList.Item>Quote reply</ActionList.Item>
      <ActionList.Item>Edit comment</ActionList.Item>
    </ActionList>
  ),
  args: {
    showDividers: false,
    selectionVariant: undefined,
    variant: 'inset',
  },
  argTypes: {
    showDividers: {
      control: {
        type: 'boolean',
      },
    },
    variant: {
      control: {
        type: 'radio',
      },
      options: ['inset', 'horizontal-inset', 'full'],
    },
    selectionVariant: {
      control: {
        type: 'radio',
        labels: ['single', 'multiple', 'unset'],
      },
      options: [0, 1, 2],
      mapping: ['single', 'multiple', null],
    },
    role: {
      type: 'string',
    },
  },
})

const icons = ['unset', 'TypographyIcon', 'VersionsIcon', 'SearchIcon', 'ArrowRightIcon', 'ArrowLeftIcon']
type IconControl = (typeof icons)[number] | null
type ActionListMetaArgs = Omit<ActionListProps, 'variant'> & {
  variant?: ActionListProps['variant'] | ActionListGroupProps['variant'] | ComponentProps<typeof Item>['variant']
}
type ItemPlaygroundArgs = Omit<ComponentProps<typeof Item>, 'leadingVisual' | 'trailingVisual'> & {
  leadingVisual: IconControl
  trailingVisual: IconControl
  selectionVariant?: ComponentProps<typeof ActionList>['selectionVariant']
}
type LinkItemPlaygroundArgs = Omit<ComponentProps<typeof LinkItem>, 'leadingVisual' | 'trailingVisual'> & {
  leadingVisual: IconControl
  trailingVisual: IconControl
}

export const ItemPlayground = meta.type<{args: ItemPlaygroundArgs}>().story({
  render: ({leadingVisual, trailingVisual, selectionVariant, ...args}) => {
    let leadingVisualElement
    if (leadingVisual === 'TypographyIcon') {
      leadingVisualElement = <TypographyIcon />
    } else if (leadingVisual === 'VersionsIcon') {
      leadingVisualElement = <VersionsIcon />
    } else if (leadingVisual === 'SearchIcon') {
      leadingVisualElement = <SearchIcon />
    } else if (leadingVisual === 'ArrowRightIcon') {
      leadingVisualElement = <ArrowRightIcon />
    } else if (leadingVisual === 'ArrowLeftIcon') {
      leadingVisualElement = <ArrowLeftIcon />
    } else if (leadingVisual === 'unset' || leadingVisual === null) {
      leadingVisualElement = null
    }

    let trailingVisualElement
    if (trailingVisual === 'TypographyIcon') {
      trailingVisualElement = <TypographyIcon />
    } else if (trailingVisual === 'VersionsIcon') {
      trailingVisualElement = <VersionsIcon />
    } else if (trailingVisual === 'SearchIcon') {
      trailingVisualElement = <SearchIcon />
    } else if (trailingVisual === 'ArrowRightIcon') {
      trailingVisualElement = <ArrowRightIcon />
    } else if (trailingVisual === 'ArrowLeftIcon') {
      trailingVisualElement = <ArrowLeftIcon />
    } else if (trailingVisual === 'unset' || trailingVisual === null) {
      trailingVisualElement = null
    }

    return (
      <ActionList selectionVariant={selectionVariant}>
        <ActionList.Item {...args}>
          {leadingVisualElement && <ActionList.LeadingVisual>{leadingVisualElement}</ActionList.LeadingVisual>}
          Action list item
          {trailingVisualElement && <ActionList.TrailingVisual>{trailingVisualElement}</ActionList.TrailingVisual>}
        </ActionList.Item>
      </ActionList>
    )
  },
  argTypes: {
    selected: {
      control: {
        type: 'boolean',
      },
    },
    active: {
      control: {
        type: 'boolean',
      },
    },
    disabled: {
      control: {
        type: 'boolean',
      },
    },
    inactiveText: {
      control: {
        type: 'text',
      },
    },
    variant: {
      control: 'radio',
      options: ['default', 'danger'],
    },
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large'],
    },
    role: {
      type: 'string',
    },
    id: {
      type: 'string',
    },
    leadingVisual: {
      control: {
        type: 'select',
      },
      options: icons,
    },
    loading: {
      control: {
        type: 'boolean',
      },
    },
    trailingVisual: {
      control: {
        type: 'select',
      },
      options: icons,
    },
    selectionVariant: {
      control: 'radio',
      if: {arg: 'selected'},
      options: ['single', 'multiple'],
      table: {
        category: 'ActionList',
      },
    },
  },
  args: {
    selected: false,
    active: false,
    disabled: false,
    inactiveText: '',
    variant: 'default',
    size: 'medium',
    id: 'item-1',
    leadingVisual: null,
    loading: false,
    trailingVisual: null,
    selectionVariant: 'single',
  },
})

export const LinkItemPlayground = meta.type<{args: LinkItemPlaygroundArgs}>().story({
  render: ({leadingVisual, trailingVisual, ...args}) => {
    let leadingVisualElement
    if (leadingVisual === 'TypographyIcon') {
      leadingVisualElement = <TypographyIcon />
    } else if (leadingVisual === 'VersionsIcon') {
      leadingVisualElement = <VersionsIcon />
    } else if (leadingVisual === 'SearchIcon') {
      leadingVisualElement = <SearchIcon />
    } else if (leadingVisual === 'ArrowRightIcon') {
      leadingVisualElement = <ArrowRightIcon />
    } else if (leadingVisual === 'ArrowLeftIcon') {
      leadingVisualElement = <ArrowLeftIcon />
    } else if (leadingVisual === 'unset' || leadingVisual === null) {
      leadingVisualElement = null
    }

    let trailingVisualElement
    if (trailingVisual === 'TypographyIcon') {
      trailingVisualElement = <TypographyIcon />
    } else if (trailingVisual === 'VersionsIcon') {
      trailingVisualElement = <VersionsIcon />
    } else if (trailingVisual === 'SearchIcon') {
      trailingVisualElement = <SearchIcon />
    } else if (trailingVisual === 'ArrowRightIcon') {
      trailingVisualElement = <ArrowRightIcon />
    } else if (trailingVisual === 'ArrowLeftIcon') {
      trailingVisualElement = <ArrowLeftIcon />
    } else if (trailingVisual === 'unset' || trailingVisual === null) {
      trailingVisualElement = null
    }

    return (
      <ActionList>
        <ActionList.LinkItem {...args}>
          {leadingVisualElement && <ActionList.LeadingVisual>{leadingVisualElement}</ActionList.LeadingVisual>}
          Action list item
          {trailingVisualElement && <ActionList.TrailingVisual>{trailingVisualElement}</ActionList.TrailingVisual>}
        </ActionList.LinkItem>
      </ActionList>
    )
  },
  args: {
    active: false,
    disabled: false,
    id: 'item-1',
    variant: 'default',
    size: 'medium',
    inactiveText: '',
    leadingVisual: null,
    loading: false,
    trailingVisual: null,
  },
  argTypes: {
    active: {
      control: {
        type: 'boolean',
      },
    },
    variant: {
      control: 'radio',
      options: ['default', 'danger'],
    },
    size: {
      control: {
        type: 'radio',
      },
      options: ['small', 'medium', 'large'],
    },
    role: {
      type: 'string',
    },
    id: {
      type: 'string',
    },
    inactiveText: {
      control: {
        type: 'text',
      },
    },
    leadingVisual: {
      control: {
        type: 'select',
      },
      options: icons,
    },
    loading: {
      control: {
        type: 'boolean',
      },
    },
    trailingVisual: {
      control: {
        type: 'select',
      },
      options: icons,
    },
    href: {
      type: 'string',
    },
  },
})

export const GroupPlayground = meta.type<{args: ActionListGroupProps}>().story({
  render: args => (
    <ActionList>
      <ActionList.Group {...args}>
        <ActionList.Item>Item 1</ActionList.Item>
        <ActionList.Item>Item 2</ActionList.Item>
      </ActionList.Group>
    </ActionList>
  ),
  argTypes: {
    variant: {
      control: {
        type: 'radio',
      },
      options: ['subtle', 'filled'],
    },
    role: {
      type: 'string',
    },
    title: {
      type: 'string',
    },
    'aria-label': {
      type: 'string',
    },
    auxiliaryText: {
      type: 'string',
    },
  },
  args: {
    variant: 'subtle',
    title: 'Group title',
    auxiliaryText: '',
  },
})
