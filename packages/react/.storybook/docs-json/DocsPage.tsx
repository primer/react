import React, {useContext} from 'react'
import {
  ArgTypes,
  Controls,
  Description,
  DocsContext,
  DocsStory,
  Heading,
  Source,
  Title,
  useOf,
} from '@storybook/addon-docs/blocks'
import {findDocs, findDocsForStory} from './preview'
import {getDocsPageEntry, selectDocsStories} from './arg-types'

function componentImport(name: string, importPath: string) {
  return `import {${name.split('.')[0]}} from '${importPath}'`
}

/**
 * Autodocs page that adds the component's docs.json metadata above Storybook's default blocks
 */
export function DocsPage() {
  const {preparedMeta} = useOf('meta', ['meta'])
  const docs = getDocsPageEntry(findDocs(preparedMeta.component), findDocsForStory(preparedMeta.id))
  const {componentStories, filterByAutodocs, projectAnnotations, getStoryContext} = useContext(DocsContext)
  const {primary, controlsStory, remaining} = selectDocsStories(componentStories(), filterByAutodocs !== false)
  const storyFilter = projectAnnotations.parameters?.docs?.stories?.filter
  const examples = storyFilter ? remaining.filter(story => storyFilter(story, getStoryContext(story))) : remaining

  return (
    <>
      <Title />
      {docs ? (
        <>
          <p>
            Status: <strong>{docs.status ?? 'unknown'}</strong>
            {docs.a11yReviewed ? ` · Accessibility reviewed ${docs.a11yReviewed}` : null}
          </p>
          {docs.importPath ? <Source code={componentImport(docs.name, docs.importPath)} language="tsx" dark /> : null}
        </>
      ) : null}
      <Description />
      {primary ? <DocsStory of={primary.moduleExport} expanded={false} withToolbar /> : null}
      {controlsStory ? <Controls of={controlsStory.moduleExport} /> : <ArgTypes />}
      {examples.length > 0 ? (
        <>
          <Heading>Stories</Heading>
          {examples.map(story => (
            <DocsStory key={story.id} of={story.moduleExport} __forceInitialArgs />
          ))}
        </>
      ) : null}
    </>
  )
}
