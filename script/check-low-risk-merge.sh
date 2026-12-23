#!/usr/bin/env bash
set -euo pipefail

pr=$(cat)
head_ref=$(jq -er '.head.ref' <<< "$pr")
if [[ "$head_ref" == changeset-release/main ]]; then
  echo "The release pull request is not eligible for a review waiver."
  exit 0
fi

number=$(jq -er '.number' <<< "$pr")
endpoint="repos/$GITHUB_REPOSITORY/pulls/$number"
files=$(gh api --paginate "$endpoint/files?per_page=100" --jq '.[] | {filename, previous_filename}' | jq -s .)

# The list-files endpoint returns at most 3,000 files.
if ! jq -e --argjson count "$(jq -er '.changed_files' <<< "$pr")" '
  length == $count and ([.[].filename] | unique | length) == $count
' <<< "$files" > /dev/null; then
  echo "Could not read the complete changed-file list for #$number." >&2
  exit 1
fi

current=$(gh api "$endpoint")
if ! jq -e --argjson original "$pr" '
  .head.sha == $original.head.sha and .head.ref == $original.head.ref
  and .base.sha == $original.base.sha and .base.ref == $original.base.ref
  and .changed_files == $original.changed_files
' <<< "$current" > /dev/null; then
  echo "The diff for #$number changed while reading its files." >&2
  exit 1
fi

jq -r '
  def protected_path:
    startswith(".github/") or startswith("script/")
    or . == ".changeset/config.json" or . == ".changeset/pre.json"
    or test("^packages/[^/]+/script/")
    or test("(^|/)\\.storybook/")
    or test("(^|/)(package\\.json|package-lock\\.json|npm-shrinkwrap\\.json|\\.npmrc|\\.nvmrc|turbo\\.json|babel-defines\\.cjs)$")
    or test("(^|/)(tsconfig(\\.[^/]+)?\\.json|(babel|rolldown|vite|vitest|webpack|rollup|esbuild|postcss|next)\\.config\\.[^/]+)$");

  if any(.[]; (.filename | protected_path) or ((.previous_filename // "") | protected_path))
  then "The pull request changes build, dependency, release, or GitHub configuration files."
  else empty end
' <<< "$files"
