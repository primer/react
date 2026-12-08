import preview from '../../../.storybook/preview'
import React from 'react'
import {Tabs, TabList, Tab, TabPanel} from './Tabs'

const meta = preview.meta({
  title: 'Experimental/Components/Tabs',
  component: Tabs,
})

export const Default = meta.story(() => {
  return (
    <Tabs defaultValue="one">
      <TabList aria-label="Tabs">
        <Tab value="one">One</Tab>
        <Tab value="two">Two</Tab>
        <Tab value="three">Three</Tab>
      </TabList>
      <TabPanel value="one">Panel one</TabPanel>
      <TabPanel value="two">Panel two</TabPanel>
      <TabPanel value="three">Panel three</TabPanel>
    </Tabs>
  )
})
