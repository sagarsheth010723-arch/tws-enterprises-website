(() => {
  const form = document.querySelector('form[data-service]');
  if (!form) return;
  const field = name => form.elements.namedItem(name);
  const submit = form.querySelector('button[type="submit"]');
  const status = form.querySelector('[data-enquiry-status]');
  const number = String(settings.whatsapp || '').replace(/\D/g, '');
  const account = field('Selected account size');
  function updateAccount() {
    const value = document.querySelector('input[name="tf-size"]:checked')?.value;
    account.value = value ? '₹' + Number(value).toLocaleString('en-IN') : '';
  }
  if (account) {
    updateAccount();
    for (const size of document.querySelectorAll('input[name="tf-size"]')) size.addEventListener('change', updateAccount);
    document.getElementById('rmEnquire46').addEventListener('click', () => {
      document.getElementById('tf-dialog').close();
      updateAccount();
      field('Full name').focus({preventScroll:true});
    });
  }
  const order = field('Order placed?');
  if (order) {
    const reference = field('Order reference');
    const updateReference = () => {
      reference.disabled = order.value !== 'Yes';
      reference.parentElement.hidden = reference.disabled;
    };
    order.addEventListener('change', updateReference);
    updateReference();
  }
  if (!/^[1-9]\d{7,14}$/.test(number)) {
    status.textContent = 'WhatsApp is unavailable. Please use the contact page.';
    return;
  }
  const phone = field('WhatsApp number');
  phone.addEventListener('input', () => phone.setCustomValidity(''));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const digits = phone.value.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      phone.setCustomValidity('Enter a valid WhatsApp number.');
      phone.reportValidity();
      return;
    }
    if (account) updateAccount();
    const message = Array.from(new FormData(form))
      .filter(([,value]) => value.trim())
      .map(([label,value]) => label + ': ' + value.trim());
    status.textContent = 'Review and send the message in WhatsApp.';
    location.assign('https://wa.me/' + number + '?text=' + encodeURIComponent(form.dataset.service + ' enquiry\n\n' + message.join('\n')));
  });
  submit.disabled = false;
})();
