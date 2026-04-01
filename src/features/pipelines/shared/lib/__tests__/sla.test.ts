import { describe, it, expect } from 'vitest'
import { calcSlaProgress, calcSlaStatus, formatTimeRemaining } from '../sla'

describe('calcSlaProgress', () => {
  it('returns 0 when stage just started', () => {
    const now = new Date()
    const stageEnteredAt = now.toISOString()
    expect(calcSlaProgress(stageEnteredAt, 48, now)).toBe(0)
  })

  it('returns 0.5 when half the SLA has elapsed', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
    expect(calcSlaProgress(stageEnteredAt, 48, now)).toBeCloseTo(0.5)
  })

  it('returns 1 when SLA has fully elapsed', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString()
    expect(calcSlaProgress(stageEnteredAt, 48, now)).toBe(1)
  })

  it('returns value > 1 when overdue', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 72 * 60 * 60 * 1000).toISOString()
    expect(calcSlaProgress(stageEnteredAt, 48, now)).toBe(1.5)
  })

  it('returns 0 when slaHours is 0 (no SLA)', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 10 * 60 * 60 * 1000).toISOString()
    expect(calcSlaProgress(stageEnteredAt, 0, now)).toBe(0)
  })
})

describe('calcSlaStatus', () => {
  it('returns ok when progress < 0.8', () => {
    expect(calcSlaStatus(0.5)).toBe('ok')
    expect(calcSlaStatus(0.79)).toBe('ok')
  })

  it('returns at_risk when progress >= 0.8 and < 1', () => {
    expect(calcSlaStatus(0.8)).toBe('at_risk')
    expect(calcSlaStatus(0.99)).toBe('at_risk')
  })

  it('returns overdue when progress >= 1', () => {
    expect(calcSlaStatus(1)).toBe('overdue')
    expect(calcSlaStatus(1.5)).toBe('overdue')
  })

  it('returns ok when progress is 0 (no SLA)', () => {
    expect(calcSlaStatus(0)).toBe('ok')
  })
})

describe('formatTimeRemaining', () => {
  it('formats days remaining', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
    expect(formatTimeRemaining(stageEnteredAt, 48, now)).toBe('1d restantes')
  })

  it('formats hours remaining when less than a day', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 42 * 60 * 60 * 1000).toISOString()
    expect(formatTimeRemaining(stageEnteredAt, 48, now)).toBe('6h restantes')
  })

  it('formats overdue time', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 72 * 60 * 60 * 1000).toISOString()
    expect(formatTimeRemaining(stageEnteredAt, 48, now)).toBe('Atrasado 1d')
  })

  it('formats singular hour remaining', () => {
    const now = new Date()
    const stageEnteredAt = new Date(now.getTime() - 47 * 60 * 60 * 1000).toISOString()
    expect(formatTimeRemaining(stageEnteredAt, 48, now)).toBe('1h restante')
  })

  it('returns empty string when no SLA', () => {
    const now = new Date()
    expect(formatTimeRemaining(now.toISOString(), 0, now)).toBe('')
  })
})
