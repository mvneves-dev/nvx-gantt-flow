import { useSyncExternalStore } from 'react'
import type { GanttState, Project, ProjectPhase, ProjectRisk, ProjectTask, TeamMember, UserRole, Workspace } from '../types/gantt'
import { hasCircularDependency } from '../utils/ganttEngine'
import { seedData } from '../data/seedData'

const STORAGE_KEY = 'nvx-gantt-flow-v1'
const cloneSeed = (): GanttState => structuredClone(seedData)
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string'
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const isBool = (value: unknown): value is boolean => typeof value === 'boolean'
const isIsoDate = (value: unknown): value is string => isText(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T12:00:00Z`))
const isMember = (value: unknown): value is TeamMember => isRecord(value) && isText(value.id) && isText(value.name) && isText(value.roleTitle) && isText(value.email) && isText(value.department) && isNumber(value.weeklyCapacityHours) && isNumber(value.hourlyRate) && isBool(value.active)
const isProject = (value: unknown): value is Project => isRecord(value) && isText(value.id) && isText(value.code) && isText(value.name) && isText(value.clientName) && isText(value.managerId) && isIsoDate(value.startDate) && isIsoDate(value.targetEndDate) && isNumber(value.budgetPlanned) && isNumber(value.budgetSpent) && ['planejamento', 'em_andamento', 'em_risco', 'concluido'].includes(String(value.status)) && isText(value.description)
const isPhase = (value: unknown): value is ProjectPhase => isRecord(value) && isText(value.id) && isText(value.projectId) && isText(value.name) && isNumber(value.order)
const isTask = (value: unknown): value is ProjectTask => isRecord(value) && isText(value.id) && isText(value.code) && isText(value.projectId) && isText(value.phaseId) && isText(value.title) && isText(value.assigneeId) && isIsoDate(value.startDate) && isIsoDate(value.endDate) && isNumber(value.progressPercent) && isNumber(value.estimatedHours) && isNumber(value.loggedHours) && ['nao_iniciada', 'em_andamento', 'bloqueada', 'concluida'].includes(String(value.status)) && ['baixa', 'media', 'alta', 'critica'].includes(String(value.priority)) && isBool(value.isMilestone) && Array.isArray(value.dependencyIds) && value.dependencyIds.every(isText) && (value.notes === undefined || isText(value.notes))
const isRisk = (value: unknown): value is ProjectRisk => isRecord(value) && isText(value.id) && isText(value.code) && isText(value.projectId) && isText(value.title) && ['baixa', 'media', 'alta'].includes(String(value.probability)) && ['baixo', 'medio', 'alto'].includes(String(value.impact)) && isText(value.mitigationPlan) && isText(value.ownerId) && ['aberto', 'mitigado', 'fechado'].includes(String(value.status))
const isWorkspace = (value: unknown): value is Workspace => isRecord(value) && isText(value.name) && isText(value.organization) && isText(value.email) && isNumber(value.workingDaysPerWeek) && isNumber(value.defaultHourlyRate)
const isGanttState = (value: unknown): value is GanttState => isRecord(value) && isWorkspace(value.workspace) && ['pmo_admin', 'team_member', 'stakeholder'].includes(String(value.activeRole)) && isText(value.activeProjectId) && isText(value.activeMemberId) && Array.isArray(value.members) && value.members.every(isMember) && Array.isArray(value.projects) && value.projects.every(isProject) && Array.isArray(value.phases) && value.phases.every(isPhase) && Array.isArray(value.tasks) && value.tasks.every(isTask) && Array.isArray(value.risks) && value.risks.every(isRisk)
const readState = (): GanttState => {
  if (typeof window === 'undefined') return cloneSeed()
  try { const raw = window.localStorage.getItem(STORAGE_KEY); if (raw) { const parsed: unknown = JSON.parse(raw); if (isGanttState(parsed) && validReferences(parsed)) return parsed } } catch { /* usa os dados iniciais quando o armazenamento não puder ser lido */ }
  return cloneSeed()
}
let state = readState()
const listeners = new Set<() => void>()
const publish = (next: GanttState): void => { state = next; try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) } catch { /* mantém o estado em memória se o armazenamento estiver indisponível */ } listeners.forEach(listener => listener()) }
const canAdmin = (): boolean => state.activeRole === 'pmo_admin'
const validReferences = (candidate: GanttState): boolean => {
  const projectIds = new Set(candidate.projects.map(project => project.id)); const memberIds = new Set(candidate.members.map(member => member.id)); const taskIds = new Set(candidate.tasks.map(task => task.id))
  const phasesById = new Map(candidate.phases.map(phase => [phase.id, phase]))
  const taskReferencesValid = candidate.tasks.every(task => projectIds.has(task.projectId) && phasesById.get(task.phaseId)?.projectId === task.projectId && memberIds.has(task.assigneeId) && task.endDate >= task.startDate && task.progressPercent >= 0 && task.progressPercent <= 100 && task.estimatedHours >= 0 && task.loggedHours >= 0 && task.dependencyIds.every(id => taskIds.has(id) && candidate.tasks.find(dependency => dependency.id === id)?.projectId === task.projectId))
  const dependencyGraphValid = taskReferencesValid && candidate.tasks.every(task => task.dependencyIds.every(dependencyId => !hasCircularDependency(candidate.tasks, task.id, dependencyId)))
  return projectIds.has(candidate.activeProjectId) && memberIds.has(candidate.activeMemberId) && candidate.projects.every(project => memberIds.has(project.managerId) && project.startDate <= project.targetEndDate && project.budgetPlanned >= 0 && project.budgetSpent >= 0) && candidate.phases.every(phase => projectIds.has(phase.projectId)) && dependencyGraphValid && candidate.risks.every(risk => projectIds.has(risk.projectId) && memberIds.has(risk.ownerId))
}

export interface StoreActions {
  setActiveRole(role: UserRole): void; setActiveProjectId(projectId: string): void; setActiveMemberId(memberId: string): void
  createProject(project: Project): boolean; updateProject(projectId: string, changes: Partial<Project>): boolean; deleteProject(projectId: string): boolean
  createPhase(phase: ProjectPhase): boolean; updatePhase(phaseId: string, changes: Partial<ProjectPhase>): boolean; deletePhase(phaseId: string): boolean
  createTask(task: ProjectTask): boolean; updateTask(taskId: string, changes: Partial<ProjectTask>): boolean; deleteTask(taskId: string): boolean
  updateMyTaskProgress(taskId: string, progressPercent: number, loggedHours: number, status: ProjectTask['status']): boolean
  createMember(member: TeamMember): boolean; updateMember(memberId: string, changes: Partial<TeamMember>): boolean; deleteMember(memberId: string): boolean
  createRisk(risk: ProjectRisk): boolean; updateRisk(riskId: string, changes: Partial<ProjectRisk>): boolean; deleteRisk(riskId: string): boolean
  updateWorkspace(workspace: Workspace): boolean; exportBackup(): string | null; importBackup(json: string): boolean; resetSeed(): boolean
}
export interface GanttStore extends StoreActions { state: GanttState; permissions: { canAdmin: boolean; canUpdateOwnTasks: boolean; canReadBudget: boolean; canExport: boolean } }

const validateTask = (task: ProjectTask, otherTasks: ProjectTask[]): boolean => {
  if (!state.projects.some(project => project.id === task.projectId) || !state.phases.some(phase => phase.id === task.phaseId && phase.projectId === task.projectId) || !state.members.some(member => member.id === task.assigneeId)) return false
  if (task.endDate < task.startDate || task.progressPercent < 0 || task.progressPercent > 100 || task.estimatedHours < 0 || task.loggedHours < 0) return false
  if (new Set(task.dependencyIds).size !== task.dependencyIds.length || task.dependencyIds.some(id => id === task.id || !otherTasks.some(other => other.id === id && other.projectId === task.projectId))) return false
  return !task.dependencyIds.some(dependencyId => hasCircularDependency(otherTasks, task.id, dependencyId))
}

const actions: StoreActions = {
  setActiveRole(role) { publish({ ...state, activeRole: role }) },
  setActiveProjectId(projectId) { if (state.projects.some(project => project.id === projectId)) publish({ ...state, activeProjectId: projectId }) },
  setActiveMemberId(memberId) { if ((canAdmin() || state.activeRole === 'team_member') && state.members.some(member => member.id === memberId && member.active)) publish({ ...state, activeMemberId: memberId }) },
  createProject(project) { if (!canAdmin() || state.projects.some(item => item.id === project.id || item.code.toLocaleLowerCase() === project.code.toLocaleLowerCase()) || !state.members.some(member => member.id === project.managerId) || project.targetEndDate < project.startDate || project.budgetPlanned < 0 || project.budgetSpent < 0) return false; publish({ ...state, projects: [...state.projects, project] }); return true },
  updateProject(projectId, changes) { if (!canAdmin()) return false; const current = state.projects.find(project => project.id === projectId); if (!current) return false; const updated = { ...current, ...changes, id: projectId }; if (!state.members.some(member => member.id === updated.managerId) || updated.targetEndDate < updated.startDate || updated.budgetPlanned < 0 || updated.budgetSpent < 0 || state.projects.some(project => project.id !== projectId && project.code.toLocaleLowerCase() === updated.code.toLocaleLowerCase())) return false; publish({ ...state, projects: state.projects.map(project => project.id === projectId ? updated : project) }); return true },
  deleteProject(projectId) { if (!canAdmin() || state.projects.length <= 1 || !state.projects.some(project => project.id === projectId)) return false; const projects = state.projects.filter(project => project.id !== projectId); const phases = state.phases.filter(phase => phase.projectId !== projectId); const removedTasks = new Set(state.tasks.filter(task => task.projectId === projectId).map(task => task.id)); const tasks = state.tasks.filter(task => task.projectId !== projectId).map(task => ({ ...task, dependencyIds: task.dependencyIds.filter(id => !removedTasks.has(id)) })); const risks = state.risks.filter(risk => risk.projectId !== projectId); publish({ ...state, projects, phases, tasks, risks, activeProjectId: state.activeProjectId === projectId ? projects[0]!.id : state.activeProjectId }); return true },
  createPhase(phase) { if (!canAdmin() || state.phases.some(item => item.id === phase.id) || !state.projects.some(project => project.id === phase.projectId)) return false; publish({ ...state, phases: [...state.phases, phase] }); return true },
  updatePhase(phaseId, changes) { if (!canAdmin()) return false; const current = state.phases.find(phase => phase.id === phaseId); if (!current) return false; const updated = { ...current, ...changes, id: phaseId, projectId: current.projectId }; publish({ ...state, phases: state.phases.map(phase => phase.id === phaseId ? updated : phase) }); return true },
  deletePhase(phaseId) { if (!canAdmin() || state.tasks.some(task => task.phaseId === phaseId)) return false; publish({ ...state, phases: state.phases.filter(phase => phase.id !== phaseId) }); return true },
  createTask(task) { if (!canAdmin() || state.tasks.some(item => item.id === task.id || item.code.toLocaleLowerCase() === task.code.toLocaleLowerCase()) || !validateTask(task, state.tasks)) return false; publish({ ...state, tasks: [...state.tasks, task] }); return true },
  updateTask(taskId, changes) { if (!canAdmin()) return false; const current = state.tasks.find(task => task.id === taskId); if (!current) return false; const updated = { ...current, ...changes, id: taskId }; const otherTasks = state.tasks.filter(task => task.id !== taskId); if (otherTasks.some(task => task.code.toLocaleLowerCase() === updated.code.toLocaleLowerCase()) || !validateTask(updated, otherTasks)) return false; publish({ ...state, tasks: state.tasks.map(task => task.id === taskId ? updated : task) }); return true },
  deleteTask(taskId) { if (!canAdmin() || !state.tasks.some(task => task.id === taskId)) return false; publish({ ...state, tasks: state.tasks.filter(task => task.id !== taskId).map(task => ({ ...task, dependencyIds: task.dependencyIds.filter(id => id !== taskId) })) }); return true },
  updateMyTaskProgress(taskId, progressPercent, loggedHours, status) { if (state.activeRole !== 'team_member' || progressPercent < 0 || progressPercent > 100 || loggedHours < 0) return false; const current = state.tasks.find(task => task.id === taskId && task.assigneeId === state.activeMemberId); if (!current) return false; publish({ ...state, tasks: state.tasks.map(task => task.id === taskId ? { ...task, progressPercent, loggedHours, status } : task) }); return true },
  createMember(member) { if (!canAdmin() || state.members.some(item => item.id === member.id || item.email.toLocaleLowerCase() === member.email.toLocaleLowerCase()) || member.weeklyCapacityHours < 0 || member.hourlyRate < 0) return false; publish({ ...state, members: [...state.members, member] }); return true },
  updateMember(memberId, changes) { if (!canAdmin()) return false; const current = state.members.find(member => member.id === memberId); if (!current) return false; const updated = { ...current, ...changes, id: memberId }; if (updated.weeklyCapacityHours < 0 || updated.hourlyRate < 0 || state.members.some(member => member.id !== memberId && member.email.toLocaleLowerCase() === updated.email.toLocaleLowerCase())) return false; publish({ ...state, members: state.members.map(member => member.id === memberId ? updated : member) }); return true },
  deleteMember(memberId) { if (!canAdmin() || state.members.length <= 1 || !state.members.some(member => member.id === memberId) || state.projects.some(project => project.managerId === memberId) || state.tasks.some(task => task.assigneeId === memberId) || state.risks.some(risk => risk.ownerId === memberId)) return false; const members = state.members.filter(member => member.id !== memberId); publish({ ...state, members, activeMemberId: state.activeMemberId === memberId ? members[0]!.id : state.activeMemberId }); return true },
  createRisk(risk) { if (!canAdmin() || state.risks.some(item => item.id === risk.id || item.code.toLocaleLowerCase() === risk.code.toLocaleLowerCase()) || !state.projects.some(project => project.id === risk.projectId) || !state.members.some(member => member.id === risk.ownerId)) return false; publish({ ...state, risks: [...state.risks, risk] }); return true },
  updateRisk(riskId, changes) { if (!canAdmin()) return false; const current = state.risks.find(risk => risk.id === riskId); if (!current) return false; const updated = { ...current, ...changes, id: riskId }; if (!state.projects.some(project => project.id === updated.projectId) || !state.members.some(member => member.id === updated.ownerId) || state.risks.some(risk => risk.id !== riskId && risk.code.toLocaleLowerCase() === updated.code.toLocaleLowerCase())) return false; publish({ ...state, risks: state.risks.map(risk => risk.id === riskId ? updated : risk) }); return true },
  deleteRisk(riskId) { if (!canAdmin() || !state.risks.some(risk => risk.id === riskId)) return false; publish({ ...state, risks: state.risks.filter(risk => risk.id !== riskId) }); return true },
  updateWorkspace(workspace) { if (!canAdmin() || workspace.workingDaysPerWeek < 1 || workspace.workingDaysPerWeek > 7 || workspace.defaultHourlyRate < 0) return false; publish({ ...state, workspace }); return true },
  exportBackup() { return canAdmin() ? JSON.stringify(state, null, 2) : null },
  importBackup(json) { if (!canAdmin()) return false; try { const parsed: unknown = JSON.parse(json); if (!isGanttState(parsed) || !validReferences(parsed)) return false; publish(parsed); return true } catch { return false } },
  resetSeed() { if (!canAdmin()) return false; publish(cloneSeed()); return true },
}

export function useGanttStore(): GanttStore {
  const snapshot = useSyncExternalStore(listener => { listeners.add(listener); return () => listeners.delete(listener) }, () => state, () => state)
  const role = snapshot.activeRole
  return { state: snapshot, ...actions, permissions: { canAdmin: role === 'pmo_admin', canUpdateOwnTasks: role === 'team_member', canReadBudget: role !== 'team_member', canExport: true } }
}
