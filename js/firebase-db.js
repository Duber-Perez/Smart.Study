(function(){
  const APP_DATA_DOC = 'main';

  let auth = null;
  let db = null;
  let initialized = false;

  function isConfigured(){
    const cfg = window.FIREBASE_CONFIG;
    if(!cfg || !cfg.apiKey) return false;
    return cfg.apiKey !== 'TU_API_KEY' && !String(cfg.projectId).includes('tu-proyecto');
  }

  function init(){
    if(!isConfigured()) return false;
    if(initialized) return true;

    firebase.initializeApp(window.FIREBASE_CONFIG);
    auth = firebase.auth();
    db = firebase.firestore();
    initialized = true;
    return true;
  }

  function emptyAppData(){
    return {
      grades: [],
      tasks: [],
      exams: [],
      pendingTasks: [],
      taskIdCounter: 0,
      gradeIdCounter: 0
    };
  }

  function mapAuthError(error){
    const code = error?.code || '';
    const messages = {
      'auth/invalid-email': 'Correo electrónico inválido.',
      'auth/user-disabled': 'Esta cuenta está deshabilitada.',
      'auth/user-not-found': 'No existe una cuenta con ese correo.',
      'auth/wrong-password': 'Contraseña incorrecta.',
      'auth/invalid-credential': 'Correo o contraseña incorrectos.',
      'auth/email-already-in-use': 'Ese correo ya está registrado.',
      'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
      'auth/too-many-requests': 'Demasiados intentos. Espera un momento.',
      'auth/network-request-failed': 'Sin conexión a internet.'
    };
    return messages[code] || error?.message || 'Error de autenticación.';
  }

  function initAuthListener(callback){
    if(!init()) return false;
    auth.onAuthStateChanged(user => callback(user));
    return true;
  }

  function login(email, password){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return auth.signInWithEmailAndPassword(email, password);
  }

  function register(email, password, profile){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return auth.createUserWithEmailAndPassword(email, password).then(cred => {
      return db.collection('users').doc(cred.user.uid).set({
        email: email,
        career: profile?.career || '',
        semester: profile?.semester || '',
        subjects: profile?.subjects || [],
        academicGoal: profile?.academicGoal || '',
        studyPreference: profile?.studyPreference || '',
        registroCompleto: true,
        lastProfileUpdate: firebase.firestore.FieldValue.serverTimestamp(),
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge: true }).then(() => cred);
    });
  }

  function logout(){
    if(!auth) return Promise.resolve();
    return auth.signOut();
  }

  function sendPasswordReset(email){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return auth.sendPasswordResetEmail(email);
  }

  function loadUserProfile(uid){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return db.collection('users').doc(uid).get().then(snap => {
      if(!snap.exists) return null;
      const data = snap.data() || {};
      return {
        email: data.email || '',
        career: data.career || '',
        semester: data.semester || '',
        subjects: Array.isArray(data.subjects) ? data.subjects : [],
        academicGoal: data.academicGoal || '',
        studyPreference: data.studyPreference || '',
        registroCompleto: !!data.registroCompleto,
        lastProfileUpdate: data.lastProfileUpdate || null
      };
    });
  }

  function saveUserProfile(uid, profile){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return db.collection('users').doc(uid).set({
      career: profile?.career || '',
      semester: profile?.semester || '',
      subjects: profile?.subjects || [],
      academicGoal: profile?.academicGoal || '',
      studyPreference: profile?.studyPreference || '',
      registroCompleto: true,
      lastProfileUpdate: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }

  function getAppDataRef(uid){
    return db.collection('users').doc(uid).collection('appdata').doc(APP_DATA_DOC);
  }

  function loadAppData(uid){
    if(!init()) return Promise.resolve(emptyAppData());
    return getAppDataRef(uid).get().then(snap => {
      if(!snap.exists) return emptyAppData();
      const data = snap.data();
      return {
        grades: data.grades || [],
        tasks: data.tasks || [],
        exams: data.exams || [],
        pendingTasks: data.pendingTasks || [],
        taskIdCounter: data.taskIdCounter || 0,
        gradeIdCounter: data.gradeIdCounter || 0
      };
    });
  }

  function saveAppData(uid, data){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return getAppDataRef(uid).set({
      grades: data.grades || [],
      tasks: data.tasks || [],
      exams: data.exams || [],
      pendingTasks: data.pendingTasks || [],
      taskIdCounter: data.taskIdCounter || 0,
      gradeIdCounter: data.gradeIdCounter || 0,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }

  window.SmartStudyDB = {
    isConfigured,
    init,
    emptyAppData,
    mapAuthError,
    initAuthListener,
    login,
    register,
    logout,
    sendPasswordReset,
    loadUserProfile,
    saveUserProfile,
    loadAppData,
    saveAppData
  };
})();
