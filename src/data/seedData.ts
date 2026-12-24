import type { GanttState, Project, ProjectPhase, ProjectRisk, ProjectTask, TeamMember } from '../types/gantt'
import { addDays } from '../utils/ganttEngine'

const today = (): string => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }
const dateAt = (offset: number): string => addDays(today(), offset)

const members: TeamMember[] = [
  { id: 'mem-cloud', name: 'Mateus Azevedo', roleTitle: 'Arquiteto Cloud', email: 'mateus.azevedo@nvxpmo.com.br', department: 'Arquitetura', weeklyCapacityHours: 40, hourlyRate: 245, active: true },
  { id: 'mem-lead', name: 'Ana Luiza Martins', roleTitle: 'Tech Lead', email: 'ana.martins@nvxpmo.com.br', department: 'Engenharia', weeklyCapacityHours: 40, hourlyRate: 220, active: true },
  { id: 'mem-front', name: 'Rafael Nogueira', roleTitle: 'Dev Frontend', email: 'rafael.nogueira@nvxpmo.com.br', department: 'Engenharia', weeklyCapacityHours: 40, hourlyRate: 165, active: true },
  { id: 'mem-back', name: 'Camila Ribeiro', roleTitle: 'Dev Backend', email: 'camila.ribeiro@nvxpmo.com.br', department: 'Engenharia', weeklyCapacityHours: 40, hourlyRate: 175, active: true },
  { id: 'mem-qa', name: 'Bruno Almeida', roleTitle: 'QA Lead', email: 'bruno.almeida@nvxpmo.com.br', department: 'Qualidade', weeklyCapacityHours: 40, hourlyRate: 150, active: true },
  { id: 'mem-design', name: 'Fernanda Martins', roleTitle: 'Product Designer', email: 'fernanda.martins@nvxpmo.com.br', department: 'Produto', weeklyCapacityHours: 40, hourlyRate: 180, active: true },
]

const projects: Project[] = [
  { id: 'prj-001', code: 'PRJ-001', name: 'Migração ERP Cloud & API Gateway', clientName: 'Grupo Horizonte Logística', managerId: 'mem-lead', startDate: dateAt(-21), targetEndDate: dateAt(35), budgetPlanned: 1_280_000, budgetSpent: 486_500, status: 'em_andamento', description: 'Modernização da camada de integração e migração dos serviços corporativos para ambiente cloud.' },
  { id: 'prj-002', code: 'PRJ-002', name: 'Portal B2B de Autoatendimento', clientName: 'Cooperativa ValeSul', managerId: 'mem-lead', startDate: dateAt(-14), targetEndDate: dateAt(21), budgetPlanned: 640_000, budgetSpent: 372_800, status: 'em_risco', description: 'Portal de pedidos, consulta de contratos e acompanhamento de solicitações para clientes empresariais.' },
  { id: 'prj-003', code: 'PRJ-003', name: 'Implantação Data Lake & BI', clientName: 'Rede Mercantil Cerrado', managerId: 'mem-cloud', startDate: dateAt(7), targetEndDate: dateAt(35), budgetPlanned: 890_000, budgetSpent: 72_000, status: 'planejamento', description: 'Fundação analítica para consolidar dados comerciais, operacionais e financeiros.' },
]

const phases: ProjectPhase[] = [
  { id: 'ph-001', projectId: 'prj-001', name: 'Descoberta & Arquitetura', order: 1 }, { id: 'ph-002', projectId: 'prj-001', name: 'Fundação Cloud', order: 2 }, { id: 'ph-003', projectId: 'prj-001', name: 'Integração & Go-live', order: 3 },
  { id: 'ph-004', projectId: 'prj-002', name: 'Descoberta do Produto', order: 1 }, { id: 'ph-005', projectId: 'prj-002', name: 'Construção & Validação', order: 2 }, { id: 'ph-006', projectId: 'prj-002', name: 'Piloto B2B', order: 3 },
  { id: 'ph-007', projectId: 'prj-003', name: 'Estratégia de Dados', order: 1 }, { id: 'ph-008', projectId: 'prj-003', name: 'Plataforma & Ingestão', order: 2 }, { id: 'ph-009', projectId: 'prj-003', name: 'Modelagem & Consumo', order: 3 },
]

function task(id: string, projectId: string, phaseId: string, title: string, assigneeId: string, start: number, end: number, progressPercent: number, estimatedHours: number, loggedHours: number, status: ProjectTask['status'], priority: ProjectTask['priority'], dependencyIds: string[] = [], isMilestone = false, notes?: string): ProjectTask {
  return { id, code: `T-${id.slice(-3).toUpperCase()}`, projectId, phaseId, title, assigneeId, startDate: dateAt(start), endDate: dateAt(end), progressPercent, estimatedHours, loggedHours, status, priority, dependencyIds, isMilestone, ...(notes ? { notes } : {}) }
}

const tasks: ProjectTask[] = [
  task('task-001', 'prj-001', 'ph-001', 'Inventário de integrações do ERP', 'mem-lead', -21, -18, 100, 32, 34, 'concluida', 'alta'),
  task('task-002', 'prj-001', 'ph-001', 'Arquitetura alvo e desenho de conectividade', 'mem-cloud', -17, -13, 100, 40, 38, 'concluida', 'critica', ['task-001']),
  task('task-003', 'prj-001', 'ph-001', 'Modelo de identidade e política de acesso', 'mem-cloud', -14, -9, 70, 36, 29, 'em_andamento', 'alta', ['task-002']),
  task('task-004', 'prj-001', 'ph-002', 'Provisionamento de contas e redes cloud', 'mem-cloud', -12, -7, 100, 48, 46, 'concluida', 'critica', ['task-002']),
  task('task-005', 'prj-001', 'ph-002', 'Configuração do API Gateway e observabilidade', 'mem-back', -6, 0, 55, 64, 42, 'em_andamento', 'critica', ['task-003', 'task-004']),
  task('task-006', 'prj-001', 'ph-002', 'Migração do ERP para ambiente de homologação', 'mem-cloud', 1, 6, 0, 72, 0, 'nao_iniciada', 'critica', ['task-005']),
  task('task-007', 'prj-001', 'ph-003', 'Carga inicial e reconciliação de dados', 'mem-back', 7, 13, 0, 88, 8, 'bloqueada', 'alta', ['task-006'], false, 'Aguardando ambiente de homologação e janela de extração do cliente.'),
  task('task-008', 'prj-001', 'ph-003', 'Integração de pedidos e faturamento', 'mem-back', 7, 17, 25, 80, 21, 'em_andamento', 'alta', ['task-006']),
  task('task-009', 'prj-001', 'ph-003', 'Testes integrados e aceite do usuário-chave', 'mem-qa', 18, 23, 0, 56, 0, 'nao_iniciada', 'alta', ['task-007', 'task-008']),
  task('task-010', 'prj-001', 'ph-003', 'Plano de cutover e contingência', 'mem-lead', 24, 28, 0, 32, 0, 'nao_iniciada', 'critica', ['task-009']),
  task('task-011', 'prj-001', 'ph-003', 'Entrada em produção', 'mem-lead', 29, 29, 0, 8, 0, 'nao_iniciada', 'critica', ['task-010'], true),
  task('task-012', 'prj-001', 'ph-003', 'Estabilização assistida e encerramento', 'mem-qa', 30, 32, 0, 24, 0, 'nao_iniciada', 'media', ['task-011']),
  task('task-013', 'prj-002', 'ph-004', 'Mapeamento da jornada de compra corporativa', 'mem-design', -14, -10, 100, 36, 34, 'concluida', 'alta'),
  task('task-014', 'prj-002', 'ph-004', 'Protótipo navegável e validação com clientes', 'mem-design', -9, -6, 100, 40, 42, 'concluida', 'alta', ['task-013']),
  task('task-015', 'prj-002', 'ph-005', 'Integração de catálogo e condições comerciais', 'mem-back', -5, -2, 60, 72, 68, 'em_andamento', 'critica', ['task-014'], false, 'Atraso controlado por revisão do contrato de integração do catálogo.'),
  task('task-016', 'prj-002', 'ph-005', 'Testes de jornada e homologação comercial', 'mem-qa', 1, 5, 0, 40, 0, 'nao_iniciada', 'alta', ['task-015']),
  task('task-017', 'prj-002', 'ph-006', 'Início do piloto com contas estratégicas', 'mem-lead', 8, 8, 0, 8, 0, 'nao_iniciada', 'critica', ['task-016'], true),
  task('task-018', 'prj-003', 'ph-007', 'Kick-off e aprovação do escopo analítico', 'mem-cloud', 7, 7, 0, 8, 0, 'nao_iniciada', 'alta', [], true),
  task('task-019', 'prj-003', 'ph-008', 'Conectores para ERP, PDV e e-commerce', 'mem-back', 8, 13, 0, 56, 0, 'nao_iniciada', 'alta', ['task-018']),
  task('task-020', 'prj-003', 'ph-008', 'Camadas de ingestão e qualidade de dados', 'mem-cloud', 14, 21, 0, 72, 0, 'nao_iniciada', 'critica', ['task-019']),
  task('task-021', 'prj-003', 'ph-009', 'Modelo dimensional e catálogo de métricas', 'mem-design', 22, 29, 0, 64, 0, 'nao_iniciada', 'alta', ['task-020']),
  task('task-022', 'prj-003', 'ph-009', 'Painéis executivos e transferência operacional', 'mem-front', 30, 35, 0, 48, 0, 'nao_iniciada', 'media', ['task-021']),
]

const risks: ProjectRisk[] = [
  { id: 'risk-001', code: 'RSK-001', projectId: 'prj-001', title: 'Janela de indisponibilidade do ERP não aprovada', probability: 'media', impact: 'alto', mitigationPlan: 'Reservar duas janelas alternativas com Operações e manter plano de retorno testado.', ownerId: 'mem-lead', status: 'aberto' },
  { id: 'risk-002', code: 'RSK-002', projectId: 'prj-001', title: 'Volume de dados acima da estimativa de migração', probability: 'media', impact: 'medio', mitigationPlan: 'Executar amostra de carga e validar tempos de reconciliação no ambiente de homologação.', ownerId: 'mem-cloud', status: 'mitigado' },
  { id: 'risk-003', code: 'RSK-003', projectId: 'prj-002', title: 'Contrato do catálogo comercial em revisão', probability: 'alta', impact: 'alto', mitigationPlan: 'Alinhar versão mínima do contrato com a equipe comercial e registrar critérios de aceite.', ownerId: 'mem-back', status: 'aberto' },
  { id: 'risk-004', code: 'RSK-004', projectId: 'prj-002', title: 'Disponibilidade dos clientes para o piloto', probability: 'baixa', impact: 'medio', mitigationPlan: 'Confirmar contas participantes e suplentes antes do início da homologação.', ownerId: 'mem-lead', status: 'aberto' },
  { id: 'risk-005', code: 'RSK-005', projectId: 'prj-003', title: 'Acesso a dados históricos do PDV', probability: 'media', impact: 'alto', mitigationPlan: 'Formalizar acesso com Segurança da Informação durante a etapa de descoberta.', ownerId: 'mem-cloud', status: 'aberto' },
]

export const seedData: GanttState = {
  workspace: { name: 'NVX PMO & Engenharia', organization: 'NVX PMO & Engenharia Ltda.', email: 'pmo@nvxengenharia.com.br', workingDaysPerWeek: 5, defaultHourlyRate: 185 },
  activeRole: 'pmo_admin', activeProjectId: 'prj-001', activeMemberId: 'mem-lead', members, projects, phases, tasks, risks,
}
