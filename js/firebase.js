/* ==========================================================================
   js/firebase.js — Login com Google + Sincronização em tempo real (Firestore)
   ========================================================================== */

// =========================================================================
// PASSO OBRIGATÓRIO:
// Substitua os valores abaixo pelo SEU firebaseConfig (copiado do passo 5
// nas Configurações do Projeto no Console do Firebase).
// =========================================================================
const firebaseConfig = {
  apiKey: "AIzaSyDWl4Vz1Bt0MBgdcv4d8wchpVp0GX4PIXA",
  authDomain: "casal-financas-fcdde.firebaseapp.com",
  projectId: "casal-financas-fcdde",
  storageBucket: "casal-financas-fcdde.firebasestorage.app",
  messagingSenderId: "967553448899",
  appId: "1:967553448899:web:01f39d53096b7d8dcd1b76"
};

const CLOUD_COLLECTION = 'casal_financas';
const CLOUD_DOC_ID = 'dados_principais';
const CLOUD_CLIENT_ID = 'cli_' + Math.random().toString(36).slice(2, 10);

let fbAuth = null;
let fbDb = null;
let fbUser = null;
let fbUnsubscribe = null;
let fbPushTimer = null;
let fbReady = false;
let fbInitialized = false;
let fbLastAppliedUpdatedAt = 0;

function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig &&
    firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !String(firebaseConfig.apiKey).includes('COLE_SUA')
  );
}

function updateCloudButtonUI(status, detailText) {
  const btn = document.getElementById('btnCloudAuth');
  const label = document.getElementById('cloudAuthLabel');
  if (!btn || !label) return;

  let iconName = 'cloud-off';
  if (status === 'connected') {
    btn.className = 'inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 border border-emerald-200 dark:border-emerald-500/35 transition cursor-pointer';
    label.textContent = 'Nuvem ✓';
    btn.title = detailText || 'Conectado ao Firebase — clique para gerenciar ou sair';
    iconName = 'cloud';
  } else if (status === 'syncing') {
    btn.className = 'inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/35 transition cursor-pointer';
    label.textContent = 'Sincronizando...';
    btn.title = 'Sincronizando com a nuvem...';
    iconName = 'refresh-cw';
  } else {
    btn.className = 'inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 border border-indigo-200 dark:border-indigo-500/35 transition cursor-pointer';
    label.textContent = 'Entrar Google';
    btn.title = detailText || 'Entrar com Google para sincronizar PC e celular';
    iconName = 'cloud-off';
  }

  if (typeof setWrappedIcon === 'function') {
    setWrappedIcon('cloudAuthIconWrap', iconName, 'w-3.5 h-3.5' + (status === 'syncing' ? ' animate-spin' : ''));
  } else {
    const wrap = document.getElementById('cloudAuthIconWrap');
    if (wrap) {
      wrap.innerHTML = `<i data-lucide="${iconName}" class="w-3.5 h-3.5"></i>`;
      if (window.lucide) lucide.createIcons({ nodes: [wrap] });
    }
  }
}

function getCloudDocRef() {
  if (!fbDb) return null;
  return fbDb.collection(CLOUD_COLLECTION).doc(CLOUD_DOC_ID);
}

function writeStateNowToCloud(appState, showFeedback = false) {
  if (!fbDb || !fbUser || !fbReady) return Promise.resolve(false);
  const docRef = getCloudDocRef();
  if (!docRef) return Promise.resolve(false);

  const nowTs = Date.now();
  fbLastAppliedUpdatedAt = nowTs;

  return docRef.set({
    payload: JSON.stringify(appState),
    _clientId: CLOUD_CLIENT_ID,
    _updatedAt: nowTs,
    _updatedBy: fbUser.email || ''
  }).then(() => {
    updateCloudButtonUI('connected', `Conectado: ${fbUser.email}`);
    if (showFeedback && typeof showToast === 'function') {
      showToast('Dados enviados para a nuvem com sucesso!');
    }
    return true;
  }).catch(err => {
    if (err && err.code === 'permission-denied') {
      if (typeof showToast === 'function') {
        showToast('Sem permissão no Firebase. Verifique os e-mails nas Regras.');
      }
    }
    return false;
  });
}

window.pushStateToCloud = function pushStateToCloud(appState) {
  if (!fbDb || !fbUser || !fbReady) return;
  clearTimeout(fbPushTimer);
  fbPushTimer = setTimeout(() => {
    writeStateNowToCloud(appState, false);
  }, 450);
};

function startCloudSync(user) {
  fbUser = user;
  fbReady = false;
  fbLastAppliedUpdatedAt = 0;
  updateCloudButtonUI('syncing');

  const docRef = getCloudDocRef();
  if (!docRef) return;

  // 1. Primeira leitura: baixa da nuvem se já existir; senão sobe os dados locais do PC
  docRef.get().then(snap => {
    fbReady = true;
    if (snap.exists && snap.data() && snap.data().payload) {
      try {
        const snapData = snap.data();
        fbLastAppliedUpdatedAt = Number(snapData._updatedAt) || 0;
        const remote = JSON.parse(snapData.payload);
        if (typeof window.applyRemoteState === 'function') {
          window.applyRemoteState(remote);
        }
        updateCloudButtonUI('connected', `Conectado: ${user.email}`);
        if (typeof showToast === 'function') {
          showToast('Conectado! Dados sincronizados da nuvem.');
        }
      } catch (e) {
        updateCloudButtonUI('connected', `Conectado: ${user.email}`);
      }
    } else {
      const localState = typeof window.getAppState === 'function' ? window.getAppState() : null;
      if (localState) {
        writeStateNowToCloud(localState, false).then(ok => {
          if (ok && typeof showToast === 'function') {
            showToast('Conectado! Seus dados atuais foram enviados para a nuvem.');
          }
        });
      } else {
        updateCloudButtonUI('connected', `Conectado: ${user.email}`);
      }
    }

    // 2. Escuta atualizações em tempo real de outros aparelhos (PC / celular)
    if (fbUnsubscribe) fbUnsubscribe();
    fbUnsubscribe = docRef.onSnapshot(liveSnap => {
      if (!liveSnap.exists) return;
      if (liveSnap.metadata && liveSnap.metadata.hasPendingWrites) return;
      const data = liveSnap.data();
      if (!data || !data.payload) return;
      if (data._clientId === CLOUD_CLIENT_ID) return;

      const remoteTs = Number(data._updatedAt) || 0;
      if (remoteTs > 0 && remoteTs === fbLastAppliedUpdatedAt) return;
      fbLastAppliedUpdatedAt = remoteTs;

      try {
        const remote = JSON.parse(data.payload);
        if (typeof window.applyRemoteState === 'function') {
          window.applyRemoteState(remote);
        }
        if (typeof showToast === 'function') {
          showToast('Atualizado em tempo real pela nuvem!');
        }
      } catch (e) {
        // Ignora payload malformado
      }
    }, err => {
      if (err && err.code === 'permission-denied') {
        if (typeof showToast === 'function') {
          showToast('Esta conta Google não está liberada nas Regras do Firebase.');
        }
        fbAuth.signOut();
      }
    });
  }).catch(err => {
    fbReady = false;
    if (err && err.code === 'permission-denied') {
      if (typeof showToast === 'function') {
        showToast('Esta conta Google não está liberada nas Regras do Firebase.');
      }
      fbAuth.signOut();
    } else {
      updateCloudButtonUI('disconnected');
      if (typeof showToast === 'function') {
        showToast('Não foi possível conectar ao Firebase agora.');
      }
    }
  });
}

function handleGoogleSignIn() {
  if (!isFirebaseConfigured()) {
    if (typeof showToast === 'function') {
      showToast('Cole o seu firebaseConfig no topo do arquivo js/firebase.js primeiro!');
    }
    return;
  }
  if (!fbAuth) {
    if (typeof showToast === 'function') {
      showToast('Firebase ainda não carregou. Recarregue a página.');
    }
    return;
  }

  const provider = new firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  fbAuth.signInWithPopup(provider).catch(err => {
    if (err && (
      err.code === 'auth/popup-blocked' ||
      err.code === 'auth/cancelled-popup-request' ||
      err.code === 'auth/operation-not-supported-in-this-environment'
    )) {
      fbAuth.signInWithRedirect(provider);
    } else if (err && err.code === 'auth/unauthorized-domain') {
      if (typeof showToast === 'function') {
        showToast('Adicione micael97.github.io nos Domínios Autorizados do Firebase.');
      }
    } else if (err && err.code !== 'auth/popup-closed-by-user') {
      if (typeof showToast === 'function') {
        showToast('Erro ao entrar com Google. Tente novamente.');
      }
    }
  });
}

function openCloudStatusModal() {
  if (!fbUser || typeof openModal !== 'function') return;
  openModal(
    'Sincronização na Nuvem (Firebase)',
    `
      <div class="space-y-3 text-sm text-slate-700 dark:text-slate-300">
        <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-500/30">
          <p class="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Conectado com Google:</p>
          <p class="font-bold text-slate-900 dark:text-slate-100 mt-0.5">${escapeHtml(fbUser.email || '')}</p>
          <p class="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">
            Tudo o que você salvar aqui sincroniza automaticamente no PC, no seu celular e no da Adria.
          </p>
        </div>
        <div class="flex flex-col gap-2">
          <button type="button" id="btnForceUploadCloud" class="w-full px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition">
            Enviar dados deste aparelho para a nuvem agora
          </button>
          <button type="button" id="btnSignOutCloud" class="w-full px-3.5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition">
            Sair da Conta Google
          </button>
        </div>
      </div>
    `,
    () => {}
  );

  // Esconde o botão padrão "Salvar" do modal, pois as ações são os botões acima
  const submitBtn = document.querySelector('#modalForm button[type="submit"]');
  if (submitBtn) submitBtn.classList.add('hidden');

  document.getElementById('btnForceUploadCloud')?.addEventListener('click', () => {
    const localState = typeof window.getAppState === 'function' ? window.getAppState() : null;
    if (localState) {
      writeStateNowToCloud(localState, true);
    }
    if (typeof closeModal === 'function') closeModal();
  });

  document.getElementById('btnSignOutCloud')?.addEventListener('click', () => {
    if (fbUnsubscribe) {
      fbUnsubscribe();
      fbUnsubscribe = null;
    }
    fbReady = false;
    fbUser = null;
    if (fbAuth) fbAuth.signOut();
    if (typeof closeModal === 'function') closeModal();
    if (typeof showToast === 'function') showToast('Desconectado da nuvem.');
  });
}

function initFirebaseSync() {
  if (fbInitialized) return;
  fbInitialized = true;

  document.getElementById('btnCloudAuth')?.addEventListener('click', () => {
    if (fbUser) {
      openCloudStatusModal();
    } else {
      handleGoogleSignIn();
    }
  });

  if (typeof firebase === 'undefined' || !isFirebaseConfigured()) {
    updateCloudButtonUI('disconnected', 'Configure o firebaseConfig em js/firebase.js');
    return;
  }

  try {
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
    }
    fbAuth = firebase.auth();
    fbDb = firebase.firestore();

    fbAuth.getRedirectResult().catch(() => {});

    fbAuth.onAuthStateChanged(user => {
      if (user) {
        startCloudSync(user);
      } else {
        if (fbUnsubscribe) {
          fbUnsubscribe();
          fbUnsubscribe = null;
        }
        fbUser = null;
        fbReady = false;
        updateCloudButtonUI('disconnected');
      }
    });
  } catch (e) {
    updateCloudButtonUI('disconnected');
  }
}

document.addEventListener('DOMContentLoaded', initFirebaseSync);
