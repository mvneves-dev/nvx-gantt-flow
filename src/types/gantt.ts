export type UserRole = 'pmo_admin' | 'team_member' | 'stakeholder'
export type ProjectStatus = 'planejamento' | 'em_andamento' | 'em_risco' | 'concluido'
export type TaskStatus = 'nao_iniciada' | 'em_andamento' | 'bloqueada' | 'concluida'
export type TaskPriority = 'baixa' | 'media' | 'alta' | 'critica'
export type RiskProbability = 'baixa' | 'media' | 'alta'
export type RiskImpact = 'baixo' | 'medio' | 'alto'
export type RiskStatus = 'aberto' | 'mitigado' | 'fechado'

export interface TeamMember { id: string; name: string; roleTitle: string; email: string; department: string; weeklyCapacityHours: number; hourlyRate: number; active: boolean }
export interface Project { id: string; code: string; name: string; clientName: string; managerId: string; startDate: string; targetEndDate: string; budgetPlanned: number; budgetSpent: number; status: ProjectStatus; description: string }
export interface ProjectPhase { id: string; projectId: string; name: string; order: number }
export interface ProjectTask { id: string; code: string; projectId: string; phaseId: string; title: string; assigneeId: string; startDate: string; endDate: string; progressPercent: number; estimatedHours: number; loggedHours: number; status: TaskStatus; priority: TaskPriority; isMilestone: boolean; dependencyIds: string[]; notes?: string }
export interface ProjectRisk { id: string; code: string; projectId: string; title: string; probability: RiskProbability; impact: RiskImpact; mitigationPlan: string; ownerId: string; status: RiskStatus }
export interface Workspace { name: string; organization: string; email: string; workingDaysPerWeek: number; defaultHourlyRate: number }
export interface GanttState { workspace: Workspace; activeRole: UserRole; activeProjectId: string; activeMemberId: string; members: TeamMember[]; projects: Project[]; phases: ProjectPhase[]; tasks: ProjectTask[]; risks: ProjectRisk[] }
export interface CriticalPathMetrics { durationDays: number; earliestStartDay: number; earliestFinishDay: number; latestStartDay: number; latestFinishDay: number; slackDays: number; isCritical: boolean }
export interface ProjectSummary { progressPercent: number; taskCount: number; completedTaskCount: number; overdueTaskCount: number; criticalTaskCount: number; estimatedHours: number; loggedHours: number; budgetConsumptionPercent: number }
export interface ResourceWorkload { memberId: string; name: string; roleTitle: string; activeTaskCount: number; estimatedHours: number; weeklyCapacityHours: number; periodCapacityHours: number; utilizationPercent: number; overloaded: boolean }
export interface ProjectProgressPoint { week: string; plannedPercent: number; actualPercent: number }
