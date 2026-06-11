require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.warn('⚠️ MONGODB_URI missing. Add it in Render Environment Variables.');
}

mongoose.connect(MONGODB_URI || 'mongodb://127.0.0.1:27017/peth_village_portal')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB connection error:', err.message));

const userSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['admin', 'gp', 'villager'], required: true },
  name: { type: String, required: true }
}, { timestamps: true });

const complaintSchema = new mongoose.Schema({
  name: String,
  mobile: String,
  type: String,
  desc: String,
  status: { type: String, default: 'New' }
}, { timestamps: true });

const stateSchema = new mongoose.Schema({
  key: { type: String, default: 'main', unique: true },
  edits: { type: Object, default: {} },
  socialHTML: { type: String, default: '' },
  noticeHTML: { type: String, default: '' },
  settings: { type: Object, default: {} }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Complaint = mongoose.model('Complaint', complaintSchema);
const SiteState = mongoose.model('SiteState', stateSchema);

async function seedDefaults() {
  const count = await User.countDocuments();
  if (count === 0) {
    await User.insertMany([
      { userId: 'admin', password: 'peth@admin2024', role: 'admin', name: 'Samarth Shinde' },
      { userId: 'gp01', password: 'gp@peth01', role: 'gp', name: 'GP Member 1' },
      { userId: 'gp02', password: 'gp@peth02', role: 'gp', name: 'GP Member 2' },
      { userId: 'village01', password: 'peth2024', role: 'villager', name: 'Villager 1' }
    ]);
    console.log('✅ Default users created');
  }
  await SiteState.findOneAndUpdate({ key: 'main' }, { $setOnInsert: { key: 'main' } }, { upsert: true });
}
mongoose.connection.once('open', seedDefaults);

async function statePayload() {
  const usersArray = await User.find().sort({ role: 1, userId: 1 }).lean();
  const users = {};
  usersArray.forEach(u => users[u.userId] = { pass: u.password, role: u.role, name: u.name });
  const complaints = await Complaint.find().sort({ createdAt: -1 }).lean();
  const state = await SiteState.findOne({ key: 'main' }).lean() || {};
  return { users, complaints, edits: state.edits || {}, socialHTML: state.socialHTML || '', noticeHTML: state.noticeHTML || '', settings: state.settings || {} };
}

app.get('/api/health', (req, res) => res.json({ ok: true, app: 'Peth Village Portal API' }));

app.post('/api/login', async (req, res) => {
  const { userId, password } = req.body;
  const user = await User.findOne({ userId, password }).lean();
  if (!user) return res.status(401).json({ message: 'Invalid User ID or Password' });
  res.json({ user: { userId: user.userId, name: user.name, role: user.role } });
});

app.get('/api/state', async (req, res) => res.json(await statePayload()));

app.put('/api/state', async (req, res) => {
  const { edits = {}, socialHTML = '', noticeHTML = '', settings = {} } = req.body;
  await SiteState.findOneAndUpdate({ key: 'main' }, { edits, socialHTML, noticeHTML, settings }, { upsert: true, new: true });
  res.json(await statePayload());
});

app.post('/api/users', async (req, res) => {
  const { userId, name, password, role } = req.body;
  if (!userId || !name || !password || !role) return res.status(400).json({ message: 'All fields are required' });
  const exists = await User.findOne({ userId });
  if (exists) return res.status(409).json({ message: 'User ID already exists' });
  await User.create({ userId, name, password, role });
  res.status(201).json(await statePayload());
});

app.delete('/api/users/:userId', async (req, res) => {
  if (req.params.userId === 'admin') return res.status(400).json({ message: 'Main admin cannot be deleted' });
  await User.deleteOne({ userId: req.params.userId });
  res.json(await statePayload());
});

app.post('/api/complaints', async (req, res) => {
  const { name, mobile, type, desc } = req.body;
  await Complaint.create({ name, mobile, type, desc, status: 'New' });
  res.status(201).json(await statePayload());
});

app.patch('/api/complaints/:id', async (req, res) => {
  await Complaint.findByIdAndUpdate(req.params.id, { status: req.body.status || 'In Review' });
  res.json(await statePayload());
});

app.delete('/api/complaints/:id', async (req, res) => {
  await Complaint.findByIdAndDelete(req.params.id);
  res.json(await statePayload());
});

app.delete('/api/complaints', async (req, res) => {
  await Complaint.deleteMany({});
  res.json(await statePayload());
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
