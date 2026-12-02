import test from 'node:test'
import assert from 'node:assert/strict'
import {listComponents, planRun} from './component-api-health.mjs'

const sha = '2128032dca65a1bd565fe382c2e91c638c6473a4'
function component(name, {fingerprint = `fp-${name}`, source = `src-${name}`, previous} = {}) {
  return {name, slug: name.toLowerCase(), fingerprint, source, inputs: {}, previous}
}

function previousMeta(name, overrides = {}) {
  return {
    meta: {
      fingerprint: `fp-${name}`,
      source: `src-${name}`,
      gradedAt: '2026-11-01',
      score: '90.0/100 (A)',
      status: 'complete',
      toFix: [],
      sourceSha: sha,
      ...overrides,
    },
    artifactUrl: `https://github.com/primer/react/actions/runs/1/artifacts/${name}`,
    directory: `previous/${name}`,
  }
}

test('lists documented, non-deprecated components that have their own directory', async () => {
  const names = (await listComponents()).map(item => item.name)
  assert.ok(names.includes('Button'))
  assert.ok(names.includes('Tooltip'))
  assert.ok(!names.includes('Flash'))
})

test('grades changed components first, skips unchanged ones, and queues the rest', () => {
  const components = [
    component('Avatar', {previous: previousMeta('Avatar')}),
    component('Button', {source: 'src-new', fingerprint: 'fp-new', previous: previousMeta('Button')}),
    component('Dialog'),
    component('Label', {fingerprint: 'fp-rubric', previous: previousMeta('Label', {gradedAt: '2026-10-01'})}),
    component('Link'),
  ]
  const {entries, batch} = planRun(components, {batchSize: 3})
  assert.deepEqual(batch, ['Button', 'Label', 'Dialog'])
  const byName = Object.fromEntries(entries.map(entry => [entry.name, entry]))
  assert.equal(byName.Avatar.decision, 'unchanged')
  assert.equal(byName.Button.reason, 'source changed')
  assert.equal(byName.Label.reason, 'rubric or grader changed')
  assert.equal(byName.Link.decision, 'queued')
  assert.equal(byName.Link.reason, 'not graded yet')

  const forced = planRun(components, {force: true, batchSize: 5})
  assert.equal(forced.entries.find(entry => entry.name === 'Avatar').reason, 'forced')
  assert.throws(() => planRun(components, {batchSize: 6}), /Batch size/)
})
