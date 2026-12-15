import React from 'react'
import {ArgTypes, Controls, Description, Primary, Source, Stories, Title, useOf} from '@storybook/addon-docs/blocks'
import {findDocs, findDocsForStory} from './preview'
import {getDocsPageEntry} from './arg-types'

function componentImport(name: string, importPath: string) {
  return `import {${name.split('.')[0]}} from '${importPath}'`
}

/**
 * Autodocs page that adds the component's docs.json metadata above Storybook's default blocks
 */
export function DocsPage({readOnly = false}: {readOnly?: boolean}) {
  const {preparedMeta} = useOf('meta', ['meta'])
  const docs = getDocsPageEntry(findDocs(preparedMeta.component), findDocsForStory(preparedMeta.id))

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
      <Primary />
      {readOnly ? <ArgTypes /> : <Controls />}
      <Stories />
    </>
  )
}
