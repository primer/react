import preview from '../../.storybook/preview'
import type React from 'react'
import type {ComponentProps} from '../utils/types'
import Breadcrumbs from './Breadcrumbs'

const meta = preview.type<{args: ComponentProps<typeof Breadcrumbs>}>().meta({
  title: 'Components/Breadcrumbs/Features',
  component: Breadcrumbs,
})

export const OverflowWrap = meta.story(() => (
  <Breadcrumbs overflow="wrap">
    <Breadcrumbs.Item href="#">Home</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Products</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Category</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Subcategory</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Item</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Details</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#" selected>
      Current Page
    </Breadcrumbs.Item>
  </Breadcrumbs>
))

export const OverflowMenu = meta.story(() => (
  <Breadcrumbs overflow="menu">
    <Breadcrumbs.Item href="#">Home</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Products</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Category</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Subcategory</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Item</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Details</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#" selected>
      Current Page
    </Breadcrumbs.Item>
  </Breadcrumbs>
))

export const OverflowMenuWithRoot = meta.story(() => (
  <Breadcrumbs overflow="menu-with-root">
    <Breadcrumbs.Item href="#">github</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Teams</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Engineering</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">core-productivity</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">collaboration-workflows-flex</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#" selected>
      global-navigation-reviewers
    </Breadcrumbs.Item>
  </Breadcrumbs>
))

export const SpaciousVariantWithOverflowMenu = meta.story(() => (
  <Breadcrumbs overflow="menu" variant="spacious">
    <Breadcrumbs.Item href="#">Home</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Products</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Category</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Subcategory</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Item</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Details</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#" selected>
      Current Page
    </Breadcrumbs.Item>
  </Breadcrumbs>
))

export const SpaciousVariantWithOverflowWrap = meta.story(() => (
  <Breadcrumbs variant="spacious">
    <Breadcrumbs.Item href="#">Home</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Products</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Category</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Subcategory</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Item</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#">Details</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#" selected>
      Current Page
    </Breadcrumbs.Item>
  </Breadcrumbs>
))

export const TwoItemsWithOverflowMenu = meta.story(() => (
  <Breadcrumbs overflow="menu">
    <Breadcrumbs.Item href="#">Home</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#" selected>
      Current Page
    </Breadcrumbs.Item>
  </Breadcrumbs>
))

export const TwoItemsWithOverflowMenuWithRoot = meta.story(() => (
  <Breadcrumbs overflow="menu-with-root">
    <Breadcrumbs.Item href="#">Home</Breadcrumbs.Item>
    <Breadcrumbs.Item href="#" selected>
      Current Page
    </Breadcrumbs.Item>
  </Breadcrumbs>
))
