const express = require('express');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const streamifier = require('streamifier');
const File = require('../models/File');
const authMiddleware = require('../utils/authMiddleware');
const { sendToGemini } = require('../utils/gemini');
const router = express.Router();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

const upload = multer();

router.post('/upload', authMiddleware, upload.single('file'), async (req,res) => {
  try{
    // upload to cloudinary via buffer
    const stream = cloudinary.uploader.upload_stream({resource_type:'auto'}, async (error, result) => {
      if(error) return res.status(500).json({message:'Upload failed', error});
      // call Gemini (placeholder) with result.secure_url
      const aiSummary = await sendToGemini(result.secure_url, {language:'roman-urdu'});
      const saved = await File.create({
        user: req.user.id,
        filename: req.file.originalname,
        url: result.secure_url,
        mimeType: req.file.mimetype,
        aiSummary,
        date: new Date()
      });
      res.json(saved);
    });
    streamifier.createReadStream(req.file.buffer).pipe(stream);
  }catch(e){ console.error(e); res.status(500).json({message:'Server error'}); }
});

router.get('/', authMiddleware, async (req,res) => {
  const files = await File.find({user:req.user.id}).sort({createdAt:-1});
  res.json(files);
});

module.exports = router;
