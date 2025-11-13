// public/js/main.js
document.addEventListener('DOMContentLoaded', async () => {
  const BASE_URL = 'https://app-peserta.hadiahkugratis.com/core-value';
  const KEY_HAS_VOTED = 'hasVoted';
  const alertPlaceholder = document.getElementById('alert-placeholder');
  const form = document.getElementById('voteForm');
  const submitBtn = document.getElementById('submitBtn');
  const selects = document.querySelectorAll('.candidate-select');

  const showAlert = (message, type = 'danger', timeout = 4000) => {
    alertPlaceholder.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
    if (timeout) setTimeout(() => (alertPlaceholder.innerHTML = ''), timeout);
  };

  if (localStorage.getItem(KEY_HAS_VOTED)) {
    showAlert('Anda sudah mengirim voting. Tidak bisa mengirim ulang.', 'info', 8000);
    submitBtn.disabled = true;
  }

  // Preload UI
  selects.forEach(sel => sel.innerHTML = `<option>Loading...</option>`);

  // Load candidates
  let candidates = [];
  try {
    const res = await axios.get(`${BASE_URL}/candidates`);
    candidates = res.data || [];
  } catch (err) {
    console.error('Error loading candidates:', err);
    showAlert('Gagal memuat kandidat. Silakan refresh halaman.', 'danger', 8000);
    submitBtn.disabled = true;
    return;
  }

  selects.forEach(sel => {
    sel.innerHTML = `<option value="">-- Pilih kandidat --</option>` + 
      candidates.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  });

  const updateDisabledOptions = () => {
    const chosen = new Set([...selects].map(s => s.value).filter(Boolean));
    selects.forEach(s => {
      [...s.options].forEach(opt => {
        if (!opt.value) return;
        opt.disabled = opt.value !== s.value && chosen.has(opt.value);
      });
    });
  };
  selects.forEach(s => s.addEventListener('change', updateDisabledOptions));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (localStorage.getItem(KEY_HAS_VOTED)) {
      showAlert('Anda sudah mengirim voting. Tidak bisa mengirim ulang.', 'warning');
      return;
    }

    const payload = {};
    let allSelected = true;
    selects.forEach(s => {
      payload[s.dataset.key] = s.value ? Number(s.value) : null;
      if (!s.value) allSelected = false;
    });

    if (!allSelected) return showAlert('Silakan pilih nama untuk semua value.', 'warning');
    const vals = Object.values(payload);
    if (new Set(vals).size !== vals.length)
      return showAlert('Setiap nama hanya boleh dipilih satu kali.', 'warning');

    try {
      submitBtn.disabled = true;
      submitBtn.innerText = 'Mengirim...';
      await axios.post(`${BASE_URL}/votes`, payload);
      localStorage.setItem(KEY_HAS_VOTED, '1');
      form.reset();
      selects.forEach(s => s.disabled = true);
      showAlert('Voting berhasil dikirim. Terima kasih!', 'success', 6000);
    } catch (err) {
      console.error(err);
      submitBtn.disabled = false;
      submitBtn.innerText = 'Kirim Voting';
      const msg = err?.response?.data?.error || 'Gagal mengirim voting.';
      showAlert(msg, 'danger', 6000);
    }
  });

  updateDisabledOptions();
});
