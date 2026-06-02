const express = require('express');
const multer = require('multer');
const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const upload = multer({ dest: 'temp_uploads/' });
const PORT = process.env.PORT || 3000;
const TOKEN_PATH = path.join(__dirname, 'token.json');

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

function loadToken() {
  if (fs.existsSync(TOKEN_PATH)) {
    const token = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8'));
    oauth2Client.setCredentials(token);
    return true;
  }
  return false;
}

function requireAuth(req, res, next) {
  if (!loadToken()) {
    return res.status(401).json({
      error: 'Belum login Google Drive',
      loginUrl: '/auth/google'
    });
  }
  next();
}

app.get('/auth/google', (req, res) => {
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/drive.file']
  });
  res.redirect(url);
});

app.get('/oauth2callback', async (req, res) => {
  try {
    const { code } = req.query;
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);
    fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
    res.send(`
      <html>
      <head><title>Berhasil Login</title></head>
      <body style="font-family:Arial;text-align:center;padding:50px">
        <h2>✅ Google Drive berhasil terhubung</h2>
        <p>Silakan kembali ke halaman utama.</p>
        <a href="/">Kembali</a>
      </body>
      </html>
    `);
  } catch (error) {
    console.error(error);
    res.status(500).send('Gagal login Google Drive');
  }
});

app.get('/api/status', (req, res) => {
  res.json({ connected: loadToken() });
});

app.post('/api/upload', requireAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'File belum dipilih' });

    const drive = google.drive({ version: 'v3', auth: oauth2Client });
    const fileMetadata = { name: req.file.originalname };

    if (process.env.DRIVE_FOLDER_ID && process.env.DRIVE_FOLDER_ID !== 'opsional_id_folder_google_drive') {
      fileMetadata.parents = [process.env.DRIVE_FOLDER_ID];
    }

    const media = {
      mimeType: req.file.mimetype,
      body: fs.createReadStream(req.file.path)
    };

    const response = await drive.files.create({
      resource: fileMetadata,
      media,
      fields: 'id,name,webViewLink,webContentLink'
    });

    fs.unlinkSync(req.file.path);

    res.json({
      success: true,
      file: response.data
    });
  } catch (error) {
    console.error(error);
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ error: 'Upload gagal' });
  }
});

app.get('/api/files', requireAuth, async (req, res) => {
  try {
    const drive = google.drive({ version: 'v3', auth: oauth2Client });
    const folderQuery = process.env.DRIVE_FOLDER_ID && process.env.DRIVE_FOLDER_ID !== 'opsional_id_folder_google_drive'
      ? `'${process.env.DRIVE_FOLDER_ID}' in parents and trashed=false`
      : 'trashed=false';

    const response = await drive.files.list({
      q: folderQuery,
      pageSize: 30,
      fields: 'files(id,name,mimeType,size,createdTime,webViewLink,webContentLink)',
      orderBy: 'createdTime desc'
    });

    res.json({ files: response.data.files || [] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Gagal mengambil daftar file' });
  }
});

app.get('/api/download/:fileId', requireAuth, async (req, res) => {
  try {
    const drive = google.drive({ version: 'v3', auth: oauth2Client });
    const fileId = req.params.fileId;

    const meta = await drive.files.get({
      fileId,
      fields: 'name,mimeType'
    });

    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(meta.data.name)}"`);
    res.setHeader('Content-Type', meta.data.mimeType || 'application/octet-stream');

    const response = await drive.files.get(
      { fileId, alt: 'media' },
      { responseType: 'stream' }
    );

    response.data.on('error', err => {
      console.error('Download stream error', err);
      if (!res.headersSent) res.status(500).end('Download gagal');
    });

    response.data.pipe(res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Download gagal. File Google Docs/Sheets/Slides perlu diekspor, bukan diunduh langsung.' });
  }
});

app.delete('/api/files/:fileId', requireAuth, async (req, res) => {
  try {
    const drive = google.drive({ version: 'v3', auth: oauth2Client });
    await drive.files.delete({ fileId: req.params.fileId });
    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Gagal menghapus file' });
  }
});

app.listen(PORT, () => {
  console.log(`Server jalan di http://localhost:${PORT}`);
});
