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
      gradeIdCounter: 0,
      subjects: [],
      subjectIdCounter: 0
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
        name: data.name || '',
        career: data.career || '',
        semester: data.semester || '',
        subjects: Array.isArray(data.subjects) ? data.subjects : [],
        academicGoal: data.academicGoal || '',
        studyPreference: data.studyPreference || '',
        targetGrade: data.targetGrade || 4.0,
        profilePhoto: data.profilePhoto || null,
        registroCompleto: !!data.registroCompleto,
        lastProfileUpdate: data.lastProfileUpdate || null
      };
    });
  }

  function saveUserProfile(uid, profile){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return db.collection('users').doc(uid).set({
      name: profile?.name || '',
      career: profile?.career || '',
      semester: profile?.semester || '',
      subjects: profile?.subjects || [],
      academicGoal: profile?.academicGoal || '',
      studyPreference: profile?.studyPreference || '',
      targetGrade: profile?.targetGrade || 4.0,
      profilePhoto: profile?.profilePhoto || null,
      registroCompleto: true,
      lastProfileUpdate: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }

  function getAppDataRef(uid){
    return db.collection('users').doc(uid).collection('appdata').doc(APP_DATA_DOC);
  }

  function getTasksRef(uid){
    return db.collection('users').doc(uid).collection('tasks');
  }

  function taskDocPayload(task){
    return {
      name: task.name || '',
      subject: task.subject || '',
      deadline: task.deadline || '',
      type: task.type || 'tarea',
      priority: task.priority || 'media',
      status: task.status || 'pending',
      createdAt: task.createdAt || new Date().toISOString(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
  }

  function parseTaskIdCounter(tasks){
    let counter = 0;
    (tasks || []).forEach(task => {
      const n = parseInt(String(task.id).replace('task-', ''), 10);
      if(!isNaN(n) && n >= counter) counter = n + 1;
    });
    return counter;
  }

  function loadAppData(uid){
    if(!init()) return Promise.resolve(emptyAppData());
    return getAppDataRef(uid).get().then(snap => {
      if(!snap.exists) return emptyAppData();
      const data = snap.data();
      return {
        grades: data.grades || [],
        tasks: [],
        exams: data.exams || [],
        pendingTasks: data.pendingTasks || [],
        taskIdCounter: 0,
        gradeIdCounter: data.gradeIdCounter || 0,
        legacyTasks: data.tasks || []
      };
    });
  }

  function saveAppData(uid, data){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return getAppDataRef(uid).set({
      grades: data.grades || [],
      exams: data.exams || [],
      pendingTasks: data.pendingTasks || [],
      gradeIdCounter: data.gradeIdCounter || 0,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  }

  function loadTasks(uid){
    if(!init()) return Promise.resolve({ tasks: [], taskIdCounter: 0 });
    return getTasksRef(uid).get().then(snap => {
      const tasks = [];
      snap.forEach(doc => {
        const data = doc.data() || {};
        tasks.push({
          id: doc.id,
          name: data.name || '',
          subject: data.subject || '',
          deadline: data.deadline || '',
          type: data.type || 'tarea',
          priority: data.priority || 'media',
          status: data.status || 'pending',
          createdAt: data.createdAt || ''
        });
      });
      return { tasks, taskIdCounter: parseTaskIdCounter(tasks) };
    });
  }

  function saveTask(uid, task){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return getTasksRef(uid).doc(task.id).set(taskDocPayload(task), { merge: true });
  }

  function deleteTask(uid, taskId){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return getTasksRef(uid).doc(taskId).delete();
  }

  function deleteAllTasks(uid){
    if(!init()) return Promise.reject(new Error('Firebase no está configurado.'));
    return getTasksRef(uid).get().then(snap => {
      if(snap.empty) return;
      const batch = db.batch();
      snap.forEach(doc => batch.delete(doc.ref));
      return batch.commit();
    });
  }

  function migrateTasks(uid, tasks){
    if(!init() || !tasks?.length) return Promise.resolve();
    const batch = db.batch();
    tasks.forEach(task => {
      if(!task?.id) return;
      batch.set(getTasksRef(uid).doc(task.id), taskDocPayload(task), { merge: true });
    });
    return batch.commit().then(() => cleanLegacyTasksFromAppData(uid));
  }

  function cleanLegacyTasksFromAppData(uid){
    if(!init()) return Promise.resolve();
    return getAppDataRef(uid).update({
      tasks: firebase.firestore.FieldValue.delete(),
      taskIdCounter: firebase.firestore.FieldValue.delete()
    }).catch(() => Promise.resolve());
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
    saveAppData,
    loadTasks,
    saveTask,
    deleteTask,
    deleteAllTasks,
    migrateTasks
  };
})();
