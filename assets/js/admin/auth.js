/**
 * AX BARBEARIA · PAINEL: acesso por PIN
 *
 * DOIS MODOS:
 *  - Local (sem Supabase): PIN criado no primeiro acesso e guardado como hash
 *    (PBKDF2). É só uma trava de tela, não segurança de servidor.
 *  - Supabase: login com e-mail e senha do Supabase Auth. A segurança real é
 *    do banco (RLS): sem login válido, ele não entrega nenhum dado.
 * Nenhuma senha fica no código.
 */
(() => {
  const A = window.AXAdmin, S = window.AXStore, db = window.AXStorage;
  const { $ } = window.AXUtils;
  const SESSION = 'ax_admin_ok';
  const remote = S.mode === 'remote';
  const creating = () => !remote && !db.read('pin', null);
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
    if (remote) {
      $('pinTitle').textContent = 'Área do barbeiro';
      $('pinHint').textContent = 'Entre com o e-mail e a senha do painel.';
      $('emailWrap').hidden = false; $('email').required = true;
      $('pinLabel').textContent = 'Senha'; $('pin').removeAttribute('inputmode');
      $('newPinTitle').textContent = 'Trocar senha'; $('newPinLabel').textContent = 'Nova senha (mínimo 8 caracteres)';
      $('newPin').removeAttribute('inputmode'); $('newPinBtn').textContent = 'Salvar senha';
      $('exportPanel').hidden = true; // com banco online os preços já valem para todos
      return;
    }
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
      if (remote) {
        await S.adminLogin($('email').value.trim(), pin);
      } else if (creating()) {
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
    try {
      if (remote) {
        if ($('newPin').value.length < 8) throw new Error('Use pelo menos 8 caracteres.');
        await S.changePassword($('newPin').value);
      } else await savePin($('newPin').value);
      e.target.reset(); A.toast(remote ? 'Senha atualizada.' : 'PIN atualizado.');
    }
    catch (error) { A.toast(error.message); }
  });

  $('logout').addEventListener('click', () => { sessionStorage.removeItem(SESSION); S.logout?.(); location.reload(); });
  S.onChange(() => { if (!$('app').hidden) A.refresh(); });

  // No modo remoto, espera o banco responder para saber se já há login válido
  S.ready.then(() => {
    if (remote ? S.isAdmin() : sessionStorage.getItem(SESSION) && !creating()) open(); else showGate();
  });
})();
