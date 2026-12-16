/** Ilustrações técnicas animadas (SVG). A animação fica em style.css (.tool-*). */
window.AXTools = (() => {
  const svg = (cls, body) => `<svg class="tool tool-${cls}" viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  return {
    clipper: { label: 'Máquina de corte', svg: svg('clipper', `
      <g class="part"><path d="M72 62h56l8 30-6 82q-2 10-12 10H82q-10 0-12-10l-6-82z"/><path d="M76 62l4-22h40l4 22"/>
      <path d="M82 40V26m9 14V26m9 14V26m9 14V26m9 14V26"/><rect x="90" y="96" width="20" height="38" rx="10"/><circle cx="100" cy="108" r="4"/><path d="M84 158h32"/></g>
      <path class="hair" d="M62 30l-12-8m90 8l12-8M60 46H46m94 0h14"/>`) },
    razor: { label: 'Navalha e toalha quente', svg: svg('razor', `
      <g class="part"><path d="M46 88l86-30q12-2 14 8l-4 12-88 30q-10-4-8-20z"/><circle cx="56" cy="96" r="4"/><path d="M56 96l78 40q10 8 2 16t-20 2L52 108"/></g>
      <path d="M40 176h120q8-10 0-20H40q-8 10 0 20z"/><path class="steam" d="M70 48q-10-12 0-22m30 16q-10-12 0-22m30 16q-10-12 0-22"/>`) },
    scissors: { label: 'Tesoura e pente', svg: svg('scissors', `
      <g class="blade-a"><path d="M100 96L56 24q-4 20 10 40l34 32 22 38"/><circle cx="132" cy="150" r="18"/></g>
      <g class="blade-b"><path d="M100 96l44-72q4 20-10 40L100 96l-22 38"/><circle cx="68" cy="150" r="18"/></g>
      <path d="M40 182h120M48 182v10m12-10v10m12-10v10m12-10v10m12-10v10m12-10v10m12-10v10m12-10v10m12-10v10"/>`) },
    brow: { label: 'Navalha de acabamento', svg: svg('brow', `
      <path d="M44 62q52-34 112-2"/><path class="guide" d="M46 76q52-28 108 0"/>
      <g class="part"><path d="M62 118l60-22 12 6-6 14-60 22z"/><path d="M68 138l-22 36q-6 6-12 2t-2-12l30-46"/></g>`) },
    brush: { label: 'Pincel de pigmentação', svg: svg('brush', `
      <g class="part"><path d="M150 30l20 20-62 62-20-20z"/><path d="M88 92l20 20q-10 30-48 30 14-18 12-32 2-14 16-18z"/></g>
      <path class="stroke" d="M36 168q40 18 80 0t52-4"/>`) }
  };
})();
