# Rotina temporária: monta a biblioteca de componentes a partir dos repositórios dos autores e grava os vídeos.
import re,os,json,glob,shutil,subprocess,sys,collections
T='/tmp/autores/'; OUT='src/library/originals/'
REPO={
'magic-ui':('Magic UI','magicuidesign/magicui','60fd1de05a376ba016ac1e8ec813016263a2d7da','apps/www/','LICENSE.md','styles/globals.css'),
'fancy':('Fancy Components','danielpetho/fancy','adde0decb77b0e7e12886f9bbdab9eee1660fae5','src/','LICENSE','app/globals.css'),
'motion-primitives':('Motion Primitives','ibelick/motion-primitives','120f64f6ca60348e251f929e9c81f11ccbe45eda','','LICENCE.md','app/globals.css'),
'kokonut':('Kokonut UI','kokonut-labs/kokonutui','a276c2b022ad0e6ae1fcf534f182266c73681519','','LICENSE','app/globals.css'),
'ui-layouts':('UI Layouts','ui-layouts/uilayouts','2da20b7a260daf700c2db4c1ea34b9e64a22825d','apps/ui-layout/','LICENSE','app/globals.css')}
ROOT={k:T+k+'/'+v[3] for k,v in REPO.items()}
LISTA='''
g:animated-circular-progress-bar|Animated Circular Progress Bar|animacoes|Minimalista|Anel que se enche conforme o progresso avança.|t6
g:animated-gradient-text|Animated Gradient Text|textos|Vibrante|Etiqueta com degradê que corre pelo texto e pela borda.|t5z2.5
g:animated-grid-pattern|Animated Grid Pattern|fundos|Minimalista|Grade em que quadrados acendem e apagam ao acaso.|t6
g:animated-list|Animated List|cards|Vibrante|Notificações entram uma a uma e empurram as outras.|t9
g:aurora-text|Aurora Text|textos|Vibrante|Texto preenchido por cores que se misturam como uma aurora.|t6z2
g:bento|Bento Grid|cards|Minimalista|Painel de recursos em blocos de tamanhos diferentes, cada um com sua animação.|s8
g:border-beam|Border Beam|cards|Luminoso|Um feixe de luz percorre a borda do cartão.|t6z1.5
g:comic-text|Comic Text|textos|Vibrante|Texto com cara de história em quadrinhos.|t4z2
g:confetti|Confetti|animacoes|Vibrante|Confetes estouram na tela na hora da comemoração.|h5
g:dia-text-reveal|Dia Text Reveal|textos|Vibrante|Uma faixa colorida passa e revela o texto.|t5z2.5
g:dither-card|Dither Card|cards|Minimalista|Cartões com imagem pontilhada em movimento.|m6
g:dock|Dock|menus|Minimalista|Barra de ícones que crescem perto do mouse, como no Mac.|m6z1.5
g:dotted-map|Dotted Map|fundos|Minimalista|Mapa-múndi de pontos com cidades marcadas.|t5
g:file-tree|File Tree|menus|Minimalista|Árvore de pastas e arquivos que abre e fecha.|c7z1.4
g:flickering-grid|Flickering Grid|fundos|Luminoso|Grade de quadradinhos que piscam ao acaso.|t5
g:floating-3d-particles|Floating 3D Particles|fundos|Luminoso|Partículas flutuam em profundidade atrás do conteúdo.|t6
g:glare-hover|Glare Hover|cards|Luminoso|Um reflexo atravessa o cartão quando o mouse passa.|h5z1.4
g:hexagon-pattern|Hexagon Pattern|fundos|Minimalista|Fundo de hexágonos com alguns destacados.|t3
g:highlighter|Highlighter|textos|Vibrante|Marca-texto e sublinhado desenhados à mão.|t5z1.6
g:hyper-text|Hyper Text|textos|Minimalista|As letras se embaralham quando o mouse passa.|h5z2
g:icon-cloud|Icon Cloud|animacoes|Vibrante|Nuvem de ícones em 3D que gira sozinha.|t6z1.4
g:interactive-grid-pattern|Interactive Grid Pattern|fundos|Minimalista|Os quadrados da grade acendem por onde o mouse passa.|m6
g:interactive-hover-button|Interactive Hover Button|botoes|Minimalista|O fundo cresce e o texto troca por uma seta.|h4z2.5
g:kinetic-text|Kinetic Text|textos|Minimalista|As letras engrossam perto do mouse.|m6
g:lens|Lens|galerias|Minimalista|Lupa que aumenta a foto embaixo do mouse.|m6
g:light-rays|Light Rays|fundos|Luminoso|Raios de luz descem suaves do alto.|t6
g:line-shadow-text|Line Shadow Text|textos|Minimalista|Texto com sombra feita de linhas em movimento.|t5z1.6
g:magic-card|Magic Card|cards|Luminoso|Uma luz segue o mouse por dentro do cartão.|m6z1.5
g:marquee|Marquee|animacoes|Minimalista|Depoimentos correm em duas direções e param com o mouse em cima.|t8
g:marquee-3d|Marquee 3D|animacoes|Vibrante|Colunas de depoimentos correm inclinadas em 3D.|t8
g:marquee-reviews|Marquee Reviews|animacoes|Minimalista|Mural de avaliações em colunas que sobem e descem.|t8
g:meteors|Meteors|fundos|Luminoso|Chuva de meteoros atrás do conteúdo.|t6
g:morphing-text|Morphing Text|textos|Minimalista|Uma palavra derrete e vira outra.|t8
g:neon-gradient-card|Neon Gradient Card|cards|Luminoso|Cartão com borda e brilho de neon.|t5
g:number-ticker|Number Ticker|textos|Minimalista|O número sobe contando até o valor final.|t4z1.5
g:orbiting-circles|Orbiting Circles|animacoes|Vibrante|Ícones giram em órbitas ao redor do centro.|t8
g:particles|Particles|fundos|Minimalista|Partículas que flutuam e reagem ao mouse.|m6
g:pulsating-button|Pulsating Button|botoes|Minimalista|Botão que pulsa para chamar o clique.|t4z2.5
g:rainbow-button|Rainbow Button|botoes|Vibrante|Botão com um arco-íris que corre pela base.|t4z2.5
g:retro-grid|Retro Grid|fundos|Luminoso|Grade em perspectiva que avança, estilo anos 80.|t6
g:ripple|Ripple|fundos|Minimalista|Círculos se abrem a partir do centro.|t6
g:ripple-button|Ripple Button|botoes|Minimalista|O clique espalha uma onda dentro do botão.|c5z2.5
g:scroll-based-velocity|Scroll Based Velocity|textos|Minimalista|Texto gigante que corre mais rápido conforme a rolagem.|t6
g:shimmer-button|Shimmer Button|botoes|Luminoso|Um brilho dá a volta na borda do botão.|t5z2.5
g:shine-border|Shine Border|cards|Luminoso|Borda colorida que brilha em volta do cartão.|t7z1.5
g:sparkles-text|Sparkles Text|textos|Vibrante|Estrelinhas piscam em volta do texto.|t5z1.6
g:spinning-text|Spinning Text|textos|Minimalista|Frase em círculo que gira sem parar.|t6z2
g:terminal|Terminal|animacoes|Minimalista|Terminal que digita os comandos sozinho.|t9z1.3
g:text-3d-flip|Text 3D Flip|textos|Minimalista|As letras giram em 3D quando o mouse passa.|m5
g:text-animate|Text Animate|textos|Minimalista|O texto aparece letra por letra, saindo do desfoque.|t2z2.5
g:text-reveal|Text Reveal|textos|Minimalista|As palavras acendem conforme a página rola.|s7
g:typing-animation|Typing Animation|textos|Minimalista|O texto é digitado na tela.|t4z2.5
g:warp-background|Warp Background|fundos|Vibrante|Feixes coloridos correm em um túnel de grade.|t6z1.5
g:word-rotate|Word Rotate|textos|Minimalista|Uma palavra dá lugar a outra, girando.|t6z2
g:animated-beam|Animated Beam|animacoes|Luminoso|Feixes de luz percorrem as linhas que ligam um item ao outro.|t6z1.3
m:animated-card-background-hover|Animated Background|cards|Minimalista|O destaque desliza de um cartão para o outro.|m6z1.1
m:border-trail-card-1|Border Trail|cards|Luminoso|Um rastro de luz corre pela borda.|t6z1.5
m:glow-effect-card-background|Glow Effect|cards|Luminoso|Brilho colorido vivo atrás do cartão.|t6z1.5
m:progressive-blur-slider|Progressive Blur|animacoes|Minimalista|Faixa que corre e some no desfoque dos dois lados.|t6
m:text-scramble-basic|Text Scramble|textos|Minimalista|As letras se embaralham até formar a frase.|t3z3
m:text-shimmer-wave-color|Text Shimmer Wave|textos|Luminoso|Uma onda de luz passa letra por letra.|t5z3
m:text-loop-custom-variants-transition|Text Loop|textos|Minimalista|O fim da frase troca sozinho.|t7z2
m:transition-panel-card|Transition Panel|cards|Minimalista|Passo a passo que desliza de uma etapa para outra.|c6z1.6
m:morphing-popover-textarea|Morphing Popover|formularios|Minimalista|O botão se transforma em uma caixa de anotação.|c5z1.5
m:dialog-basic|Dialog|formularios|Minimalista|Janela que abre sobre a página.|c5z1.2
f:animated-gradient|Animated Gradient|fundos|Vibrante|Manchas de cor vivas se movem dentro dos blocos.|t6
f:pixel-trail|Pixel Trail|fundos|Vibrante|O mouse deixa um rastro de pixels.|m6
f:circling-elements|Circling Elements|galerias|Vibrante|Fotos giram em círculo.|t7
f:css-box-hover|CSS Box|animacoes|Minimalista|As linhas viram como cubos em 3D com o mouse.|m6
f:drag-elements|Drag Elements|galerias|Vibrante|Fotos soltas que você arrasta pela tela.|d6
f:float|Float|galerias|Minimalista|A imagem flutua de leve, como se estivesse no ar.|t6
f:screensaver|Screensaver|galerias|Vibrante|Fotos batem nas bordas como no antigo protetor de tela.|t8
u:stacking-card|Stacking Cards|cards|Vibrante|Os cartões com fotos se empilham conforme a página rola.|s9
f:sticky-footer|Sticky Footer|menus|Vibrante|O rodapé aparece por trás da página no fim da rolagem.|s6
f:gooey-svg-filter|Gooey Filter|menus|Minimalista|Abas que grudam e se separam como gosma.|c7
f:gooey-svg-filter-menu|Gooey Menu|menus|Minimalista|Menu que se abre em bolhas grudadas.|c5z1.6
f:image-trail|Image Trail|galerias|Vibrante|As fotos surgem no rastro do mouse.|m7
f:parallax-floating|Parallax Floating|heros|Minimalista|Fotos flutuam em camadas conforme o mouse se move.|m7
f:gravity|Gravity|animacoes|Vibrante|As etiquetas caem e se empilham com peso de verdade.|t6
f:letter-3d-swap|Letter 3D Swap|textos|Minimalista|Cada letra gira em 3D quando o mouse passa.|m6
f:letter-swap|Letter Swap|textos|Vibrante|As letras trocam de lugar uma a uma com o mouse.|m6
f:random-letter-swap|Random Letter Swap|textos|Vibrante|As letras trocam em ordem aleatória com o mouse.|m6
f:scramble-in|Scramble In|textos|Minimalista|Uma lista de linhas aparece se decifrando.|t5
f:text-highlighter|Text Highlighter|textos|Minimalista|Trechos são grifados conforme a leitura avança.|s7
f:text-rotate|Text Rotate|textos|Vibrante|Uma palavra da frase troca sozinha, letra por letra.|t9
f:typewriter|Typewriter|textos|Minimalista|Digita, apaga e escreve outra palavra.|t9
f:text-cursor-proximity|Text Cursor Proximity|textos|Vibrante|As letras reagem à distância do mouse.|m6
f:variable-font-cursor-proximity|Variable Font Proximity|textos|Vibrante|O texto engrossa onde o mouse está.|m6
f:vertical-cut-reveal|Vertical Cut Reveal|textos|Vibrante|O texto sobe letra por letra, como se saísse de um corte.|t4
f:fancy-basic-number-ticker|Number Ticker Dashboard|cards|Minimalista|Painel com números que sobem contando.|t4
k:activity-terrain|Activity Terrain|cards|Minimalista|Gráfico de atividade em relevo 3D.|m6z1.2
k:ai-agent-lanes|AI Agent Lanes|ia|Minimalista|Mostra vários agentes de IA trabalhando ao mesmo tempo.|t9z1.2
k:ai-chat|AI Chat|ia|Minimalista|Conversa com IA, resposta por resposta.|c9
k:ai-checkout|AI Checkout|ia|Minimalista|Compra fechada dentro da conversa.|c7z1.3
k:ai-code-run|AI Code Run|ia|Minimalista|A IA escreve o código, roda e mostra o gráfico.|t9
k:ai-composer|AI Composer|ia|Minimalista|Campo de pergunta com arquivos e menções.|c8z1.3
k:ai-loading|AI Loading|ia|Minimalista|Etapas do raciocínio enquanto a resposta não chega.|t9z1.5
k:ai-memory|AI Memory|ia|Minimalista|O que o assistente guardou sobre a pessoa.|c9
k:ai-music|AI Music|ia|Vibrante|Toca-discos para músicas criadas por IA.|t7
k:ai-order-status|AI Order Status|ia|Minimalista|Acompanhamento da entrega no mapa.|t9z1.3
k:ai-plan|AI Plan|ia|Minimalista|Plano em etapas que vão sendo concluídas.|t9z1.3
k:ai-prompt|AI Prompt|ia|Minimalista|Campo de pergunta com escolha de modelo.|h5z1.3
k:ai-schedule|AI Schedule|ia|Minimalista|A IA sugere horários livres para a reunião.|c7z1.3
k:ai-sketch|AI Sketch|ia|Minimalista|Rabisque e a IA transforma em tela.|t9z1.2
k:ai-terminal|AI Terminal|ia|Minimalista|Terminal com comandos rodados pela IA.|t9z1.3
k:ai-translate|AI Translate|ia|Vibrante|Linhas ligam cada palavra à sua tradução.|t8z1.2
k:ai-upload|AI Upload|ia|Minimalista|Envio de arquivos com progresso.|t8z1.3
k:ai-vision|AI Vision|ia|Vibrante|A IA contorna e nomeia o que há na foto.|t8
k:ai-voice|AI Voice|ia|Luminoso|Esfera viva para o modo de voz.|t7z1.5
k:amount-pad|Amount Pad|formularios|Minimalista|Teclado para digitar valores de pagamento.|c6
k:apple-activity-card|Activity Rings|cards|Vibrante|Anéis de atividade que se completam.|t4z1.1
k:avatar-picker|Avatar Picker|formularios|Vibrante|Escolha de avatar girando as opções.|c7
k:background-paths|Background Paths|fundos|Minimalista|Linhas finas correm pelo fundo.|m7
k:balloon-text|Balloon Text|textos|Vibrante|Letras de balão metálico que balançam.|m7z1.2
k:bento-grid|Bento Dashboard|cards|Minimalista|Painel de números em blocos.|m6
k:boarding-pass|Boarding Pass|cards|Minimalista|Cartão de embarque com picote.|m6z1.3
k:break-glass-button|Break Glass Button|botoes|Vibrante|Botão de emergência atrás de um vidro que quebra.|c6z1.5
k:card-flip|Card Flip|cards|Minimalista|Cartão que vira e mostra o verso.|h6z1.2
k:card-stack|Card Stack|cards|Vibrante|Pilha de cartões que você passa um a um.|d7z1.2
k:carousel-cards|Carousel Cards|galerias|Minimalista|Carrossel de lugares com cartões ilustrados.|d7
k:cart-button|Cart Button|botoes|Minimalista|Botão de adicionar que vira contador.|c6z1.4
k:caustics-background|Caustics Background|fundos|Luminoso|Reflexos de luz no fundo da piscina.|t7
k:contact-sheet|Contact Sheet|galerias|Vibrante|Folha de contato: marque ou risque cada foto.|c6
k:cradle-text|Cradle Text|textos|Minimalista|Letras penduradas que batem como um pêndulo.|m7
k:currency-transfer|Currency Transfer|cards|Minimalista|Acompanhamento de uma transferência em outra moeda.|t8z1.2
k:detent-dial|Detent Dial|formularios|Minimalista|Botão giratório com marcações.|d6z1.5
k:dot-field|Dot Field|fundos|Minimalista|Membrana de pontos que se deforma com o mouse.|m7
k:drape-background|Drape Background|fundos|Minimalista|Cortina que balança quando o mouse passa.|m7
k:file-upload|File Upload|formularios|Minimalista|Área para soltar arquivos.|h5z1.5
k:flow-field|Flow Field|fundos|Minimalista|Tracinhos que seguem um campo de vento.|m7
k:gradient-button|Gradient Button|botoes|Luminoso|Botão com degradê escuro e brilho.|h4z2.5
k:halftone-background|Halftone Background|heros|Minimalista|Imagem impressa em pontos, com lupa no mouse.|m7
k:ink-background|Ink Background|heros|Minimalista|O texto se desfaz como tinta e volta ao lugar.|m7
k:lenticular-card|Lenticular Card|galerias|Vibrante|A foto muda conforme o cartão se inclina.|m7
k:lightbox-grid|Lightbox Grid|galerias|Minimalista|Fotos que abrem em tela cheia ao clicar.|c6
k:liquid-gauge|Liquid Gauge|cards|Minimalista|Medidor que se enche de líquido.|m7z1.3
k:liquid-glass-button|Liquid Glass Button|botoes|Luminoso|Botão de vidro líquido.|h5z2.5
k:liquid-slider|Liquid Slider|formularios|Vibrante|Controle em forma de copo com água que balança.|d7z1.3
k:location-picker|Location Picker|formularios|Minimalista|Escolha do ponto de encontro no mapa.|d6z1.3
k:marker-text|Marker Text|textos|Vibrante|Grifos e círculos desenhados à mão sobre o texto.|t6
k:metric-card|Metric Card|cards|Minimalista|Cartão de faturamento com gráfico.|m7z1.2
k:notification-stack|Notification Stack|cards|Minimalista|Notificações empilhadas que se abrem.|c7z1.4
k:now-playing|Now Playing|cards|Minimalista|Tocador de música compacto.|t7z1.4
k:page-flip|Page Flip|galerias|Vibrante|Cardápio com páginas que viram de verdade.|d7
k:patch-cable|Patch Cable|cards|Vibrante|Ligue os aplicativos puxando cabos.|d7z1.2
k:profile-dropdown|Profile Dropdown|menus|Minimalista|Menu do perfil da pessoa.|c5
k:pull-cord|Pull Cord|botoes|Minimalista|Puxe a cordinha para acender a luz.|d6z1.3
k:rain-glass-background|Rain Glass Background|heros|Vibrante|Gotas escorrem no vidro na frente da foto.|t8
k:receipt-printer|Receipt Printer|cards|Minimalista|O recibo sai impresso linha por linha.|t7
k:seat-map|Seat Map|formularios|Minimalista|Escolha de assentos do cinema.|c7
k:shadow-text|Shadow Text|heros|Minimalista|A sombra do título acompanha o sol do dia.|m7
k:shape-hero|Shape Hero|heros|Vibrante|Etiquetas caem e se empilham sob o título.|t7
k:signature-pad|Signature Pad|formularios|Minimalista|Campo para assinar com o dedo ou o mouse.|d6z1.5
k:slide-to-confirm|Slide to Confirm|botoes|Minimalista|Deslize para confirmar o pagamento.|d5z1.5
k:smooth-tab|Smooth Tab|menus|Minimalista|Abas com o marcador que desliza.|c6z1.4
k:spending-ring|Spending Ring|cards|Vibrante|Gastos do mês em um anel de categorias.|m7z1.3
k:split-flap-text|Split Flap Text|textos|Minimalista|Painel de aeroporto que vira as letras.|t7z1.4
k:stay-picker|Stay Picker|formularios|Minimalista|Calendário para escolher as diárias.|c7z1.2
k:status-island|Status Island|animacoes|Minimalista|Aviso de status que cresce, estilo Dynamic Island.|c7z1.3
k:team-selector|Team Selector|formularios|Vibrante|Escolha do tamanho da equipe com avatares.|c6z1.6
k:timezone-planner|Timezone Planner|formularios|Minimalista|Encontre um horário bom em vários fusos.|d7
k:tip-selector|Tip Selector|formularios|Minimalista|Escolha da gorjeta em uma régua.|d6
k:topo-background|Topo Background|fundos|Minimalista|Mapa de relevo que se mexe com o mouse.|m7
k:uptime-card|Uptime Card|cards|Minimalista|Situação dos serviços nos últimos dias.|m6z1.3
k:wheel-picker|Wheel Picker|formularios|Minimalista|Roda de horário, como no iPhone.|d6z1.7
u:sticky-scroll|Sticky Scroll|galerias|Vibrante|As fotos do meio ficam paradas enquanto as dos lados sobem.|s8
u:accordion-image-hover|Image Accordion|galerias|Vibrante|As fotos se abrem quando o mouse passa.|m7
u:bg-blocks-blocksone|Background Blocks|fundos|Minimalista|Quadrados discretos acendem no fundo.|m6
u:card-hover-card3|Hover Card|cards|Vibrante|A foto revela mais detalhes com o mouse.|h5
u:card-product-card4|Product Card|cards|Minimalista|Cartão de produto com foto, preço e botão.|h5z1.3
u:carousel-framer-framer-autoplay|Autoplay Carousel|galerias|Vibrante|Carrossel de fotos que avança sozinho.|t9
u:carousel-framer-framer-thumnbails|Thumbnail Carousel|galerias|Vibrante|Carrossel com miniaturas embaixo.|c7
u:carousel-framer-framer-multi-carousel|Multi Carousel|galerias|Vibrante|Várias fotos lado a lado no carrossel.|c7
u:clip-path-clip-path-symbolic|Clip Path Symbols|galerias|Vibrante|Fotos recortadas em estrelas, letras e símbolos.|t2
u:clip-path-clip-path-creative-mask|Clip Path Shapes|galerias|Vibrante|Dez recortes criativos para fotos.|s7
u:clip-path-clip-path-water-splash|Clip Path Splash|galerias|Vibrante|Fotos dentro de respingos de tinta.|t2
u:clip-path-clip-path-corporate|Clip Path Corporate|galerias|Minimalista|Fotos com cantos recortados, em estilo empresa.|t2
u:countdown-special-offer|Special Offer Countdown|cards|Vibrante|Faixa de oferta com contagem regressiva.|t6
u:drag-drag-items|Drag Items|cards|Vibrante|Lista em que você muda a ordem arrastando.|d6z1.3
u:footers-hover-footer|Hover Footer|menus|Vibrante|Rodapé com redes sociais que reagem ao mouse.|m6
u:footers-animated-logo-footer|Animated Logo Footer|menus|Vibrante|Rodapé completo com logo animado.|t5
u:glassmorphism-weather|Glass Weather|cards|Luminoso|Previsão do tempo em vidro fosco sobre a foto.|t2
u:glassmorphism-sidebar-menu|Glass Sidebar|menus|Luminoso|Menu lateral de vidro fosco.|m6
u:grid-unsplash-grid|Photo Grid|galerias|Minimalista|Grade de fotos em colunas.|s7
u:image-reveal-image-reveal|Image Reveal|galerias|Minimalista|A foto aparece quando o mouse passa no título.|m7
u:linear-modal-standalone-version|Expand Card|cards|Minimalista|O cartão cresce e vira uma janela com detalhes.|c6
u:modal-gallery-modal-accordion-modal|Gallery Modal|galerias|Vibrante|Galeria sanfonada que abre a foto grande.|c7
u:mousetrail-default-mousetrail|Mouse Trail|heros|Minimalista|Fotos surgem por onde o mouse passa.|m7
u:scroll-animation-framer-horizontal-scroll|Horizontal Scroll|galerias|Vibrante|A rolagem para baixo move as fotos para o lado.|s8
u:scroll-animation-repeat-scroll|Scroll Animation|animacoes|Vibrante|Os blocos entram na tela conforme a rolagem.|s8
u:scroll-animation-sticky-hero-scroll|Sticky Hero|heros|Minimalista|A abertura fica presa e as fotos sobem por cima.|s8
u:shimmer-loader|Shimmer Loader|animacoes|Luminoso|Carregamento com brilho que atravessa a barra.|t5z1.6
u:swapy-default-swapy|Swapy Dashboard|cards|Vibrante|Blocos que trocam de lugar quando você arrasta.|d7
u:swapy-swapy-opacity|Swapy List|cards|Vibrante|Lista que se reordena arrastando.|d6z1.3
u:tabs-img-tabs1|Image Tabs|menus|Minimalista|Abas de perguntas que trocam a foto ao lado.|c7
u:text-animation-text-marque-animationone|Text Marquee|textos|Minimalista|Duas faixas de texto que correm com a rolagem.|t6
u:terminal-ui|Terminal UI|animacoes|Luminoso|Terminal com carregamento animado.|t7z1.3
'''
HEAD='sticky-scroll lenticular-card image-trail stacking-cards ai-vision parallax-floating lightbox-grid image-accordion shape-hero autoplay-carousel caustics-background horizontal-scroll balloon-text mouse-trail gravity activity-terrain animated-list drag-elements retro-grid ai-music rain-glass-background expand-card circling-elements ai-sketch glass-weather neon-gradient-card dot-field image-reveal ai-order-status scroll-animation'.split()
rd=lambda p:open(p,encoding='utf-8').read()
def wr(p,s):
  os.makedirs(os.path.dirname(p) or '.',exist_ok=True); open(p,'w',encoding='utf-8').write(s)

# ---------- arquivos dos autores
SH={'next/image','next/link','next-themes'}
EXT=('','.tsx','.ts','.jsx','.js','/index.tsx','/index.ts','.css','.json')
IMP=re.compile(r"""(?:^\s*(?:import|export)\s[^;'"]*?from\s*|^\s*import\s*|^\s*\}\s*from\s*|import\(\s*)["']([^"'\n]+)["']""",re.M)
def closure(lib,f):
  seen=[];deps=set();st=[f]
  while st:
    p=st.pop()
    if p in seen: continue
    seen.append(p)
    if not p.endswith(('.ts','.tsx','.js','.jsx')): continue
    for s in IMP.findall(re.sub(r'^\s*//.*$','',rd(p),flags=re.M)):
      if s.startswith(('@/','.')):
        b=ROOT[lib]+s[2:] if s.startswith('@/') else os.path.normpath(os.path.join(os.path.dirname(p),s))
        st.append(next(b+e for e in EXT if os.path.isfile(b+e)))
      elif s not in SH and s not in('react','react-dom') and not s.startswith('react/'): deps.add('/'.join(s.split('/')[:2]) if s[0]=='@' else s.split('/')[0])
  return seen,deps

# ---------- estilos dos autores
DROP=re.compile(r'shiki|code|toc|docs|vaul|prose|steps|step\b|figure|figcaption|lab-bg|font-face|mdx|rehype|line--|::view-transition|\bpre\b|pagefind|home-mono|nextjs|dialog|\[data-theme')
def blocks(s):
  i=0;out=[]
  while i<len(s):
    a=s.find('{',i); c=s.find(';',i)
    if a<0 and c<0: break
    if c>=0 and (a<0 or c<a): out.append((s[i:c+1].strip(),None)); i=c+1; continue
    d=1;j=a+1
    while d and j<len(s): d+=(s[j]=='{')-(s[j]=='}'); j+=1
    out.append((s[i:a].strip(),s[a+1:j-1])); i=j
  return out
def clean(s):
  o=''
  for h,b in blocks(s):
    if b is None:
      if re.match(r'@(import|source|config|plugin)',h): continue
      o+=h+'\n'; continue
    if DROP.search(h): continue
    if h.startswith(('@layer','@media','@supports')):
      b=clean(b)
      if not b.strip(): continue
    o+=h+' {\n'+b.strip('\n')+'\n}\n'
  return o
nocom=lambda s:re.sub(r'/\*.*?\*/','',s,flags=re.S)
def css(k):
  t=rd(ROOT[k]+REPO[k][5])
  if k=='ui-layouts': t=rd(ROOT[k]+'app/token.css')+t
  s=clean(nocom(re.sub(r'(?m)^@source.*$','',t)))
  s="/* Estilos e cores do próprio autor (sem as partes que serviam só ao site dele) */\n@import 'tailwindcss' source(none);\n@import 'tw-animate-css';\n@import '@fontsource-variable/geist';\n@import '@fontsource-variable/geist-mono';\n@source '.';\n"+s+"""
@theme inline {
  --font-sans: 'Geist Variable', ui-sans-serif, system-ui, sans-serif;
  --font-mono: 'Geist Mono Variable', ui-monospace, monospace;
}
@layer base { body { background: var(--color-background, #fff); color: var(--color-foreground, #111); } }
.previa-centro { display: flex; min-height: 100dvh; width: 100%; flex-direction: column; align-items: center; justify-content: center; }
.previa-quadro { position: relative; display: flex; height: 100dvh; width: 100%; flex-direction: column; align-items: center; justify-content: center; overflow: auto; }
"""
  if k=='kokonut': s+=":root { --background: #fff; --foreground: #09090b; --muted-foreground: #71717a; }\n.dark { --background: #050506; --foreground: #fafafa; --muted-foreground: #a1a1aa; }\n"
  return s

def achar(k):
  l,n=k[0],k[2:]
  if l=='g': return 'magic-ui','registry/example/'+{'animated-beam':'animated-beam-multiple-outputs','marquee-3d':'marquee-3d','marquee-reviews':'marquee-reviews'}.get(n,n+'-demo')+'.tsx'
  if l=='k': return 'kokonut','components/kokonutui/'+n+'.tsx'
  lib={'m':'motion-primitives','f':'fancy','u':'ui-layouts'}[l]; R=ROOT[lib]
  if l=='m': c=glob.glob(R+'app/docs/*/'+n+'.tsx')
  elif l=='f': c=glob.glob(R+'fancy/examples/**/'+n+'-demo.tsx',recursive=True)
  else: c=[p for p in glob.glob(R+'registry/components/**/*.tsx',recursive=True) if os.path.relpath(p,R+'registry/components')[:-4].replace('/','-') in(n,'extra-'+n)]
  assert len(c)==1,(k,c)
  return lib,os.path.relpath(c[0],R)

def monta():
  for k,(n,u,h,sub,lic,c) in REPO.items():
    d=T+k; os.makedirs(d,exist_ok=True)
    if not os.path.isdir(d+'/.git'):
      for a in (['init','-q'],['remote','add','origin','https://github.com/'+u],['fetch','-q','--depth','1','origin',h],['checkout','-q','FETCH_HEAD']): subprocess.run(['git','-C',d]+a,check=True)
  X=ROOT['ui-layouts']+'registry/components/extra/'
  wr(X+'sticky-scroll.tsx',rd(OUT+'sticky-scroll.tsx').split('\n',2)[2])
  wr(X+'stacking-card.tsx',re.findall(r'```tsx\n(.*?)```',rd(ROOT['ui-layouts']+'content/components/stacking-card.mdx'),re.S)[0])
  shutil.rmtree(OUT); M=[]
  for l in LISTA.strip().split('\n'):
    k,name,cat,st,txt,r=l.split('|'); lib,f=achar(k); slug=re.sub(r'[^a-z0-9]+','-',name.lower()).strip('-')
    fs,d=closure(lib,ROOT[lib]+f)
    if lib=='magic-ui': fs=[p for p in fs if not p.endswith('config/site.ts')]; d-={'next','process'}
    fs=[os.path.relpath(p,ROOT[lib]) for p in fs]
    for p in fs: os.makedirs(os.path.dirname(OUT+lib+'/'+p),exist_ok=True); shutil.copy(ROOT[lib]+p,OUT+lib+'/'+p)
    mm=re.match(r'([a-z])([\d.]+)(?:z([\d.]+))?$',r)
    M.append(dict(slug=slug,name=name,cat=cat,style=st,text=txt,lib=lib,ent=f,files=[p for p in fs if not p.startswith('assets/')],deps=sorted(d),mode=mm[1],secs=float(mm[2]),zoom=float(mm[3] or 1)))
  wr(OUT+'magic-ui/lib/utils.ts','import { clsx, type ClassValue } from "clsx"\nimport { twMerge } from "tailwind-merge"\n\nexport function cn(...inputs: ClassValue[]) {\n  return twMerge(clsx(inputs))\n}\n')
  c=OUT+'ui-layouts/components/website/constant.tsx'; s=rd(c)
  wr(c,'// Só a lista de fotos do exemplo (o arquivo do autor também tem dados do site dele)\n'+s[s.index('export const imgPreview'):s.index('export const apps')].rstrip()+'\n')
  shutil.rmtree(OUT+'ui-layouts/assets',ignore_errors=True)
  parts={}
  for k,v in REPO.items():
    shutil.copy(T+k+'/'+v[4],OUT+k+'/LICENCA.txt'); t=css(k); wr(OUT+k+'/estilo.css',t); acc={}
    def walk(s):
      for h,b in blocks(nocom(s)):
        if b is None: continue
        if h.startswith('@keyframes'): acc.setdefault(('k',h.split()[1]),h+' {\n'+b.strip('\n')+'\n}')
        elif h.startswith('@utility'): acc.setdefault(('u',h.split()[1]),h+' {\n'+b.strip('\n')+'\n}')
        elif h.startswith(('@theme','@layer')): walk(b)
    walk(t); parts[k]=(dict(re.findall(r'(?m)^\s*(--animate-[\w-]+):\s*([^;]+);',t)),acc)
  NEED={'motion':'Motion','lenis':'Lenis','matter-js':'Matter.js','canvas-confetti':'canvas-confetti','lucide-react':'Lucide','swapy':'Swapy','@base-ui/react':'Base UI','react-day-picker':'React Day Picker','rough-notation':'Rough Notation','svg-dotted-map':'svg-dotted-map'}
  W=r'(?![\w-])'; B=r'(?<![\w-])'; E=[]
  for m in M:
    an,acc=parts[m['lib']]; code=''.join(rd(OUT+m['lib']+'/'+f) for f in m['files'])
    useA=[a for a in an if re.search(B+a[2:]+W,code)]
    kf=[n for (t,n) in acc if t=='k' and (any(re.search(B+re.escape(n)+W,an[a]) for a in useA) or re.search(r'animate-\['+re.escape(n)+'_',code) or re.search(r'animation[^;\n]*[\'"`:\s]'+re.escape(n)+r'[\s_]',code))]
    ut=[n for (t,n) in acc if t=='u' and n not in('container','focus-outline','focus-ring','focus-primary') and re.search(B+re.escape(n)+W,code)]
    has=bool(useA or kf or ut)
    if has:
      o='/* Acrescente ao seu CSS principal, depois de @import "tailwindcss"; */\n'
      if useA: o+='@theme {\n'+''.join(f'  {a}: {an[a]};\n' for a in useA)+'}\n'
      wr(OUT+'css/'+m['slug']+'.css',o+'\n'.join([acc[('k',n)] for n in kf]+[acc[('u',n)] for n in ut])+'\n')
    ent=m['ent']; demo=m['lib']!='kokonut' and m['slug']!='photo-grid' and len([f for f in m['files'] if f!='lib/utils.ts'])>1
    key=lambda f:0 if re.search('registry/magicui|fancy/components|components/core|components/ui/',f) and not re.search(r'components/ui/(label|input|card|button|textarea)\.',f) else 1 if not f.startswith('components/website') else 2
    rest=sorted([f for f in m['files'] if f!=ent and f!='lib/utils.ts'],key=key)
    files=(rest+[ent] if demo else [ent]+rest)+(['lib/utils.ts'] if 'lib/utils.ts' in m['files'] else [])
    needs=[v for k,v in NEED.items() if k in m['deps']]+(['as cores do shadcn/ui'] if re.search(r'(?:bg|text|border)-(?:background|foreground|muted|card|primary|secondary|accent|border|popover)\b',code) else [])
    E.append(dict(slug=m['slug'],name=m['name'],category=m['cat'],style=m['style'],text=m['text'],lib=m['lib'],zoom=m['zoom'],demo=ent if demo else None,files=files,css=has,deps=[d for d in m['deps'] if d!='react-dom'],needs=needs))
  by={e['slug']:e for e in E}; G=collections.OrderedDict()
  for e in E:
    if e['slug'] not in HEAD: G.setdefault(e['lib'],[]).append(e)
  mix=sorted((((i+.5)/len(v),n,e) for n,v in enumerate(G.values()) for i,e in enumerate(v)),key=lambda x:x[:2])
  jl='\n'.join('  '+json.dumps({k:v for k,v in e.items() if v not in(None,False,[],1.0)},ensure_ascii=False)+',' for e in [by[h] for h in HEAD]+[x[2] for x in mix])
  wr(OUT+'indice.js','// Ficha de cada componente original (a página usa isto para montar a galeria, os arquivos e os créditos)\nexport const authors = '+json.dumps({k:dict(name=v[0],repo='https://github.com/'+v[1]+'/blob/main/'+v[3]) for k,v in REPO.items()},ensure_ascii=False,indent=2)+'\n\nexport const index = [\n'+jl+'\n]\n')
  o='// Exemplo do autor que roda na prévia de cada componente.\n// lib: pasta do autor · dark: tema escuro · page: exemplo de página inteira, com rolagem\nexport const originals = {\n'
  for m in M: o+=f"  '{m['slug']}': {{ lib: '{m['lib']}', dark: {str(m['lib'] in('magic-ui','kokonut')).lower()}, page: {str(m['mode']=='s').lower()}, load: () => import('./{m['lib']}/{m['ent'][:-4]}') }},\n"
  wr(OUT+'entradas.js',o+'}\n'); json.dump(M,open('/tmp/meta.json','w')); print(len(M),'componentes')

# ---------- arquivos do site
def troca(p,*pares):
  s=rd(p)
  for a,b in pares:
    assert s.count(a)==1,(p,a[:60],s.count(a)); s=s.replace(a,b)
  wr(p,s)
def fatia(s,a,b,novo): i=s.index(a); return s[:i]+novo+s[s.index(b,i):]
def site():
  os.remove('src/library/frame.css'); L='src/library/'
  j=json.loads(rd('package.json')); j['dependencies'].update({"@base-ui/react":"^1.10.0","@fontsource-variable/geist":"^5.3.1","@fontsource-variable/geist-mono":"^5.3.1","@motionone/utils":"^10.18.0","@radix-ui/react-accordion":"^1.3.6","@radix-ui/react-icons":"^1.3.2","@radix-ui/react-label":"^2.1.21","@radix-ui/react-scroll-area":"^1.4.5","@radix-ui/react-separator":"^1.2.4","@radix-ui/react-slot":"^1.5.4","@radix-ui/react-tooltip":"^1.5.1","canvas-confetti":"^1.9.4","class-variance-authority":"^0.7.1","clsx":"^2.1.1","countries-list":"^3.4.1","lodash":"^4.18.1","lucide-react":"^1.96.0","matter-js":"^0.20.0","perfect-freehand":"^1.2.3","poly-decomp":"^0.3.0","react-day-picker":"^10.0.3","react-use-measure":"^2.1.7","rough-notation":"^0.5.1","svg-dotted-map":"^2.0.1","svg-path-commander":"^2.4.4","swapy":"^1.0.5","tailwind-merge":"^3.7.3","tw-animate-css":"^1.5.0","uuid":"^14.0.3"})
  j['dependencies']=dict(sorted(j['dependencies'].items())); wr('package.json',json.dumps(j,indent=2,ensure_ascii=False)+'\n')
  wr(L+'LivePreview.jsx',r'''import { useEffect, useState } from 'react'

let page // previa.html, baixada uma vez só
const loadPage = () => (page ||= fetch('/previa.html').then(r => r.text()).catch(e => { page = null; throw e }))

// Componente original rodando de verdade em uma página isolada: a pessoa rola, clica e usa
export default function LivePreview({ item }) {
  const [html, setHtml] = useState('')

  useEffect(() => {
    let alive = true
    loadPage().then(t => alive && setHtml(t.replace('<html', `<html data-slug="${item.slug}"`))).catch(() => {})
    return () => { alive = false }
  }, [item.slug])

  return <div className="lib-live" style={{ '--zoom': item.zoom || 1 }}><iframe title={`Prévia de ${item.name}`} srcDoc={html || undefined} /></div>
}
''')
  wr(L+'VideoPreview.jsx',r'''import { useEffect, useRef } from 'react'

// Cartão dos componentes originais: capa parada, e o vídeo toca com o mouse em cima (no celular, quando está na tela)
export default function VideoPreview({ item }) {
  const ref = useRef(null)

  useEffect(() => {
    const video = ref.current
    const card = video.closest('.lib-card') || video
    const play = () => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(() => {}) }
    const stop = () => { video.pause(); video.load() } // load() volta para a capa
    if (matchMedia('(hover: hover)').matches) {
      const on = ['pointerenter', 'focusin']
      const off = ['pointerleave', 'focusout']
      on.forEach(t => card.addEventListener(t, play))
      off.forEach(t => card.addEventListener(t, stop))
      if (card.matches(':hover')) play() // o mouse já estava em cima quando o cartão apareceu
      return () => { on.forEach(t => card.removeEventListener(t, play)); off.forEach(t => card.removeEventListener(t, stop)) }
    }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : video.pause()), { threshold: 0.7 })
    io.observe(video)
    return () => io.disconnect()
  }, [])

  return (
    <video
      ref={ref} className="lib-video" src={`/videos/${item.slug}.mp4`} poster={`/videos/${item.slug}.webp`}
      muted loop playsInline preload="none" aria-label={`Demonstração de ${item.name}`}
    />
  )
}
''')
  wr(L+'frame.jsx',r'''import { createRoot } from 'react-dom/client'
import { originals } from './originals/entradas.js'

// Página isolada onde roda o exemplo original do autor. O nome vem do atributo data-slug, colocado por LivePreview.jsx.
const css = import.meta.glob('./originals/*/estilo.css')
const root = document.documentElement
const entry = originals[root.dataset.slug]

if (entry) {
  root.classList.toggle('dark', entry.dark)
  // os exemplos do Fancy contam com um quadro de altura fixa, como no site do autor
  const box = entry.page && entry.lib !== 'fancy' ? undefined : entry.lib === 'fancy' ? 'previa-quadro' : 'previa-centro'
  Promise.all([entry.load(), css[`./originals/${entry.lib}/estilo.css`]()]).then(([m]) => {
    const Demo = m.default || Object.values(m).find(v => typeof v === 'function')
    createRoot(document.getElementById('root')).render(<div className={box}><Demo /></div>)
  })
}
''')
  wr(L+'shims/image.jsx',r'''// next/image, next/link e next-themes: versões mínimas, só para os componentes originais rodarem fora do Next.js
export default function Image({ fill, priority, quality, placeholder, blurDataURL, unoptimized, loader, src, ...props }) {
  return <img {...props} src={src?.src || src} style={fill ? { position: 'absolute', inset: 0, width: '100%', height: '100%', ...props.style } : props.style} />
}
''')
  wr(L+'shims/link.jsx','export default function Link({ href, prefetch, scroll, replace, ...props }) { return <a href={href?.pathname || href} {...props} /> }\n')
  wr(L+'shims/themes.jsx',r'''import { useState } from 'react'
export const ThemeProvider = ({ children }) => children
export function useTheme() {
  const [theme, set] = useState(document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  const setTheme = t => { document.documentElement.classList.toggle('dark', t === 'dark'); set(t) }
  return { theme, resolvedTheme: theme, systemTheme: theme, setTheme, themes: ['light', 'dark'] }
}
''')
  troca(L+'Preview.jsx',("import LivePreview from './LivePreview'\n","import LivePreview from './LivePreview'\nimport VideoPreview from './VideoPreview'\n"),
    ("item.original ? <LivePreview item={item} large={large} /> :","item.original ? (large ? <LivePreview item={item} /> : <VideoPreview item={item} />) :"))
  s=rd(L+'catalog.js'); s=s.replace("  { id: 'animacoes', label: 'Animações' },\n","  { id: 'galerias', label: 'Galerias' },\n  { id: 'textos', label: 'Textos' },\n  { id: 'ia', label: 'Inteligência artificial' },\n  { id: 'animacoes', label: 'Animações' },\n",1)
  s=fatia(s,'// fill: a prévia',"  { slug: 'fundo-pontos'","""// Componentes originais de outros autores ficam em originals/<autor>/, sem mudanças, com a licença junto.
// A ficha de cada um está em originals/indice.js e o exemplo que roda na prévia, em originals/entradas.js.
// O vídeo e a capa estão em public/videos/<slug>.mp4 e .webp.
//
// fill: a prévia ocupa o quadro inteiro (heros e fundos)
// zoom: encolhe a prévia na galeria quando o componente é mais alto que o quadro
const own = [
""")
  s=fatia(s,'const modules = ','export const findComponent',r'''const modules = import.meta.glob('./items/*.jsx', { eager: true, import: 'default' })
const sources = import.meta.glob(['./items/*.jsx', './originals/**/*.{ts,tsx,css}'], { query: '?raw', import: 'default' })

// arquivos mostrados na página do componente original, com o crédito no topo do primeiro
function originalFiles({ slug, lib, files, demo, css }) {
  const { name, repo } = authors[lib]
  const credit = `// ${name} (licença MIT): ${repo}${files[0]}\n`
  const list = files.map((path, n) => {
    const load = sources[`./originals/${lib}/${path}`]
    return { name: path, label: path === demo ? 'exemplo.tsx' : path.split('/').pop(), load: n ? load : () => load().then(code => credit + code) }
  })
  if (css) list.splice(1, 0, { name: 'estilo.css', label: 'estilo.css', load: sources[`./originals/css/${slug}.css`] })
  return list
}

const entries = [
  ...index.map(e => ({ ...e, fill: true, original: { author: authors[e.lib].name, url: authors[e.lib].repo + e.files[0], needs: ['Tailwind CSS', ...(e.needs || [])], install: `npm install ${(e.deps || []).join(' ')}` } })),
  ...own,
]

export const components = entries.map(e => ({
  ...e,
  categoryLabel: categories.find(c => c.id === e.category).label,
  Component: modules[`./items/${e.slug}.jsx`],
  files: e.original ? originalFiles(e) : [{ name: `${tagOf(e.slug)}.jsx`, load: sources[`./items/${e.slug}.jsx`] }],
}))

''')
  s=s.replace("${c.categoryLabel} ${c.style}`","${c.categoryLabel} ${c.style} ${c.original?.author || ''}`"); wr(L+'catalog.js',"import { authors, index } from './originals/indice.js'\n\n"+s)
  troca(L+'library.css',("overflow: hidden; background: #020617; }","overflow: hidden; background: #0d0a15; }\n.lib-video { display: block; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }"),
    (".lib-live iframe { display: block; width: 100%; height: 100%; border: 0; transform-origin: 0 0; background: #020617; }",".lib-live iframe { display: block; width: calc(100% / var(--zoom)); height: calc(100% / var(--zoom)); border: 0; transform: scale(var(--zoom)); transform-origin: 0 0; }\n@media (max-width: 640px) { .lib-live { --zoom: 1 !important; } }"))
  wr(L+'library.css',rd(L+'library.css').rstrip('\n')+'''
.detail__files { flex: 1 1 auto; display: flex; flex-wrap: wrap; gap: 4px; margin-left: -10px; }
.detail__bar .detail__files button { flex: none; padding: 0 12px; font: 500 14px/1 var(--mono); color: #aaa4bc; background: none; }
.detail__bar .detail__files button:hover { color: #fff; background: #1b1627; }
.detail__bar .detail__files button[aria-pressed=true] { color: #fff; background: #241b38; }
@media (max-width: 640px) { .detail__files { flex-basis: 100%; margin-left: 0; } }
''')
  D='src/pages/tabs/ComponentDetail.jsx'; s=rd(D)
  wr(D,fatia(s,'const aiPrompt = ','export default function ComponentDetail',r'''const FENCE = '`'.repeat(3)

const aiPrompt = (item, files) => [
  'Adicione este componente React ao meu projeto, no lugar em que ele fizer mais sentido.',
  `Componente: ${item.name}. ${item.text}`,
  [
    'Regras:',
    item.original
      ? `- Ele precisa de ${item.original.needs.join(', ')}. Rode "${item.original.install}" e instale o que mais faltar.\n- Mantenha o crédito no topo do arquivo. O projeto usa o atalho "@/" para a pasta principal.`
      : '- Ele não precisa de nenhuma biblioteca além do React.',
    '- Crie os arquivos com os nomes indicados abaixo.',
    '- Adapte textos e cores ao meu projeto, sem mudar o comportamento.',
    '- Confira se funciona no celular e pelo teclado.',
  ].join('\n'),
  ...files.map(f => `${f.name}\n${FENCE}${f.name.split('.').pop()}\n${f.code.trim()}\n${FENCE}`),
].join('\n\n')

'''))
  troca(D,("  const [code, setCode] = useState('')\n","  const [files, setFiles] = useState([])\n  const [tab, setTab] = useState(0)\n"),
    ("    item.loadCode().then(c => alive && setCode(c))","    Promise.all(item.files.map(async f => ({ name: f.name, code: await f.load() }))).then(l => alive && setFiles(l))"),
    ("  const related = components","  const code = files[tab]?.code || ''\n  const related = components"),
    ("{item.original?.needs || 'Só React'}","{item.original?.needs.join(', ') || 'Só React'}"),("(licença {item.original.license})","(licença MIT)"),
    ("          <h2>{item.file}</h2>\n","""          {item.files.length > 1
            ? <div className="detail__files" role="group" aria-label="Arquivos">{item.files.map((f, n) => <button key={f.name} type="button" aria-pressed={n === tab} onClick={() => setTab(n)}>{f.label}</button>)}</div>
            : <h2>{item.files[0].name}</h2>}
"""),("aiPrompt(item, code)","aiPrompt(item, files)"))
  troca('src/pages/tabs/Components.jsx',("Mexa nas prévias à vontade: elas são os componentes de verdade. Abra um deles para ver em tamanho grande e copiar o código.","Passe o mouse para ver cada um funcionando. Abra para mexer nele de verdade e copiar o código."))
  troca('vercel.json',("https://images.unsplash.com;","https://images.unsplash.com https://avatar.vercel.sh https://api.dicebear.com https://cdn.simpleicons.org https://flagcdn.com;"))
  troca('vite.config.js',("import tailwindcss from '@tailwindcss/vite'\n",r'''import tailwindcss from '@tailwindcss/vite'

const here = path => fileURLToPath(new URL(path, import.meta.url))
const ORIGINALS = here('./src/library/originals/')
const SHIMS = { 'next/image': 'image', 'next/link': 'link', 'next-themes': 'themes' }

// Componentes originais (src/library/originals/<autor>/…) ficam como o autor escreveu. Aqui os endereços "@/…"
// de cada um apontam para a pasta do próprio autor, e as peças do Next.js apontam para versões mínimas.
function originals() {
  return {
    name: 'argus-originais',
    enforce: 'pre',
    resolveId(id, from) {
      if (!from?.startsWith(ORIGINALS)) return null
      if (SHIMS[id]) return here(`./src/library/shims/${SHIMS[id]}.jsx`)
      if (!id.startsWith('@/')) return null
      const base = `${ORIGINALS}${from.slice(ORIGINALS.length).split('/')[0]}/${id.slice(2)}`
      return ['', '.tsx', '.ts', '.jsx', '.js', '/index.tsx', '/index.ts'].map(e => base + e).find(f => existsSync(f) && statSync(f).isFile())
    },
  }
}
'''),("plugins: [react(), tailwindcss()]","plugins: [originals(), react(), tailwindcss()]"))
  wr('vite.config.js',"import { existsSync, statSync } from 'node:fs'\nimport { fileURLToPath } from 'node:url'\n"+rd('vite.config.js'))
if __name__=='__main__': monta(); site()
