import { render, screen } from '@testing-library/react'
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import DevPlan from '../../src/pages/DevPlan'

it('every <a> in the frontend that leaves the site opens a new tab with rel="noopener noreferrer"', () => {
  const files = execSync('git ls-files src', { encoding: 'utf8' }).trim().split('\n').filter(f => f.endsWith('.tsx'))
  const offenders: string[] = []
  for (const file of files) {
    for (const [tag] of readFileSync(file, 'utf8').matchAll(/<a\b[^>]*>/g)) {
      if (/href="#/.test(tag)) continue // in-page anchors
      if (!/target="_blank"/.test(tag) || !/rel="noopener noreferrer"/.test(tag)) offenders.push(`${file}: ${tag.replace(/\s+/g, ' ').slice(0, 100)}`)
    }
  }
  expect(offenders).toEqual([])
})

it('rendered external links carry the attributes (Development plan page)', () => {
  render(<MemoryRouter><DevPlan /></MemoryRouter>)
  const drive = screen.getByRole('link', { name: /relational schema/i })
  expect(drive).toHaveAttribute('target', '_blank')
  expect(drive).toHaveAttribute('rel', 'noopener noreferrer')
})
