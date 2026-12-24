import { lazy, Suspense, useEffect, useState } from 'react'
import { GanttScheduleView } from './components/gantt/GanttScheduleView'
import { TaskDrawer } from './components/gantt/TaskDrawer'
import { Sidebar, type GanttModule } from './components/layout/Sidebar'
import { TopHeader } from './components/layout/TopHeader'
import { useGanttStore } from './hooks/useGanttStore'
import type { Project, ProjectPhase, ProjectTask } from './types/gantt'
import { calculateCriticalPath, formatDateBR, generateId } from './utils/ganttEngine'
import { downloadCsv } from './utils/exportCsv'

const DashboardView = lazy(() => import('./components/dashboard/DashboardView').then(module => ({ default: module.DashboardView })))
const ResourcesView = lazy(() => import('./components/resources/ResourcesView').then(module => ({ default: module.ResourcesView })))
const MilestonesRisksBudgetView = lazy(() => import('./components/governance/MilestonesRisksBudgetView').then(module => ({ default: module.MilestonesRisksBudgetView })))
const SettingsView = lazy(() => import('./components/settings/SettingsView').then(module => ({ default: module.SettingsView })))

export default function App() {
  const store = useGanttStore()
  const [activeModule, setActiveModule] = useState<GanttModule>('overview')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [drawerTask, setDrawerTask] = useState<ProjectTask | null>(null)
  const visibleModules: GanttModule[] = store.state.activeRole === 'pmo_admin' ? ['overview', 'gantt', 'resources', 'portfolio', 'settings'] : ['overview', 'gantt', 'resources', 'portfolio']
  const effectiveModule = visibleModules.includes(activeModule) ? activeModule : 'gantt'
  useEffect(() => { if (effectiveModule !== activeModule) setActiveModule(effectiveModule) }, [effectiveModule, activeModule])
  const activeProject = store.state.projects.find(project => project.id === store.state.activeProjectId) ?? store.state.projects[0]!
  const drawerProject = store.state.projects.find(project => project.id === (drawerTask?.projectId ?? activeProject.id)) ?? activeProject
  const projectTasks = store.state.tasks.filter(task => task.projectId === drawerProject.id)
  const criticalPath = calculateCriticalPath(projectTasks)
  const navigate = (module: GanttModule): void => { if (visibleModules.includes(module)) setActiveModule(module) }
  const openTask = (task: ProjectTask): void => { if (task.projectId !== store.state.activeProjectId) store.setActiveProjectId(task.projectId); setDrawerTask(task); setDrawerOpen(true) }
  const createTask = (): void => { if (store.state.activeRole !== 'pmo_admin') return; setDrawerTask(null); setDrawerOpen(true) }
  const saveTask = (task: ProjectTask, editing: boolean): boolean => { const saved = editing ? store.updateTask(task.id, task) : store.createTask(task); if (saved && !editing) setDrawerTask(task); return saved }
  const saveProject = (project: Project, editing: boolean): boolean => {
    if (store.state.activeRole !== 'pmo_admin') return false
    if (editing) return store.updateProject(project.id, project)
    const created = store.createProject(project)
    if (created) { const phase: ProjectPhase = { id: generateId('phs'), projectId: project.id, name: 'Planejamento e mobilização', order: 1 }; store.createPhase(phase) }
    return created
  }
  const exportProjectTasks = (): void => {
    const tasks = store.state.tasks.filter(task => task.projectId === activeProject.id)
    const path = calculateCriticalPath(tasks)
    const headers = ['Projeto', 'Cliente', 'Fase', 'Código', 'Tarefa', 'Responsável', 'Início', 'Término', 'Duração (dias)', 'Progresso (%)', 'Horas estimadas', 'Horas apontadas', 'Status', 'Caminho crítico', 'Folga (dias)']
    const rows = tasks.map(task => [activeProject.code, activeProject.clientName, store.state.phases.find(phase => phase.id === task.phaseId)?.name ?? '', task.code, task.title, store.state.members.find(member => member.id === task.assigneeId)?.name ?? '', formatDateBR(task.startDate), formatDateBR(task.endDate), path[task.id]?.durationDays ?? 0, task.progressPercent, task.estimatedHours, task.loggedHours, task.status, path[task.id]?.isCritical ? 'Sim' : 'Não', path[task.id]?.slackDays ?? 0])
    downloadCsv(`${activeProject.code.toLocaleLowerCase()}-cronograma.csv`, headers, rows)
  }
  return <div className="app-shell flex h-screen overflow-hidden bg-zinc-50 text-zinc-900"><Sidebar state={store.state} activeModule={effectiveModule} onNavigate={navigate} onRoleChange={store.setActiveRole} onProjectChange={store.setActiveProjectId} onMemberChange={store.setActiveMemberId} /><div className="flex min-w-0 flex-1 flex-col"><TopHeader state={store.state} module={effectiveModule} onOpenTask={openTask} onCreateTask={createTask} onExport={exportProjectTasks} onPrint={() => window.print()} /><main className="app-main min-h-0 flex-1 overflow-y-auto"><Suspense fallback={<div className="p-4 text-xs text-zinc-500">Carregando módulo…</div>}>
      {effectiveModule === 'gantt' && <GanttScheduleView state={store.state} project={activeProject} role={store.state.activeRole} onOpenTask={openTask} onCreateTask={createTask} />}
      {effectiveModule === 'overview' && <DashboardView state={store.state} role={store.state.activeRole} onOpenTask={openTask} onOpenSchedule={project => { store.setActiveProjectId(project.id); setActiveModule('gantt') }} onCreateProject={saveProject} onUpdateProject={saveProject} />}
      {effectiveModule === 'resources' && <ResourcesView state={store.state} role={store.state.activeRole} onCreateMember={member => store.createMember(member)} onUpdateMember={store.updateMember} onDeleteMember={store.deleteMember} />}
      {effectiveModule === 'portfolio' && <MilestonesRisksBudgetView state={store.state} role={store.state.activeRole} onOpenTask={openTask} onCreateRisk={risk => store.createRisk(risk)} onUpdateRisk={store.updateRisk} onDeleteRisk={store.deleteRisk} onUpdateProject={project => store.updateProject(project.id, project)} />}
      {effectiveModule === 'settings' && <SettingsView state={store.state} role={store.state.activeRole} onCreatePhase={phase => store.createPhase(phase)} onUpdatePhase={store.updatePhase} onDeletePhase={store.deletePhase} onUpdateWorkspace={store.updateWorkspace} onExportBackup={store.exportBackup} onImportBackup={store.importBackup} onReset={store.resetSeed} />}
    </Suspense></main></div>
    <TaskDrawer open={drawerOpen} task={drawerTask} project={drawerProject} phases={store.state.phases.filter(phase => phase.projectId === drawerProject.id)} members={store.state.members.filter(member => member.active)} projectTasks={projectTasks} criticalPath={criticalPath} role={store.state.activeRole} activeMemberId={store.state.activeMemberId} onClose={() => setDrawerOpen(false)} onSave={saveTask} onUpdateMyTask={store.updateMyTaskProgress} onDelete={store.deleteTask} />
  </div>
}
