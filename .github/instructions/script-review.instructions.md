---
applyTo: 'script/**,packages/react/script/**,packages/doc-gen/**'
excludeAgent: 'cloud-agent'
---

# Script review findings

Report hardening findings only when you can identify a concrete failure, its
trigger, and its impact from the code or supported inputs. Cite that evidence
in the comment.

Skip speculative "Consider..." suggestions about defensive checks, retries,
fallbacks, or hypothetical inputs without a concrete failure.
Do not require a production incident or an existing failing test as proof.
Still report concrete bugs, missing tests for changed public contracts, and
violations of applicable repository rules.
