import { expect, test } from 'bun:test'
import { inferNextUpdate } from '../src/pages/mtss/utils/teacherMappingHelpers.js'
import * as updates from '../src/pages/mtss/utils/studentUpdateUtils.js'

const startDate = new Date(2026, 10, 16, 10).toISOString()
const novemberAtTen = (day) => new Date(2026, 10, day, 10).toISOString()
const today = new Date(2026, 11, 3, 10)
const overdueDate = new Date(2026, 11, 2, 10).toISOString()

test('uses the configured check-in frequency from plan start', () => {
  expect(inferNextUpdate({ startDate, monitoringFrequency: 'Bi-weekly' })).toBe(novemberAtTen(30))
  expect(inferNextUpdate({ startDate })).toBe(novemberAtTen(23))
})

test('uses the latest valid check-in even when rows are out of order', () => {
  const checkIns = [{ date: novemberAtTen(19) }, { date: 'invalid' }, { date: startDate }]
  expect(inferNextUpdate({ startDate, checkIns, monitoringFrequency: 'Daily' })).toBe(novemberAtTen(20))
})

test('uses the next selected day for a custom schedule', () => {
  const plan = { startDate, monitoringFrequency: 'Custom' }
  expect(inferNextUpdate({ ...plan, customFrequencyDays: ['Wednesday'] })).toBe(novemberAtTen(18))
  expect(inferNextUpdate({ ...plan, customFrequencyDays: [] })).toBe('Awaiting update')
})

test('only an active plan with a check-in before today is overdue', () => {
  const row = { statusKey: 'active', nextUpdate: overdueDate }
  expect(updates.getStudentNextUpdateDisplay(row, today).isOverdue).toBe(true)
  for (const statusKey of ['paused', 'completed', 'closed']) {
    expect(updates.getStudentNextUpdateDisplay({ ...row, statusKey }, today).isOverdue).toBe(false)
  }
  for (const nextUpdate of [new Date(2026, 11, 3, 8), new Date(2026, 11, 4, 10), undefined]) {
    expect(updates.getStudentNextUpdateDisplay({ ...row, nextUpdate }, today).isOverdue).toBe(false)
  }
})

test('uses the selected subject assignment and surfaces it in the grouped row', () => {
  const english = { assignmentId: 'english', focus: 'English', statusKey: 'active', nextUpdate: overdueDate }
  const math = { assignmentId: 'math', focus: 'Math', statusKey: 'active', nextUpdate: today.toISOString() }
  const englishRow = { ...math, assignmentId: 'english', assignmentOptions: [math, english] }
  const expected = { dateLabel: '02 Dec 2026', subjectLabel: 'English', isOverdue: true }
  expect(updates.getStudentNextUpdateDisplay(englishRow, today)).toEqual(expected)
  expect(updates.getGroupedStudentNextUpdateDisplay([math, englishRow], today)).toEqual(expected)
})
