const panels = Array.from(document.querySelectorAll('[data-panel]'));
const navigationButtons = Array.from(document.querySelectorAll('[data-view]'));
const sidebar = document.getElementById('sidebar');
const sidebarScrim = document.getElementById('sidebar-scrim');
const menuToggle = document.getElementById('menu-toggle');
const toastRegion = document.getElementById('toast-region');
const patientForm = document.getElementById('patient-form');
const recordsBody = document.getElementById('records-body');
const patientCount = document.getElementById('patient-count');
const statPatientTotal = document.getElementById('stat-patient-total');
const recordsCount = document.getElementById('records-count');
const emptySearch = document.getElementById('empty-search');
const regionDataUrl = 'data/indonesia-regions.json';

const assessmentFields = [
  ['history', 'Riwayat singkat / hasil wawancara & observasi perilaku selama tes'],
  ['interpretation', 'Ringkasan hasil & interpretasi (misalnya skor IQ, profil kognitif, minat/bakat, atau dinamika kepribadian)'],
  ['condition', 'Kesimpulan / gambaran kondisi psikologis (termasuk indikasi atau diagnosis kerja bila relevan)'],
  ['strengths', 'Kelebihan & area yang perlu dikembangkan'],
  ['recommendation', 'Rekomendasi tindak lanjut (saran praktis, rencana terapi/konseling, penyesuaian belajar/kerja, atau rujukan)']
];

const psychologists = [
  { id: 'psych-a', name: 'Psikolog A (contoh)', days: [0, 1, 3, 5], hours: '09.00–15.00', start: '09:00', end: '15:00' },
  { id: 'psych-b', name: 'Psikolog B (contoh)', days: [0, 2, 4, 6], hours: '10.00–17.00', start: '10:00', end: '17:00' },
  { id: 'psych-c', name: 'Psikolog C (contoh)', days: [0, 1, 4, 6], hours: '09.00–18.00', start: '09:00', end: '18:00' }
];
const weekdayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const blankAssessment = () => Object.fromEntries(assessmentFields.map(([key]) => [key, '']));
const makeVisit = (date, time, psychologist, purpose) => ({
  date, time, psychologist, purpose, assessment: blankAssessment()
});

const patients = [
  { id: 'patient-1', medicalRecordNumber: 1, fullName: 'Nabila Putri', gender: 'Perempuan', age: 'Data simulasi', guardianName: 'Data simulasi', guardianRole: 'Orang tua', guardianPhone: '—', payer: 'Umum', address: 'Data simulasi', visits: [makeVisit('2026-12-20', '09:00', 'Psikolog A (contoh)', 'Konseling individu (dewasa)'), makeVisit('2026-12-13', '09:00', 'Psikolog A (contoh)', 'Konseling individu (dewasa)')] },
  { id: 'patient-2', medicalRecordNumber: 2, fullName: 'Bima Saputra', gender: 'Laki-laki', age: 'Data simulasi', guardianName: 'Data simulasi', guardianRole: 'Orang tua', guardianPhone: '—', payer: 'Umum', address: 'Data simulasi', visits: [makeVisit('2026-12-20', '10:30', 'Psikolog B (contoh)', 'Konseling individu (dewasa)')] },
  { id: 'patient-3', medicalRecordNumber: 3, fullName: 'Sinta Maharani', gender: 'Perempuan', age: 'Data simulasi', guardianName: 'Data simulasi', guardianRole: 'Suami', guardianPhone: '—', payer: 'Asuransi', address: 'Data simulasi', visits: [makeVisit('2026-12-20', '11:45', 'Psikolog C (contoh)', 'Konseling pasangan & pranikah')] },
  { id: 'patient-4', medicalRecordNumber: 4, fullName: 'Arga Pratama', gender: 'Laki-laki', age: 'Data simulasi', guardianName: 'Data simulasi', guardianRole: 'Orang tua', guardianPhone: '—', payer: 'Umum', address: 'Data simulasi', visits: [makeVisit('2026-12-20', '13:00', 'Psikolog A (contoh)', 'Konseling keluarga & parenting')] },
  { id: 'patient-5', medicalRecordNumber: 5, fullName: 'Dinda Lestari', gender: 'Perempuan', age: 'Data simulasi', guardianName: 'Data simulasi', guardianRole: 'Keluarga lainnya', guardianPhone: '—', payer: 'Umum', address: 'Data simulasi', visits: [makeVisit('2026-12-19', '14:00', 'Psikolog B (contoh)', 'Konseling anak & remaja')] }
];

let nextMedicalRecordNumber = 6;
let toastTimer;
let regionDataPromise;
let provincesLoaded = false;

function setView(viewName) {
  const targetPanel = panels.find((panel) => panel.dataset.panel === viewName);
  if (!targetPanel) return;

  document.querySelector('.app-shell').classList.toggle('is-sign-in', viewName === 'sign-in');
  panels.forEach((panel) => {
    const isCurrent = panel === targetPanel;
    panel.hidden = !isCurrent;
    panel.classList.toggle('is-visible', isCurrent);
  });

  navigationButtons.forEach((button) => {
    const isCurrent = button.dataset.view === viewName || (viewName === 'patient-detail' && button.dataset.view === 'records');
    button.classList.toggle('is-active', isCurrent && button.classList.contains('nav-link'));
    if (button.classList.contains('nav-link')) {
      if (isCurrent) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
  });

  const breadcrumbNames = { dashboard: 'Dasbor', patients: 'Pasien', records: 'Rekam medis', 'patient-detail': 'Rekam medis', appointments: 'Janji temu', settings: 'Pengaturan' };
  const breadcrumb = document.getElementById('breadcrumb-current');
  if (breadcrumb) breadcrumb.textContent = breadcrumbNames[viewName] || 'Heartspace Clinic';
  if (viewName === 'patients' && !provincesLoaded) loadProvinces();
  if (viewName === 'records') renderPatients(document.getElementById('records-search').value);
  closeSidebar();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openSidebar() {
  sidebar.classList.add('is-open');
  sidebarScrim.classList.add('is-visible');
  menuToggle.setAttribute('aria-expanded', 'true');
  menuToggle.setAttribute('aria-label', 'Tutup navigasi');
}

function closeSidebar() {
  sidebar.classList.remove('is-open');
  sidebarScrim.classList.remove('is-visible');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Buka navigasi');
}

function showToast(title, message) {
  window.clearTimeout(toastTimer);
  toastRegion.replaceChildren();
  const toast = document.createElement('div');
  toast.className = 'toast';
  const icon = document.createElement('span');
  icon.className = 'toast-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '✓';
  const copy = document.createElement('span');
  const heading = document.createElement('strong');
  heading.textContent = title;
  const detail = document.createElement('span');
  detail.textContent = message;
  copy.append(heading, detail);
  toast.append(icon, copy);
  toastRegion.append(toast);
  toastTimer = window.setTimeout(() => toast.remove(), 4800);
}

function formatMedicalRecord(number) {
  return String(number).padStart(6, '0').replace(/(\d{2})(?=\d)/g, '$1-');
}

function getInitials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
}

function createCell(text) {
  const cell = document.createElement('td');
  cell.textContent = text;
  return cell;
}

function renderPatients(query = '') {
  if (!recordsBody) return;
  const search = query.trim().toLocaleLowerCase('id-ID');
  const numericSearch = search.replace(/\D/g, '');
  const matches = patients.filter((patient) =>
    patient.fullName.toLocaleLowerCase('id-ID').includes(search) ||
    formatMedicalRecord(patient.medicalRecordNumber).includes(search) ||
    (numericSearch && String(patient.medicalRecordNumber).padStart(6, '0').includes(numericSearch))
  );
  recordsBody.replaceChildren();

  matches.forEach((patient, index) => {
    const row = document.createElement('tr');
    const nameCell = document.createElement('td');
    const person = document.createElement('span');
    person.className = 'table-person';
    const avatar = document.createElement('span');
    avatar.className = `avatar ${['avatar-green', 'avatar-peach', 'avatar-lavender', 'avatar-blue', 'avatar-rose'][index % 5]}`;
    avatar.textContent = getInitials(patient.fullName);
    const nameWrap = document.createElement('span');
    const nameButton = document.createElement('button');
    nameButton.type = 'button';
    nameButton.className = 'record-link';
    nameButton.dataset.patientId = patient.id;
    nameButton.textContent = patient.fullName;
    const detail = document.createElement('small');
    detail.textContent = patient.gender || 'Data simulasi';
    nameWrap.append(nameButton, detail);
    person.append(avatar, nameWrap);
    nameCell.append(person);

    const lastVisit = patient.visits[0];
    const psychologistCell = createCell(lastVisit ? lastVisit.psychologist : 'Belum ada janji temu');
    const visitDate = lastVisit ? new Date(`${lastVisit.date}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
    row.append(nameCell, createCell(formatMedicalRecord(patient.medicalRecordNumber)), psychologistCell, createCell(visitDate));
    const actionCell = document.createElement('td');
    const openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'button button-secondary record-open';
    openButton.dataset.patientId = patient.id;
    openButton.textContent = 'Lihat';
    actionCell.append(openButton);
    row.append(actionCell);
    recordsBody.append(row);
  });

  const recordCount = patients.length;
  recordsCount.textContent = `Menampilkan ${matches.length} dari ${recordCount} data pasien simulasi`;
  emptySearch.hidden = matches.length > 0;
}

function createDetailItem(label, value) {
  const item = document.createElement('div');
  item.className = 'detail-item';
  const heading = document.createElement('span');
  heading.textContent = label;
  const content = document.createElement('strong');
  content.textContent = value || 'Belum diisi';
  item.append(heading, content);
  return item;
}

function renderPatientDetails(patient) {
  document.getElementById('detail-patient-name').textContent = patient.fullName;
  document.getElementById('detail-patient-meta').textContent = `No. RM ${formatMedicalRecord(patient.medicalRecordNumber)} · Data simulasi`;
  const summary = document.getElementById('patient-summary');
  summary.replaceChildren(
    createDetailItem('Tempat lahir', patient.birthPlace),
    createDetailItem('Tanggal lahir', patient.dob ? new Date(`${patient.dob}T00:00:00`).toLocaleDateString('id-ID') : 'Data simulasi'),
    createDetailItem('Umur', patient.age),
    createDetailItem('Jenis kelamin', patient.gender),
    createDetailItem('Agama', patient.religion),
    createDetailItem('Status pernikahan', patient.maritalStatus),
    createDetailItem('Pendidikan terakhir', patient.education),
    createDetailItem('Pekerjaan', patient.occupation),
    createDetailItem('Alamat', patient.address),
    createDetailItem('Penanggung jawab', `${patient.guardianName} · ${patient.guardianRole}`),
    createDetailItem('Nomor HP penanggung jawab', patient.guardianPhone),
    createDetailItem('Penjamin', patient.payer)
  );

  const history = document.getElementById('visit-history');
  history.replaceChildren();
  if (!patient.visits.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-search';
    empty.textContent = 'Belum ada riwayat kunjungan untuk pasien ini.';
    history.append(empty);
    return;
  }

  patient.visits.forEach((visit, index) => {
    const card = document.createElement('article');
    card.className = 'visit-card';
    const header = document.createElement('div');
    header.className = 'visit-card-heading';
    const heading = document.createElement('h3');
    heading.textContent = `Kunjungan ${patient.visits.length - index}`;
    const date = document.createElement('span');
    date.textContent = `${new Date(`${visit.date}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} · ${visit.time || 'Jam belum ditentukan'}`;
    header.append(heading, date);
    const metadata = document.createElement('div');
    metadata.className = 'visit-metadata';
    metadata.append(
      createDetailItem('Nama psikolog', visit.psychologist),
      createDetailItem('Tujuan pemeriksaan', visit.purpose)
    );

    const form = document.createElement('form');
    form.className = 'assessment-form';
    form.dataset.patientId = patient.id;
    form.dataset.visitIndex = String(index);
    const formHeading = document.createElement('h4');
    formHeading.textContent = 'Hasil asesmen psikolog';
    form.append(formHeading);
    assessmentFields.forEach(([key, label]) => {
      const field = document.createElement('label');
      field.className = 'field';
      const fieldLabel = document.createElement('span');
      fieldLabel.textContent = label;
      const textarea = document.createElement('textarea');
      textarea.name = key;
      textarea.rows = 3;
      textarea.value = visit.assessment[key] || '';
      textarea.placeholder = 'Belum diisi. Catatan asesmen hanya tersimpan sementara di halaman demo.';
      field.append(fieldLabel, textarea);
      form.append(field);
    });
    const saveButton = document.createElement('button');
    saveButton.type = 'submit';
    saveButton.className = 'button button-primary';
    saveButton.textContent = 'Simpan asesmen sementara';
    form.append(saveButton);
    card.append(header, metadata, form);
    history.append(card);
  });
}

function ageFromDate(dateValue) {
  if (!dateValue) return '';
  const parts = dateValue.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const [birthYear, birthMonth, birthDay] = parts;
  const now = new Date();
  let years = now.getFullYear() - birthYear;
  let months = now.getMonth() + 1 - birthMonth;
  let days = now.getDate() - birthDay;
  if (days < 0) {
    months -= 1;
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return '';
  return `${years} tahun ${months} bulan ${days} hari`;
}

function todayIso() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function setSelectOptions(select, items, placeholder) {
  const fragment = document.createDocumentFragment();
  const firstOption = document.createElement('option');
  firstOption.value = '';
  firstOption.textContent = placeholder;
  fragment.append(firstOption);
  items.forEach((item) => {
    const option = document.createElement('option');
    option.value = item.code;
    option.textContent = item.name;
    fragment.append(option);
  });
  select.replaceChildren(fragment);
}

async function getRegions(level, parentCode) {
  if (!regionDataPromise) {
    regionDataPromise = fetch(regionDataUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`Data wilayah merespons ${response.status}.`);
        return response.json();
      })
      .then((payload) => {
        if (!Array.isArray(payload.regions)) throw new Error('Format data wilayah tidak dikenali.');
        return payload.regions;
      })
      .catch((error) => {
        regionDataPromise = null;
        throw error;
      });
  }
  const rows = await regionDataPromise;
  return rows.filter((item) => item.level === level && item.parentCode === parentCode);
}

function setRegionStatus(message, failed = false) {
  const status = document.getElementById('region-status');
  status.textContent = message;
  status.classList.toggle('is-error', failed);
  document.getElementById('retry-regions').hidden = !failed;
}

async function loadProvinces() {
  const province = document.getElementById('province-select');
  const regency = document.getElementById('regency-select');
  const district = document.getElementById('district-select');
  const village = document.getElementById('village-select');
  setRegionStatus('Memuat daftar provinsi resmi…');
  province.disabled = true;
  try {
    const rows = await getRegions(1, '');
    setSelectOptions(province, rows, 'Pilih provinsi');
    province.disabled = false;
    provincesLoaded = true;
    setRegionStatus('Data wilayah Indonesia lengkap dimuat secara lokal (pembaruan sumber: 13 Februari 2026).');
  } catch (error) {
    setRegionStatus(`Tidak dapat memuat data wilayah lokal. ${error.message} Periksa file data/indonesia-regions.json, lalu coba lagi.`, true);
  }
  [regency, district, village].forEach((select, index) => {
    select.disabled = true;
    setSelectOptions(select, [], ['Pilih provinsi dahulu', 'Pilih kabupaten/kota dahulu', 'Pilih kecamatan dahulu'][index]);
  });
}

async function loadChildRegions(parentSelect, childSelect, level, placeholder) {
  childSelect.disabled = true;
  setSelectOptions(childSelect, [], placeholder);
  if (!parentSelect.value) return;
  setRegionStatus('Memuat pilihan wilayah…');
  try {
    const rows = await getRegions(level, parentSelect.value);
    setSelectOptions(childSelect, rows, placeholder);
    childSelect.disabled = false;
    setRegionStatus('Data wilayah Indonesia lengkap dimuat secara lokal (pembaruan sumber: 13 Februari 2026).');
  } catch (error) {
    setRegionStatus(`Pilihan wilayah gagal dimuat. ${error.message} Coba muat ulang data wilayah.`, true);
  }
}

function fillPsychologists() {
  const select = document.getElementById('psychologist-select');
  psychologists.forEach((psychologist) => {
    const option = document.createElement('option');
    option.value = psychologist.id;
    option.textContent = psychologist.name;
    select.append(option);
  });
}

function updatePsychologistSchedule() {
  const psychologist = psychologists.find((item) => item.id === document.getElementById('psychologist-select').value);
  const schedule = document.getElementById('psychologist-schedule');
  if (!psychologist) {
    schedule.textContent = 'Pilih psikolog untuk melihat hari dan jam praktik.';
    return;
  }
  const days = psychologist.days.map((day) => weekdayNames[day]).join(', ');
  schedule.textContent = `Jadwal contoh ${psychologist.name}: ${days}, pukul ${psychologist.hours}. Ganti dengan jadwal praktik klinik yang sebenarnya.`;
}

function validateForm() {
  let firstInvalidField = null;
  const fields = Array.from(patientForm.querySelectorAll('.field'));
  fields.forEach((field) => {
    field.classList.remove('has-error');
    const input = field.querySelector('input[required], select[required], textarea[required]');
    const error = field.querySelector('.field-error');
    if (!input || !error || field.hidden) return;

    let message = '';
    if (!input.value.trim()) {
      message = 'Bagian ini wajib diisi.';
    } else if (input.name === 'dob' && input.value > todayIso()) {
      message = 'Tanggal lahir tidak boleh di masa depan.';
    } else if (input.name === 'appointmentDate' && input.value < todayIso()) {
      message = 'Tanggal kunjungan tidak boleh sebelum hari ini.';
    } else if (input.name === 'guardianPhone' && !/^[+()\d\s.-]{8,20}$/.test(input.value.trim())) {
      message = 'Masukkan nomor HP yang valid.';
    }

    if (message) {
      field.classList.add('has-error');
      error.textContent = message;
      if (!firstInvalidField) firstInvalidField = input;
    } else {
      error.textContent = '';
    }
  });

  const insurance = patientForm.elements.insuranceName;
  const insuranceField = document.getElementById('insurance-field');
  if (patientForm.elements.payer.value === 'Asuransi' && !insurance.value.trim()) {
    insuranceField.classList.add('has-error');
    insuranceField.querySelector('.field-error').textContent = 'Nama asuransi wajib diisi.';
    if (!firstInvalidField) firstInvalidField = insurance;
  }

  const psychologist = psychologists.find((item) => item.id === patientForm.elements.psychologist.value);
  const dateInput = patientForm.elements.appointmentDate;
  const timeInput = patientForm.elements.appointmentTime;
  if (psychologist && dateInput.value && !dateInput.closest('.field').classList.contains('has-error')) {
    const day = new Date(`${dateInput.value}T00:00:00`).getDay();
    const dateError = dateInput.closest('.field').querySelector('.field-error');
    if (!psychologist.days.includes(day)) {
      dateInput.closest('.field').classList.add('has-error');
      dateError.textContent = `Jadwal ${psychologist.name} tersedia pada ${psychologist.days.map((value) => weekdayNames[value]).join(', ')}.`;
      if (!firstInvalidField) firstInvalidField = dateInput;
    }
  }
  if (psychologist && timeInput.value) {
    const timeError = timeInput.closest('.field').querySelector('.field-error');
    if (timeInput.value < psychologist.start || timeInput.value >= psychologist.end) {
      timeInput.closest('.field').classList.add('has-error');
      timeError.textContent = `Jam praktik ${psychologist.name} pukul ${psychologist.hours}.`;
      if (!firstInvalidField) firstInvalidField = timeInput;
    }
  }

  const consent = patientForm.elements.consent;
  const consentLabel = consent.closest('.consent-check');
  consentLabel.classList.toggle('has-error', !consent.checked);
  if (!consent.checked && !firstInvalidField) firstInvalidField = consent;
  if (firstInvalidField) firstInvalidField.focus();
  return !firstInvalidField;
}

function appendPatient(patient) {
  patients.unshift(patient);
  nextMedicalRecordNumber += 1;
  patientCount.textContent = String(patients.length);
  statPatientTotal.textContent = String(patients.length);
  renderPatients(document.getElementById('records-search').value);
}

navigationButtons.forEach((button) => {
  button.addEventListener('click', () => setView(button.dataset.view));
});

document.querySelectorAll('[data-action="new-patient"]').forEach((button) => {
  button.addEventListener('click', () => setView('patients'));
});
document.querySelector('[data-action="forgot-password"]').addEventListener('click', () => {
  showToast('Reset kata sandi belum terhubung', 'Halaman ini hanya pratinjau visual.');
});
document.getElementById('sign-in-form').addEventListener('submit', (event) => {
  event.preventDefault();
  showToast('Fitur masuk belum terhubung', 'Pratinjau ini tidak mengautentikasi atau menyimpan kredensial Anda.');
});

menuToggle.addEventListener('click', () => {
  if (sidebar.classList.contains('is-open')) closeSidebar();
  else openSidebar();
});
sidebarScrim.addEventListener('click', closeSidebar);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeSidebar();
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    document.getElementById('global-search').focus();
  }
});

patientForm.elements.dob.addEventListener('input', (event) => {
  document.getElementById('patient-age').value = ageFromDate(event.target.value);
});
patientForm.elements.appointmentDate.min = todayIso();
patientForm.elements.dob.max = todayIso();
document.getElementById('payer-select').addEventListener('change', (event) => {
  const field = document.getElementById('insurance-field');
  const isInsurance = event.target.value === 'Asuransi';
  field.hidden = !isInsurance;
  patientForm.elements.insuranceName.required = isInsurance;
  if (!isInsurance) {
    patientForm.elements.insuranceName.value = '';
    field.classList.remove('has-error');
    field.querySelector('.field-error').textContent = '';
  }
});
document.getElementById('psychologist-select').addEventListener('change', updatePsychologistSchedule);

const provinceSelect = document.getElementById('province-select');
const regencySelect = document.getElementById('regency-select');
const districtSelect = document.getElementById('district-select');
const villageSelect = document.getElementById('village-select');
provinceSelect.addEventListener('change', async () => {
  setSelectOptions(districtSelect, [], 'Pilih kabupaten/kota dahulu');
  setSelectOptions(villageSelect, [], 'Pilih kecamatan dahulu');
  districtSelect.disabled = true;
  villageSelect.disabled = true;
  await loadChildRegions(provinceSelect, regencySelect, 2, 'Pilih kabupaten/kota');
});
regencySelect.addEventListener('change', async () => {
  setSelectOptions(villageSelect, [], 'Pilih kecamatan dahulu');
  villageSelect.disabled = true;
  await loadChildRegions(regencySelect, districtSelect, 3, 'Pilih kecamatan');
});
districtSelect.addEventListener('change', async () => {
  await loadChildRegions(districtSelect, villageSelect, 4, 'Pilih kelurahan/desa');
});
document.getElementById('retry-regions').addEventListener('click', loadProvinces);
fillPsychologists();
renderPatients();
document.getElementById('today-label').textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toLocaleUpperCase('id-ID');
document.getElementById('appointments-date-title').textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

patientForm.addEventListener('input', (event) => {
  const field = event.target.closest('.field');
  if (field) {
    field.classList.remove('has-error');
    const error = field.querySelector('.field-error');
    if (error) error.textContent = '';
  }
});
patientForm.elements.consent.addEventListener('change', (event) => {
  event.target.closest('.consent-check').classList.remove('has-error');
});
patientForm.addEventListener('reset', () => {
  window.setTimeout(() => {
    document.getElementById('patient-age').value = '';
    document.getElementById('insurance-field').hidden = true;
    patientForm.elements.insuranceName.required = false;
    updatePsychologistSchedule();
    setSelectOptions(regencySelect, [], 'Pilih provinsi dahulu');
    setSelectOptions(districtSelect, [], 'Pilih kabupaten/kota dahulu');
    setSelectOptions(villageSelect, [], 'Pilih kecamatan dahulu');
    regencySelect.disabled = true;
    districtSelect.disabled = true;
    villageSelect.disabled = true;
  });
});

patientForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!validateForm()) {
    showToast('Periksa kembali formulir', 'Lengkapi kolom wajib dan pastikan jadwal sesuai jam praktik psikolog.');
    return;
  }

  const data = new FormData(patientForm);
  const psychologist = psychologists.find((item) => item.id === data.get('psychologist'));
  const fullName = String(data.get('fullName')).trim();
  const addressParts = [
    String(data.get('streetAddress')).trim(),
    data.get('rt') ? `RT ${data.get('rt')}` : '',
    data.get('rw') ? `RW ${data.get('rw')}` : '',
    data.get('village') ? villageSelect.selectedOptions[0].textContent : '',
    data.get('district') ? districtSelect.selectedOptions[0].textContent : '',
    data.get('regency') ? regencySelect.selectedOptions[0].textContent : '',
    data.get('province') ? provinceSelect.selectedOptions[0].textContent : '',
    data.get('postalCode') ? `Kode pos ${data.get('postalCode')}` : ''
  ].filter(Boolean).join(', ');
  const patient = {
    id: `patient-${nextMedicalRecordNumber}`,
    medicalRecordNumber: nextMedicalRecordNumber,
    fullName,
    birthPlace: String(data.get('birthPlace')).trim(),
    dob: String(data.get('dob')),
    age: ageFromDate(String(data.get('dob'))),
    gender: String(data.get('gender')),
    religion: String(data.get('religion')),
    maritalStatus: String(data.get('maritalStatus')),
    education: String(data.get('education')),
    occupation: String(data.get('occupation')).trim(),
    address: addressParts,
    guardianName: String(data.get('guardianName')).trim(),
    guardianRole: String(data.get('guardianRole')),
    guardianPhone: String(data.get('guardianPhone')).trim(),
    payer: String(data.get('payer')),
    insuranceName: String(data.get('insuranceName')).trim(),
    visits: [makeVisit(String(data.get('appointmentDate')), String(data.get('appointmentTime')), psychologist.name, String(data.get('visitPurpose')))]
  };
  appendPatient(patient);
  patientForm.reset();
  document.getElementById('records-search').value = '';
  renderPatients();
  showToast('Pasien berhasil didaftarkan', `No. RM ${formatMedicalRecord(patient.medicalRecordNumber)} · data hanya tersimpan sementara di halaman ini.`);
  setView('records');
});

recordsBody.addEventListener('click', (event) => {
  const button = event.target.closest('[data-patient-id]');
  if (!button) return;
  const patient = patients.find((item) => item.id === button.dataset.patientId);
  if (!patient) return;
  renderPatientDetails(patient);
  setView('patient-detail');
});
document.getElementById('records-search').addEventListener('input', (event) => renderPatients(event.target.value));
document.getElementById('global-search').addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' || !event.currentTarget.value.trim()) return;
  setView('records');
  const search = document.getElementById('records-search');
  search.value = event.currentTarget.value.trim();
  renderPatients(search.value);
});

document.getElementById('visit-history').addEventListener('submit', (event) => {
  const form = event.target.closest('.assessment-form');
  if (!form) return;
  event.preventDefault();
  const patient = patients.find((item) => item.id === form.dataset.patientId);
  const visit = patient && patient.visits[Number(form.dataset.visitIndex)];
  if (!visit) {
    showToast('Catatan tidak dapat ditemukan', 'Muat ulang rekam medis pasien lalu coba kembali.');
    return;
  }
  const data = new FormData(form);
  assessmentFields.forEach(([key]) => { visit.assessment[key] = String(data.get(key) || '').trim(); });
  showToast('Asesmen tersimpan sementara', 'Catatan ini akan hilang saat halaman dimuat ulang.');
});
