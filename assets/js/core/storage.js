/**
 * AX BARBEARIA · ARMAZENAMENTO
 * Único arquivo que toca o localStorage. Para usar Supabase ou Firebase,
 * troque este adaptador mantendo read(), write() e onExternalChange().
 */
window.AXStorage = (() => {
  const PREFIX = 'ax_';
  return {
    read(key, fallback) {
      try { return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback; }
      catch (e) { console.error(`Dado inválido em ${PREFIX + key}`, e); return fallback; }
    },
    write(key, value) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); }
      catch { throw new Error('Não foi possível salvar neste navegador.'); }
    },
    /** Avisa quando outra aba altera os dados (site e painel abertos juntos). */
    onExternalChange(fn) { window.addEventListener('storage', e => { if (e.key?.startsWith(PREFIX)) fn(); }); }
  };
})();
