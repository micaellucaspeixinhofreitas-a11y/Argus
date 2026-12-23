import { lazy } from 'react'
import { LuComponent, LuSparkles, LuWrench, LuImages } from 'react-icons/lu'

// Abas da área de criação de sites: este é o único lugar para adicionar, remover, renomear ou reordenar.
// Menu, rodapé, endereços e títulos do navegador saem todos daqui. O início (/) e a plataforma (/app) não dependem disto.
//
// Nova aba: acrescente um item abaixo. Sem "Page" ela mostra a tela "Em desenvolvimento", com o que está em "planned".
// Para lançar a aba, crie a página em src/pages/tabs/ e coloque em "Page".
export const tabs = [
  {
    path: '/componentes', label: 'Componentes', icon: LuComponent, Page: lazy(() => import('./pages/tabs/Components')),
    text: 'Botões, menus, cards, heros e fundos funcionando na tela, com o código pronto para copiar.',
  },
  {
    path: '/prompts', label: 'Prompts de IA', icon: LuSparkles,
    text: 'Um lugar para guardar e reaproveitar os prompts que você usa para criar sites.',
    planned: ['Prompts separados por etapa do site', 'Campos para trocar nome, cores e segmento', 'Copiar com um clique'],
  },
  {
    path: '/ferramentas', label: 'Ferramentas', icon: LuWrench,
    text: 'Pequenas ferramentas para resolver as tarefas do dia a dia de quem monta sites.',
    planned: ['Paletas de cores e degradês', 'Combinações de fontes', 'Ajuste de imagens para a web'],
  },
  {
    path: '/inspiracoes', label: 'Inspirações', icon: LuImages,
    text: 'Uma galeria de referências visuais para começar um site com uma direção clara.',
    planned: ['Referências por segmento e estilo', 'Coleções com as suas favoritas', 'Do visual para um prompt pronto'],
  },
]
