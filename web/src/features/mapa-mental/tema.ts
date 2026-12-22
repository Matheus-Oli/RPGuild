/** As cores do site no Mind Elixir. */
export const TEMA = {
  name: 'RPGuild',
  palette: ['azul', 'terracota', 'verde', 'ouro', 'vinho'].map((c) => `var(--mm-${c})`),
  cssVar: {
    '--main-color': 'var(--tinta)',
    '--main-bgcolor': 'var(--folha)',
    '--main-bgcolor-transparent': 'var(--folha)',
    '--color': 'var(--tinta)',
    '--bgcolor': 'var(--papiro)',
    '--root-color': 'var(--mm-sobre-cor)',
    '--root-bgcolor': 'var(--mm-raiz)',
    '--root-border-color': 'transparent',
    '--selected': 'var(--azul-escuro)',
    '--accent-color': 'var(--azul-escuro)',
    '--panel-color': 'var(--tinta)',
    '--panel-bgcolor': 'var(--folha)',
    '--panel-border-color': 'var(--border)',
    '--topic-padding': '3px 8px',
  },
}
