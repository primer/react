import {useFeatureFlag} from '../../FeatureFlags'

export const CONSUMER_FIRST_SELECT_HANDLERS_FLAG = 'primer_react_consumer_first_select_handlers'

/**
 * Whether selection components call a consumer `onClick` before their own selection and skip that selection when
 * `onClick` calls `event.preventDefault()`. To remove the flag, delete this hook and every branch it guards.
 */
export function useConsumerFirstSelectHandlers(): boolean {
  return useFeatureFlag(CONSUMER_FIRST_SELECT_HANDLERS_FLAG)
}
