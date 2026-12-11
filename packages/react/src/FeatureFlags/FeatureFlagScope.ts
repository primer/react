export type FeatureFlags = {
  [key: string]: boolean | undefined
}

export class FeatureFlagScope {
  static create(flags?: FeatureFlags): FeatureFlagScope {
    return new FeatureFlagScope(flags)
  }

  static merge(a: FeatureFlagScope, b: FeatureFlagScope): FeatureFlagScope {
    const merged = new FeatureFlagScope()

    for (const scope of [a, b]) {
      // A scope from another copy of this module, or a non-scope context value, must not crash the tree.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      if (!(scope?.flags instanceof Map)) continue
      for (const [key, value] of scope.flags) {
        merged.flags.set(key, value)
      }
    }

    return merged
  }

  flags: Map<string, boolean>

  constructor(flags: FeatureFlags = {}) {
    this.flags = new Map()
    for (const [key, value] of Object.entries(flags)) {
      this.flags.set(key, value ?? false)
    }
  }

  /**
   * Enable a feature flag
   */
  public enable(name: string): void {
    this.flags.set(name, true)
  }

  /**
   * Disable a feature flag
   */
  public disable(name: string): void {
    this.flags.set(name, false)
  }

  /**
   * Check if a feature flag is enabled
   */
  public enabled(name: string): boolean {
    return this.flags.get(name) ?? false
  }
}
