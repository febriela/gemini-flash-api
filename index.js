const express = require('express');
const dotenv = require('dotenv');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI} = require('@google/generative-ai');
const { buffer } = require('stream/consumers');


function imageToGenerativePart(base64Data, mimeType) {
  return {
    inlineData: {
      data: base64Data,
      mimeType
    }
  };
}

dotenv.config()
const app = express();
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({model: 'models/gemini-2.0-flash'});

const upload = multer({ dest: 'uploads/'});

const PORT = 3000;

app.listen(PORT, () => {
  console.log(`Gemini API server is running at http://localhost:${PORT}`);
});

app.post('/generate-text', async (req, res) => {
  const { prompt } = req.body;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    res.status(500).json({ error:error.message });
  }

 
});



app.post('/generate-from-image', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Tidak ada file gambar yang diunggah.' });
  }

  try {
    const prompt = req.body.prompt || 'Deskripsikan gambar ini';
    
  
    const imagePath = req.file.path;
    const mimeType = req.file.mimetype;
    const fileBuffer = fs.readFileSync(imagePath);

    // Mengubah buffer menjadi string base64
    const base64Image = fileBuffer.toString('base64');

    // Memanggil fungsi imageToGenerativePart dengan data base64 dan mimeType
    const image = imageToGenerativePart(base64Image, mimeType);
    // ----------------------------------------------------
    
    const result = await model.generateContent([prompt, image]);
    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    fs.unlinkSync(req.file.path);
  }
});


app.post('/generate-from-document', upload.single('document'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Tidak ada dokumen yang diunggah.' });
  }

  const filePath = req.file.path;
  const buffer = fs.readFileSync(filePath);
  const mimeType = req.file.mimetype;
  const base64Data = buffer.toString('base64');
  

  try {
   
    const documentPart = {
      inlineData: { data: base64Data, mimeType }
    };

    const result = await model.generateContent(['Analyze this document:', documentPart]);
    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    fs.unlinkSync(filePath);
  }
});

app.post('/generate-from-audio', upload.single('audio'), async (req, res) => {
  const  audioBuffer = fs.readFileSync(req.file.path);
  const base64Audio = audioBuffer.toString('base64');
  const audioPart = {
    inlineData: {
      data: base64Audio,
      mimeType: req.file.mimetype
    }
  };

  try {
    const result = await model.generateContent([
      'Transcribe or analyze the following audio:', audioPart
    ]);
    const response = await result.response;
    res.json({ output: response.text() });
  } catch (error) {
    res.status(500).json({ error: error.message });
  } finally {
    fs.unlinkSync(req.file.path);
  }
});