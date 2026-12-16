import {useFeatureFlag} from '../../FeatureFlags'

/**
 * Whether components follow the ID reference rules in ADR-025. Components call this once and keep the old behavior in
 * a branch marked `primer_react_consistent_id_references off`, so removing the flag deletes this hook and those
 * branches.
 */
export function useConsistentIdReferences() {
  return useFeatureFlag('primer_react_consistent_id_references')
}
