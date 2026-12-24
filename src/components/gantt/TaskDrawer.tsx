import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { AlertTriangle, Flag, Link2, Trash2 } from 'lucide-react'
import type { CriticalPathMetrics, Project, ProjectPhase, ProjectTask, TeamMember, UserRole } from '../../types/gantt'
import { formatBRL, formatDateBR, generateId, hasCircularDependency } from '../../utils/ganttEngine'
import { SlideOverDrawer } from '../ui/SlideOverDrawer'

interface TaskDrawerProps {
  open: boolean
  task: ProjectTask | null
  project: Project
  phases: ProjectPhase[]
  members: TeamMember[]
  projectTasks: ProjectTask[]
  criticalPath: Record<string, CriticalPathMetrics>
  role: UserRole
  activeMemberId: string
  onClose: () => void
  onSave: (task: ProjectTask, editing: boolean) => boolean
  onUpdateMyTask: (taskId: string, progress: number, loggedHours: number, status: ProjectTask['status']) => boolean
  onDelete: (taskId: string) => boolean
}
const statuses: ProjectTask['status'][] = ['nao_iniciada', 'em_andamento', 'bloqueada', 'concluida']
const priorities: ProjectTask['priority'][] = ['baixa', 'media', 'alta', 'critica']
const statusNames: Record<ProjectTask['status'], string> = { nao_iniciada: 'Não Iniciada', em_andamento: 'Em Andamento', bloqueada: 'Bloqueada', concluida: 'Concluída' }
const priorityNames: Record<ProjectTask['priority'], string> = { baixa: 'Baixa', media: 'Média', alta: 'Alta', critica: 'Crítica' }
const todayIso = (): string => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }
function makeTask(project: Project, phase: ProjectPhase | undefined, memberId: string, tasks: ProjectTask[]): ProjectTask {
  const nextCode = tasks.reduce((max, task) => Math.max(max, Number(task.code.match(/(\d+)$/)?.[1] ?? 0)), 0) + 1
  const date = todayIso()
  return { id: generateId('task'), code: `TSK-${String(nextCode).padStart(3, '0')}`, projectId: project.id, phaseId: phase?.id ?? '', title: '', assigneeId: memberId, startDate: date, endDate: date, progressPercent: 0, estimatedHours: 8, loggedHours: 0, status: 'nao_iniciada', priority: 'media', isMilestone: false, dependencyIds: [] }
}

export function TaskDrawer({ open, task, project, phases, members, projectTasks, criticalPath, role, activeMemberId, onClose, onSave, onUpdateMyTask, onDelete }: TaskDrawerProps) {
  const [form, setForm] = useState<ProjectTask>(() => task ?? makeTask(project, phases[0], activeMemberId, projectTasks))
  const [progress, setProgress] = useState(0); const [loggedHours, setLoggedHours] = useState(0); const [status, setStatus] = useState<ProjectTask['status']>('nao_iniciada')
  const [error, setError] = useState(''); const [confirmDelete, setConfirmDelete] = useState(false); const titleRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!open) return
    const initial = task ?? makeTask(project, phases[0], activeMemberId, projectTasks)
    setForm(initial); setProgress(initial.progressPercent); setLoggedHours(initial.loggedHours); setStatus(initial.status); setError(''); setConfirmDelete(false)
    if (!task) window.setTimeout(() => titleRef.current?.focus(), 40)
  }, [open, task, project, phases, activeMemberId, projectTasks])
  const editing = task !== null
  const isOwnTask = task?.assigneeId === activeMemberId
  const isAdmin = role === 'pmo_admin'
  const canUpdateProgress = role === 'team_member' && isOwnTask
  const metrics = task ? criticalPath[task.id] : undefined
  const dependencies = useMemo(() => projectTasks.filter(item => form.dependencyIds.includes(item.id)), [projectTasks, form.dependencyIds])
  const setField = <K extends keyof ProjectTask>(key: K, value: ProjectTask[K]): void => { setForm(current => ({ ...current, [key]: value })); setError('') }
  const inputClass = 'mt-1 h-9 w-full rounded-md border border-zinc-200 bg-white px-2.5 text-[13px] text-zinc-900 outline-none focus:border-zinc-400 disabled:bg-zinc-50 disabled:text-zinc-500'
  const toggleDependency = (candidate: ProjectTask): void => {
    const selected = form.dependencyIds.includes(candidate.id)
    if (!selected && hasCircularDependency(projectTasks, form.id, candidate.id)) return
    setField('dependencyIds', selected ? form.dependencyIds.filter(id => id !== candidate.id) : [...form.dependencyIds, candidate.id])
  }
  const save = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (!form.title.trim()) { setError('Informe um título para a tarefa.'); return }
    if (form.endDate < form.startDate) { setError('A data de término deve ser igual ou posterior à data de início.'); return }
    if (projectTasks.some(item => item.id !== form.id && item.code.toLocaleLowerCase() === form.code.toLocaleLowerCase())) { setError('Já existe uma tarefa com este código no projeto.'); return }
    if (form.dependencyIds.some(dependencyId => hasCircularDependency(projectTasks, form.id, dependencyId))) { setError('Uma dependência selecionada cria um ciclo. Revise os vínculos.'); return }
    if (onSave({ ...form, title: form.title.trim(), code: form.code.trim().toUpperCase() }, editing)) onClose()
    else setError('Não foi possível salvar. Confira fase, responsável e dependências.')
  }
  const saveProgress = (): void => {
    if (!task) return
    if (progress < 0 || progress > 100 || loggedHours < 0) { setError('Use progresso entre 0% e 100% e horas iguais ou maiores que zero.'); return }
    if (onUpdateMyTask(task.id, progress, loggedHours, status)) onClose()
    else setError('Não foi possível atualizar a tarefa.')
  }
  const remove = (): void => { if (task && onDelete(task.id)) onClose(); else setError('Não foi possível excluir esta tarefa.') }
  return <SlideOverDrawer open={open} title={task ? (isAdmin ? 'Editar tarefa' : 'Detalhe da tarefa') : 'Nova tarefa'} description={task ? `${task.code} · ${statusNames[task.status]}` : 'Nova atividade no cronograma do projeto'} onClose={onClose} footer={<>
    <button type="button" onClick={onClose} className="h-8 rounded-md border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50">Fechar</button>
    {isAdmin && task && (confirmDelete ? <span className="flex items-center gap-1"><span className="text-[11px] text-zinc-500">Excluir tarefa?</span><button type="button" onClick={remove} className="h-8 rounded-md bg-zinc-900 px-2 text-xs text-white">Confirmar</button><button type="button" onClick={() => setConfirmDelete(false)} className="h-8 rounded-md px-2 text-xs text-zinc-600">Cancelar</button></span> : <button type="button" onClick={() => setConfirmDelete(true)} className="mr-auto inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs text-zinc-500 hover:bg-zinc-100"><Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />Excluir</button>)}
    {isAdmin && <button type="submit" form="task-form" className="h-8 rounded-md bg-zinc-900 px-3 text-xs font-medium text-white hover:bg-zinc-800">Salvar tarefa</button>}
    {canUpdateProgress && <button type="button" onClick={saveProgress} className="h-8 rounded-md bg-zinc-900 px-3 text-xs font-medium text-white hover:bg-zinc-800">Atualizar progresso</button>}
  </>}>
    <form id="task-form" onSubmit={save} className="space-y-4">
      <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/60 p-3"><div className="flex items-start justify-between gap-2"><div><p className="font-mono text-[11px] tabular-nums text-zinc-500">{task?.code ?? form.code} · {project.code}</p><p className="mt-0.5 text-xs font-medium text-zinc-800">{project.name}</p></div>{metrics && <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2 py-0.5 text-[10px] font-medium text-zinc-700"><span className={`h-1.5 w-1.5 rounded-full ${metrics.isCritical ? 'bg-red-500' : 'bg-zinc-300'}`} />{metrics.isCritical ? 'Caminho Crítico' : `${metrics.slackDays}d de folga`}</span>}</div>{task && <div className="mt-2 grid grid-cols-3 gap-2 border-t border-zinc-200/70 pt-2 text-[10px]"><div><p className="text-zinc-500">Duração</p><p className="font-mono tabular-nums text-zinc-800">{metrics?.durationDays ?? 0}d</p></div><div><p className="text-zinc-500">Folga total</p><p className="font-mono tabular-nums text-zinc-800">{metrics?.slackDays ?? 0}d</p></div><div><p className="text-zinc-500">Orçamento do projeto</p><p className="font-mono tabular-nums text-zinc-800">{role === 'team_member' ? 'Restrito' : formatBRL(project.budgetPlanned)}</p></div></div>}</div>
      {isAdmin ? <>
        <div className="grid grid-cols-2 gap-3"><label className="col-span-2 text-xs font-medium text-zinc-700">Título<input ref={titleRef} required value={form.title} onChange={event => setField('title', event.target.value)} className={inputClass} placeholder="Ex.: Validar contrato de integração" /></label><label className="text-xs font-medium text-zinc-700">Fase<select required value={form.phaseId} onChange={event => setField('phaseId', event.target.value)} className={inputClass}>{phases.map(phase => <option key={phase.id} value={phase.id}>{phase.order}. {phase.name}</option>)}</select></label><label className="text-xs font-medium text-zinc-700">Responsável<select required value={form.assigneeId} onChange={event => setField('assigneeId', event.target.value)} className={inputClass}>{members.map(member => <option key={member.id} value={member.id}>{member.name}</option>)}</select></label><label className="text-xs font-medium text-zinc-700">Início<input type="date" required value={form.startDate} onChange={event => setField('startDate', event.target.value)} className={`${inputClass} font-mono`} /></label><label className="text-xs font-medium text-zinc-700">Término<input type="date" required value={form.endDate} onChange={event => setField('endDate', event.target.value)} className={`${inputClass} font-mono`} /></label><label className="text-xs font-medium text-zinc-700">Progresso (%)<input type="number" min="0" max="100" value={form.progressPercent} onChange={event => setField('progressPercent', Number(event.target.value))} className={`${inputClass} font-mono tabular-nums`} /></label><label className="text-xs font-medium text-zinc-700">Prioridade<select value={form.priority} onChange={event => setField('priority', event.target.value as ProjectTask['priority'])} className={inputClass}>{priorities.map(priority => <option key={priority} value={priority}>{priorityNames[priority]}</option>)}</select></label><label className="text-xs font-medium text-zinc-700">Horas estimadas<input type="number" min="0" step="0.5" value={form.estimatedHours} onChange={event => setField('estimatedHours', Number(event.target.value))} className={`${inputClass} font-mono tabular-nums`} /></label><label className="text-xs font-medium text-zinc-700">Horas apontadas<input type="number" min="0" step="0.5" value={form.loggedHours} onChange={event => setField('loggedHours', Number(event.target.value))} className={`${inputClass} font-mono tabular-nums`} /></label><label className="col-span-2 text-xs font-medium text-zinc-700">Status<select value={form.status} onChange={event => setField('status', event.target.value as ProjectTask['status'])} className={inputClass}>{statuses.map(value => <option key={value} value={value}>{statusNames[value]}</option>)}</select></label><label className="col-span-2 flex items-center gap-2 text-xs text-zinc-700"><input type="checkbox" checked={form.isMilestone} onChange={event => setField('isMilestone', event.target.checked)} className="accent-zinc-900" /><Flag className="h-3.5 w-3.5 text-zinc-500" strokeWidth={1.75} />Marco (Milestone)</label></div>
        <section className="border-t border-zinc-100 pt-3"><h3 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-500"><Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />Dependências (Finish-to-Start)</h3><div className="max-h-40 space-y-1 overflow-y-auto rounded-md border border-zinc-200 p-2">{projectTasks.filter(item => item.id !== form.id).map(candidate => { const cycle = hasCircularDependency(projectTasks, form.id, candidate.id); const checked = form.dependencyIds.includes(candidate.id); return <label key={candidate.id} className={`flex items-center gap-2 rounded px-1.5 py-1 text-[11px] ${cycle && !checked ? 'text-zinc-400' : 'text-zinc-700 hover:bg-zinc-50'}`}><input type="checkbox" checked={checked} disabled={cycle && !checked} onChange={() => toggleDependency(candidate)} className="accent-zinc-900" /><span className="font-mono tabular-nums text-zinc-500">{candidate.code}</span><span className="min-w-0 flex-1 truncate">{candidate.title}</span>{cycle && !checked && <span className="text-[10px] text-amber-700">Ciclo</span>}</label> })}{projectTasks.length <= 1 && <p className="py-2 text-center text-[11px] text-zinc-500">Nenhuma tarefa disponível para vincular.</p>}</div></section>
        <label className="block text-xs font-medium text-zinc-700">Notas<textarea rows={3} value={form.notes ?? ''} onChange={event => setField('notes', event.target.value)} className="mt-1 w-full resize-y rounded-md border border-zinc-200 bg-white px-2.5 py-2 text-[13px] outline-none focus:border-zinc-400" /></label>
      </> : <>
        <section><h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">Detalhes da tarefa</h3><dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs"><div className="col-span-2"><dt className="text-[10px] text-zinc-500">Atividade</dt><dd className="font-medium text-zinc-900">{task?.title}</dd></div><div><dt className="text-[10px] text-zinc-500">Fase</dt><dd className="text-zinc-800">{phases.find(phase => phase.id === task?.phaseId)?.name}</dd></div><div><dt className="text-[10px] text-zinc-500">Responsável</dt><dd className="text-zinc-800">{members.find(member => member.id === task?.assigneeId)?.name}</dd></div><div><dt className="text-[10px] text-zinc-500">Período</dt><dd className="font-mono tabular-nums text-zinc-800">{task ? `${formatDateBR(task.startDate)} – ${formatDateBR(task.endDate)}` : ''}</dd></div><div><dt className="text-[10px] text-zinc-500">Prioridade / Status</dt><dd className="text-zinc-800">{task ? `${priorityNames[task.priority]} · ${statusNames[task.status]}` : ''}</dd></div><div><dt className="text-[10px] text-zinc-500">Horas</dt><dd className="font-mono tabular-nums text-zinc-800">{task?.loggedHours}h / {task?.estimatedHours}h</dd></div><div><dt className="text-[10px] text-zinc-500">Orçamento do projeto</dt><dd className="font-mono tabular-nums text-zinc-800">{role === 'team_member' ? 'Restrito' : formatBRL(project.budgetPlanned)}</dd></div></dl></section>
        <section className="border-t border-zinc-100 pt-3"><h3 className="mb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">Dependências</h3>{dependencies.length ? <ul className="space-y-1">{dependencies.map(dependency => <li key={dependency.id} className="flex items-center gap-2 text-[11px] text-zinc-700"><span className="font-mono tabular-nums text-zinc-500">{dependency.code}</span><span className="truncate">{dependency.title}</span></li>)}</ul> : <p className="text-xs text-zinc-500">Nenhuma dependência vinculada.</p>}</section>
        {task?.notes && <section className="border-t border-zinc-100 pt-3"><h3 className="mb-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">Notas</h3><p className="whitespace-pre-wrap text-xs text-zinc-700">{task.notes}</p></section>}
        {canUpdateProgress && <section className="space-y-3 rounded-lg border border-zinc-200/80 bg-zinc-50/60 p-3"><h3 className="text-[11px] font-medium uppercase tracking-wider text-zinc-600">Atualização da minha tarefa</h3><label className="block text-xs font-medium text-zinc-700">Progresso <span className="font-mono tabular-nums">{progress}%</span><input type="range" min="0" max="100" value={progress} onChange={event => setProgress(Number(event.target.value))} className="mt-2 w-full accent-zinc-900" /></label><div className="grid grid-cols-2 gap-2"><label className="text-xs font-medium text-zinc-700">Horas apontadas<input type="number" min="0" step="0.5" value={loggedHours} onChange={event => setLoggedHours(Number(event.target.value))} className={`${inputClass} font-mono tabular-nums`} /></label><label className="text-xs font-medium text-zinc-700">Status<select value={status} onChange={event => setStatus(event.target.value as ProjectTask['status'])} className={inputClass}>{statuses.map(value => <option key={value} value={value}>{statusNames[value]}</option>)}</select></label></div></section>}
      </>}
      {error && <p role="alert" className="flex items-start gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2 text-xs text-amber-800"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />{error}</p>}
    </form>
  </SlideOverDrawer>
}
