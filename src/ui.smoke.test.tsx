// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { RulesReference } from './ui/RulesReference'

describe('v1 UI smoke', () => {
  it('renders the compact rules reference', () => {
    render(<RulesReference />)
    expect(screen.getByText('Rules reference')).toBeTruthy()
    expect(screen.getByText('Maintenance Actions')).toBeTruthy()
    expect(screen.getByText('Upgrade Cycle')).toBeTruthy()
  })
})
