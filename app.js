const uploadForm = document.getElementById('uploadForm');
const fileInput = document.getElementById('fileInput');
const fileText = document.getElementById('fileText');
const message = document.getElementById('message');
const fileList = document.getElementById('fileList');
const refreshBtn = document.getElementById('refreshBtn');
const loginBtn = document.getElementById('loginBtn');

fileInput.addEventListener('change', () => {
  fileText.textContent = fileInput.files[0]?.name || 'Klik untuk pilih file';
});

async function checkStatus() {
  const res = await fetch('/api/status');
  const data = await res.json();
  loginBtn.textContent = data.connected ? '✅ Drive Terhubung' : 'Hubungkan Google Drive';
}

function formatSize(size) {
  if (!size) return '-';
  const n = Number(size);
  if (n < 1024) return n + ' B';
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB';
  return (n / 1024 / 1024 / 1024).toFixed(1) + ' GB';
}

async function loadFiles() {
  fileList.innerHTML = '<p>Memuat file...</p>';
  const res = await fetch('/api/files');
  const data = await res.json();

  if (!res.ok) {
    fileList.innerHTML = `<p>${data.error || 'Belum terhubung ke Google Drive.'}</p>`;
    return;
  }

  if (!data.files.length) {
    fileList.innerHTML = '<p>Belum ada file.</p>';
    return;
  }

  fileList.innerHTML = data.files.map(file => `
    <div class="file-item">
      <div>
        <div class="file-name">${file.name}</div>
        <div class="file-meta">${formatSize(file.size)} • ${new Date(file.createdTime).toLocaleString('id-ID')}</div>
      </div>
      <div class="actions">
        <a class="action" href="${file.webViewLink}" target="_blank">Buka</a>
        <a class="action" href="/api/download/${file.id}">Download</a>
        <button class="action danger" onclick="deleteFile('${file.id}')">Hapus</button>
      </div>
    </div>
  `).join('');
}

uploadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!fileInput.files.length) return;

  const formData = new FormData();
  formData.append('file', fileInput.files[0]);

  message.textContent = 'Mengupload...';
  const res = await fetch('/api/upload', {
    method: 'POST',
    body: formData
  });
  const data = await res.json();

  if (!res.ok) {
    message.textContent = data.error || 'Upload gagal';
    return;
  }

  message.textContent = `✅ Upload berhasil: ${data.file.name}`;
  uploadForm.reset();
  fileText.textContent = 'Klik untuk pilih file';
  loadFiles();
});

async function deleteFile(fileId) {
  const yakin = confirm('Hapus file ini dari Google Drive?');
  if (!yakin) return;

  const res = await fetch(`/api/files/${fileId}`, { method: 'DELETE' });
  if (res.ok) loadFiles();
  else alert('Gagal menghapus file');
}

refreshBtn.addEventListener('click', loadFiles);
checkStatus();
loadFiles();
