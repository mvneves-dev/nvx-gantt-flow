import type { CriticalPathMetrics, Project, ProjectProgressPoint, ProjectSummary, ProjectTask, ResourceWorkload, TeamMember } from '../types/gantt'

export const formatBRL = (value: number): string => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
export const formatDateBR = (isoDate: string): string => new Intl.DateTimeFormat('pt-BR').format(new Date(`${isoDate.slice(0, 10)}T12:00:00`))
export const formatPercent = (value: number): string => `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(value)}%`
export const generateId = (prefix = 'id'): string => `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`}`

const dayMilliseconds = 86_400_000
const toUtcDay = (isoDate: string): number => { const [year, month, day] = isoDate.slice(0, 10).split('-').map(Number); return Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1) }
export function diffDays(startIso: string, endIso: string): number { return Math.round((toUtcDay(endIso) - toUtcDay(startIso)) / dayMilliseconds) }
export function addDays(isoDate: string, days: number): string { const date = new Date(toUtcDay(isoDate) + Math.trunc(days) * dayMilliseconds); return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}` }

export function hasCircularDependency(tasks: ProjectTask[], taskId: string, candidateDepId: string): boolean {
  if (taskId === candidateDepId) return true
  const byId = new Map(tasks.map(task => [task.id, task]))
  const visited = new Set<string>()
  const visit = (currentId: string): boolean => {
    if (currentId === taskId) return true
    if (visited.has(currentId)) return false
    visited.add(currentId)
    return (byId.get(currentId)?.dependencyIds ?? []).some(visit)
  }
  return visit(candidateDepId)
}

export function calculateCriticalPath(tasks: ProjectTask[]): Record<string, CriticalPathMetrics> {
  if (tasks.length === 0) return {}
  const byId = new Map(tasks.map(task => [task.id, task]))
  if (byId.size !== tasks.length) throw new Error('IDs de tarefa duplicados impedem calcular o caminho crítico.')
  const indegree = new Map<string, number>(tasks.map(task => [task.id, 0]))
  const successors = new Map<string, string[]>(tasks.map(task => [task.id, []]))
  for (const task of tasks) for (const dependencyId of new Set(task.dependencyIds)) {
    if (!byId.has(dependencyId)) continue
    indegree.set(task.id, (indegree.get(task.id) ?? 0) + 1)
    successors.get(dependencyId)?.push(task.id)
  }
  const ready = tasks.filter(task => indegree.get(task.id) === 0).map(task => task.id)
  const ordered: string[] = []
  while (ready.length) {
    const id = ready.shift()!
    ordered.push(id)
    for (const successorId of successors.get(id) ?? []) {
      const nextDegree = (indegree.get(successorId) ?? 0) - 1
      indegree.set(successorId, nextDegree)
      if (nextDegree === 0) ready.push(successorId)
    }
  }
  if (ordered.length !== tasks.length) throw new Error('Dependências circulares impedem calcular o caminho crítico.')
  const projectStart = Math.min(...tasks.map(task => toUtcDay(task.startDate)))
  const durationById = new Map(tasks.map(task => [task.id, Math.max(1, diffDays(task.startDate, task.endDate) + 1)]))
  const earliestStart = new Map<string, number>()
  const earliestFinish = new Map<string, number>()
  for (const id of ordered) {
    const task = byId.get(id)!
    const scheduledDay = Math.max(0, Math.round((toUtcDay(task.startDate) - projectStart) / dayMilliseconds))
    const predecessorFinish = Math.max(0, ...task.dependencyIds.map(depId => earliestFinish.get(depId) ?? 0))
    const start = Math.max(scheduledDay, predecessorFinish)
    earliestStart.set(id, start)
    earliestFinish.set(id, start + (durationById.get(id) ?? 1))
  }
  const projectDuration = Math.max(...earliestFinish.values())
  const latestStart = new Map<string, number>()
  const latestFinish = new Map<string, number>()
  for (const id of [...ordered].reverse()) {
    const successorsForTask = successors.get(id) ?? []
    const finish = successorsForTask.length ? Math.min(...successorsForTask.map(successorId => latestStart.get(successorId) ?? projectDuration)) : projectDuration
    latestFinish.set(id, finish)
    latestStart.set(id, finish - (durationById.get(id) ?? 1))
  }
  return Object.fromEntries(tasks.map(task => {
    const es = earliestStart.get(task.id) ?? 0
    const ef = earliestFinish.get(task.id) ?? es
    const ls = latestStart.get(task.id) ?? es
    const lf = latestFinish.get(task.id) ?? ef
    const slackDays = ls - es
    return [task.id, { durationDays: durationById.get(task.id) ?? 1, earliestStartDay: es, earliestFinishDay: ef, latestStartDay: ls, latestFinishDay: lf, slackDays, isCritical: slackDays <= 0 }]
  }))
}

export function calculateProjectSummary(project: Project, tasks: ProjectTask[]): ProjectSummary {
  const projectTasks = tasks.filter(task => task.projectId === project.id)
  const weightTotal = projectTasks.reduce((sum, task) => sum + Math.max(0, task.estimatedHours), 0)
  const progressPercent = weightTotal > 0 ? projectTasks.reduce((sum, task) => sum + task.progressPercent * Math.max(0, task.estimatedHours), 0) / weightTotal : projectTasks.length ? projectTasks.reduce((sum, task) => sum + task.progressPercent, 0) / projectTasks.length : 0
  const today = new Date(); const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const path = calculateCriticalPath(projectTasks)
  return { progressPercent, taskCount: projectTasks.length, completedTaskCount: projectTasks.filter(task => task.status === 'concluida').length, overdueTaskCount: projectTasks.filter(task => task.endDate < todayIso && task.status !== 'concluida').length, criticalTaskCount: Object.values(path).filter(task => task.isCritical).length, estimatedHours: projectTasks.reduce((sum, task) => sum + task.estimatedHours, 0), loggedHours: projectTasks.reduce((sum, task) => sum + task.loggedHours, 0), budgetConsumptionPercent: project.budgetPlanned > 0 ? project.budgetSpent / project.budgetPlanned * 100 : 0 }
}

export function calculateResourceWorkload(members: TeamMember[], tasks: ProjectTask[]): ResourceWorkload[] {
  const today = new Date(); const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const horizonEnd = addDays(todayIso, 27)
  return members.map(member => {
    const activeTasks = tasks.filter(task => task.assigneeId === member.id && task.status !== 'concluida')
    const estimatedHours = activeTasks.reduce((sum, task) => {
      const duration = Math.max(1, diffDays(task.startDate, task.endDate) + 1)
      const overlapStart = Math.max(toUtcDay(task.startDate), toUtcDay(todayIso))
      const overlapEnd = Math.min(toUtcDay(task.endDate), toUtcDay(horizonEnd))
      const overlapDays = overlapEnd >= overlapStart ? Math.round((overlapEnd - overlapStart) / dayMilliseconds) + 1 : task.endDate < todayIso ? duration : 0
      const remaining = task.estimatedHours * Math.max(0, 1 - task.progressPercent / 100)
      return sum + remaining * Math.min(1, overlapDays / duration)
    }, 0)
    const periodCapacityHours = member.weeklyCapacityHours * 4
    const utilizationPercent = periodCapacityHours > 0 ? estimatedHours / periodCapacityHours * 100 : 0
    return { memberId: member.id, name: member.name, roleTitle: member.roleTitle, activeTaskCount: activeTasks.length, estimatedHours, weeklyCapacityHours: member.weeklyCapacityHours, periodCapacityHours, utilizationPercent, overloaded: utilizationPercent > 100 }
  })
}

export function calculateProjectProgressSeries(project: Project, tasks: ProjectTask[]): ProjectProgressPoint[] {
  const projectTasks = tasks.filter(task => task.projectId === project.id)
  if (!projectTasks.length) return []
  const startDay = toUtcDay(project.startDate)
  const endDay = Math.max(startDay, toUtcDay(project.targetEndDate))
  const today = new Date(); const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const todayDay = toUtcDay(todayIso)
  const totalWeight = projectTasks.reduce((sum, task) => sum + Math.max(task.estimatedHours, 1), 0)
  const weeks: string[] = []
  for (let day = startDay; day <= endDay; day += 7 * dayMilliseconds) weeks.push(new Date(day).toISOString().slice(0, 10))
  const finalDate = new Date(endDay).toISOString().slice(0, 10)
  if (weeks.at(-1) !== finalDate) weeks.push(finalDate)
  return weeks.map(week => {
    const checkpoint = toUtcDay(week)
    const planned = projectTasks.reduce((sum, task) => {
      const taskStart = toUtcDay(task.startDate); const taskEnd = toUtcDay(task.endDate)
      const fraction = checkpoint < taskStart ? 0 : checkpoint >= taskEnd ? 1 : (checkpoint - taskStart) / Math.max(1, taskEnd - taskStart)
      return sum + fraction * Math.max(task.estimatedHours, 1)
    }, 0) / totalWeight * 100
    const actual = projectTasks.reduce((sum, task) => {
      const weight = Math.max(task.estimatedHours, 1)
      const fractionOfObservedWindow = todayDay <= startDay ? (checkpoint >= todayDay ? 1 : 0) : Math.min(1, Math.max(0, (checkpoint - startDay) / (todayDay - startDay)))
      const observedProgress = checkpoint >= todayDay ? task.progressPercent : task.progressPercent * fractionOfObservedWindow
      return sum + observedProgress * weight
    }, 0) / totalWeight
    return { week: formatDateBR(week), plannedPercent: Math.min(100, Math.max(0, planned)), actualPercent: Math.min(100, Math.max(0, actual)) }
  })
}
