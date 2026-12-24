# NVX Gantt Flow

**Gestão de projetos, cronograma Gantt, caminho crítico e capacidade de equipes.**

![React](https://img.shields.io/badge/React-19-20232A?logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss) ![Recharts](https://img.shields.io/badge/Recharts-3-22B5BF)

## Visão geral

O NVX Gantt Flow é uma plataforma B2B client-side para planejamento e acompanhamento de projetos. Reúne cronograma Gantt interativo, dependências Finish-to-Start, cálculo de caminho crítico (CPM), capacidade de recursos, marcos, riscos e controle de orçamento. A experiência combina padrões de produto encontrados em Linear, Asana Timeline e MS Project.

Os dados ficam no `localStorage` do navegador. O estado pode ser exportado e restaurado em JSON, e as visões operacionais oferecem exportação CSV em UTF-8 com BOM. O acesso é demonstrado por três perfis com permissões aplicadas também nas ações do store.

## Módulos

- **Visão Geral & Portfólio:** progresso ponderado, Curva S de planejado e realizado, alocação por membro, indicadores de projeto e tarefas críticas ou atrasadas. Os gráficos usam Recharts.
- **Cronograma Gantt & Dependências:** WBS agrupada por fase e sincronizada à timeline, escalas Dia/Semana/Mês, progresso nas barras, marcos, linha de hoje, folga CPM, filtros e impressão A4 paisagem.
- **Recursos & Capacidade:** horas alocadas e capacidade de quatro semanas, identificação de sobrecarga, filtros por departamento e manutenção de membros para PMO.
- **Marcos, Riscos & Orçamento:** acompanhamento de marcos, matriz de riscos com plano de mitigação e custo estimado/realizado por fase. A visualização financeira respeita o perfil de acesso.
- **Configurações & Backup:** manutenção das fases, parâmetros do workspace, exportação/importação validada de backup JSON e restauração dos dados de demonstração.

## Engenharia

- TypeScript estrito, com tipos de domínio organizados por responsabilidade e sem `any`.
- Motor determinístico CPM com cálculo de duração, datas cedo/tarde, folga total e detecção de dependências circulares.
- Motor de capacidade que consolida horas remanescentes por membro no horizonte de quatro semanas.
- Série semanal de progresso planejado e realizado para a Curva S.
- Guardas de RBAC no store, persistência local e validação estrutural e referencial ao importar backup.
- Carregamento sob demanda de módulos com `React.lazy` e `Suspense`; dependências centrais separadas por `manualChunks` do Vite.
- Exportação CSV com separador `;` e BOM UTF-8; impressão do cronograma em A4 paisagem.

## Perfis de acesso

| Perfil | Acesso |
| --- | --- |
| Gerente PMO | Consulta e manutenção de projetos, tarefas, fases, equipe, riscos, orçamento, workspace e backup. |
| Membro da Equipe | Consulta cronograma, progresso e capacidade; atualiza progresso, horas apontadas e status das próprias tarefas. Valores de orçamento e taxa horária ficam ocultos. |
| Cliente / Diretoria | Consulta projetos, cronograma, recursos, marcos, riscos e orçamento; pode exportar dados. Ações de edição e configurações ficam indisponíveis. |

## Estrutura do projeto

```text
src/
├── components/
│   ├── dashboard/       # Portfólio, Curva S e ProjectDrawer
│   ├── gantt/           # Cronograma, WBS e TaskDrawer
│   ├── governance/      # Marcos, riscos, orçamento e RiskDrawer
│   ├── layout/          # Sidebar e TopHeader
│   ├── resources/       # Capacidade e MemberDrawer
│   ├── settings/        # Fases, workspace e backup
│   └── ui/              # SlideOverDrawer
├── data/                # Dados demonstrativos do PMO
├── hooks/               # Store global e RBAC
├── types/               # Tipos de domínio
└── utils/               # CPM, métricas, formatação e CSV
```

## Como rodar localmente

```bash
git clone https://github.com/mvneves-dev/nvx-gantt-flow.git
cd nvx-gantt-flow
npm install
npm run dev
```

Para gerar a versão de produção:

```bash
npm run build
```

## Autor

**Marcus Vinícius Neves** · [github.com/mvneves-dev](https://github.com/mvneves-dev)
