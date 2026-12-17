/**
 * AX BARBEARIA · PAINEL: acesso por PIN
 *
 * O PIN é criado no primeiro acesso e guardado como hash (PBKDF2). Nenhuma
 * senha fica no código. IMPORTANTE: isto é uma trava de tela, não segurança de
 * servidor. Com banco de dados online, use a autenticação do provedor.
 */
(() => {
  const A = window.AXAdmin, S = window.AXStore, db = window.AXStorage;
  const { $ } = window.AXUtils;
  const SESSION = 'ax_admin_ok';
  const creating = () => !db.read('pin', null);
  let attempts = 0;

  const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');

  async function hash(pin, salt) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150000 }, key, 256));
  }

  async function savePin(pin) {
    if (!/^\d{6,12}$/.test(pin)) throw new Error('Use de 6 a 12 números.');
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
    db.write('pin', { salt, hash: await hash(pin, salt) });
  }

  function open() {
    sessionStorage.setItem(SESSION, '1');
    $('gate').hidden = true;
    $('app').hidden = false;
    A.refresh();
  }

  function showGate() {
    $('pinTitle').textContent = creating() ? 'Crie seu PIN' : 'Área do barbeiro';
    $('pinHint').textContent = creating() ? 'Primeiro acesso: escolha de 6 a 12 números.' : 'Digite o PIN para entrar.';
    $('pinAgainWrap').hidden = !creating();
  }

  $('pinForm').addEventListener('submit', async e => {
    e.preventDefault();
    const pin = $('pin').value, error = $('pinError'), button = e.target.querySelector('button');
    error.textContent = '';
    button.disabled = true;
    try {
      if (creating()) {
        if (pin !== $('pinAgain').value) throw new Error('Os dois campos estão diferentes.');
        await savePin(pin);
      } else {
        const saved = db.read('pin', null);
        if (await hash(pin, saved.salt) !== saved.hash) {
          // Atraso crescente desestimula tentativa e erro
          await new Promise(done => setTimeout(done, Math.min(++attempts * 500, 5000)));
          throw new Error('PIN incorreto.');
        }
      }
      e.target.reset();
      open();
    } catch (err) { error.textContent = err.message; }
    finally { button.disabled = false; }
  });

  $('newPinForm').addEventListener('submit', async e => {
    e.preventDefault();
    try { await savePin($('newPin').value); e.target.reset(); A.toast('PIN atualizado.'); }
    catch (error) { A.toast(error.message); }
  });

  $('logout').addEventListener('click', () => { sessionStorage.removeItem(SESSION); location.reload(); });
  S.onChange(() => { if (!$('app').hidden) A.refresh(); });

  if (sessionStorage.getItem(SESSION) && !creating()) open(); else showGate();
})();
