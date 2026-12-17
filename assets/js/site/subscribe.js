/**
 * AX BARBEARIA · PEDIDO DE ASSINATURA (Clube AX)
 */
(() => {
  const S = window.AXStore, R = window.AXRules, U = window.AXUtils, C = window.AX_CONFIG;
  const { $, esc } = U;
  const form = $('subscribeForm'), feedback = $('subFeedback');

  const show = (html, error = false) => { feedback.className = `feedback${error ? ' error' : ''}`; feedback.innerHTML = html; };

  /** Confere os dígitos verificadores do CPF. */
  function validCPF(value) {
    const d = value.replace(/\D/g, '');
    if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    const check = size => ([...d.slice(0, size)].reduce((sum, n, i) => sum + n * (size + 1 - i), 0) * 10) % 11 % 10;
    return check(9) === Number(d[9]) && check(10) === Number(d[10]);
  }

  /** Aceita e-mail ou CPF. O CPF nunca é guardado por inteiro. */
  function readDocument(value) {
    const v = value.trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return v.toLowerCase();
    return validCPF(v) ? `CPF ***.${v.replace(/\D/g, '').slice(3, 6)}.***-**` : null;
  }

  // Botão "Assinar plano" do card: seleciona o plano e leva ao formulário
  $('plans').addEventListener('click', e => {
    const button = e.target.closest('[data-plan]');
    if (!button) return;
    $('subPlan').value = button.dataset.plan;
    form.scrollIntoView();
    $('subName').focus({ preventScroll: true });
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('subName').value.trim(), phone = $('subPhone').value, doc = readDocument($('subDoc').value);
    if (name.length < 3) return show('Informe seu nome completo.', true);
    if (!R.validPhone(phone)) return show('Informe o WhatsApp com DDD.', true);
    if (!doc) return show('Informe um CPF válido ou um e-mail.', true);
    try {
      const planId = $('subPlan').value;
      await S.subscribe({ name, phone, document: doc, planId });
      const text = `Olá! Quero assinar o ${S.plan(planId).name} da AX Barbearia.\nNome: ${name}\nWhatsApp: ${U.phoneBR(R.phoneDigits(phone))}`;
      const link = U.waLink(C.whatsapp, text);
      form.reset();
      show(`<strong>Pedido registrado.</strong> Combine o pagamento com a barbearia para ativar o plano.<br><a class="btn btn-gold btn-sm" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Enviar no WhatsApp</a>`);
    } catch (error) {
      show(esc(error.message), true);
    }
  });
})();
