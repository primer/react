import {describe, expect, it} from 'vitest'
import {joinIds} from '../joinIds'

describe('joinIds', () => {
  it('joins, splits and dedupes ID lists', () => {
    expect(joinIds('a b', undefined, false, 'b  c', '')).toBe('a b c')
  })

  it('returns undefined when there are no IDs', () => {
    expect(joinIds(undefined, null, false, ' ')).toBeUndefined()
  })
})
