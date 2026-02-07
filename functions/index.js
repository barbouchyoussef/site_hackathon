const functions = require('firebase-functions');
const admin = require('firebase-admin');
const express = require('express');
const cors = require('cors');

admin.initializeApp();

const app = express();
app.use(cors({ origin: true }));
app.use(express.json());

// mapping domaine -> catégorie (mettez à jour vos domaines réels)
const DOMAIN_MAP = {
  'admin.it.example.com': 'IT',
  'admin.finance.example.com': 'Finance',
  'admin.ihec.local': 'IT' // exemple local
};

// Middleware App Check verification (recommandé)
async function verifyAppCheck(req, res, next){
  const token = req.header('X-Firebase-AppCheck') || req.header('x-firebase-appcheck');
  if (!token) return res.status(403).send('Missing App Check token');
  try {
    await admin.appCheck().verifyToken(token);
    next();
  } catch (e) {
    console.error('App Check verification failed', e);
    return res.status(403).send('Invalid App Check token');
  }
} 

function getCategoryFromHost(req){
  const host = req.headers.host ? req.headers.host.split(':')[0] : '';
  return DOMAIN_MAP[host] || 'Autre';
}

// Get requests for this domain's category
app.get('/requests', verifyAppCheck, async (req, res) => {
  try{
    const hostCat = getCategoryFromHost(req);
    let requested = req.query.category; // optional override

    // If requested is provided, only allow it when host maps to it OR ALLOW_CATEGORY_QUERY is enabled
    if (requested) {
      if (requested !== hostCat && process.env.ALLOW_CATEGORY_QUERY !== '1') {
        return res.status(403).send('Forbidden: cannot request this category from this host');
      }
    }

    const cat = requested || hostCat;

    const snap = await admin.firestore()
      .collection('help_requests')
      .where('category','==',cat)
      .orderBy('createdAt','desc')
      .get();

    res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  }catch(e){
    console.error(e);
    res.status(500).send('Server error');
  }
});

// Take request (set in_progress & assignedGroup)
app.post('/take', verifyAppCheck, async (req, res) => {
  try{
    const { id, category: requestedCategory } = req.body;
    if (!id) return res.status(400).send('Missing id');

    const hostCat = getCategoryFromHost(req);

    // If requestedCategory provided, only allow if hostCat === requestedCategory or ALLOW_CATEGORY_QUERY===1
    if (requestedCategory && requestedCategory !== hostCat && process.env.ALLOW_CATEGORY_QUERY !== '1') {
      return res.status(403).send('Forbidden: cannot take this category from this host');
    }

    const cat = requestedCategory || hostCat;
    const assignedGroup = cat === 'IT' ? 'Groupe Tech' : cat === 'Finance' ? 'Groupe Finance' : cat === 'Other' ? 'General Support' : 'Support';

    const ref = admin.firestore().doc(`help_requests/${id}`);
    const snap = await ref.get();
    if(!snap.exists) return res.status(404).send('Not found');
    const data = snap.data();
    if ((data.category || 'Autre') !== cat) return res.status(403).send('Forbidden: wrong category');

    await ref.update({ status: 'in_progress', assignedGroup });
    res.sendStatus(200);
  }catch(e){
    console.error(e);
    res.status(500).send('Server error');
  }
});

exports.api = functions.https.onRequest(app);

// HTTPS Callable Function to set custom claims
exports.addRole = functions.https.onCall(async (data, context) => {
  // Check if the user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Only authenticated users can set roles.');
  }

  // Check if the authenticated user is an admin
  const callerUid = context.auth.uid;
  const callerUserRecord = await admin.auth().getUser(callerUid);
  if (!callerUserRecord.customClaims || callerUserRecord.customClaims.role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Only admin users can set roles.');
  }

  const { email, role } = data;

  if (!email || !role) {
    throw new functions.https.HttpsError('invalid-argument', 'The function must be called with an email and a role.');
  }

  try {
    const user = await admin.auth().getUserByEmail(email);
    await admin.auth().setCustomUserClaims(user.uid, { role: role });
    return { message: `Successfully set role '${role}' for user ${email}` };
  } catch (error) {
    console.error('Error setting custom claim:', error);
    throw new functions.https.HttpsError('internal', 'Unable to set custom claim.', error.message);
  }
});
