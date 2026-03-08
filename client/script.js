const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const sessionList = document.getElementById('session-list');
const newChatBtn = document.getElementById('new-chat-btn');
const clearAllBtn =
  document.getElementById('clear-all-btn');

let sessions =
  JSON.parse(localStorage.getItem('chat_sessions')) || [];
let activeSessionId =
  localStorage.getItem('active_session_id') || null;
let conversation = [];

function saveSessions() {
  localStorage.setItem(
    'chat_sessions',
    JSON.stringify(sessions),
  );
  localStorage.setItem(
    'active_session_id',
    activeSessionId,
  );
}

function init() {
  if (sessions.length === 0) {
    createNewSession();
  } else {
    if (
      !activeSessionId ||
      !sessions.find(s => s.id === activeSessionId)
    ) {
      activeSessionId = sessions[0].id;
    }
    loadSession(activeSessionId);
  }
  renderSessionList();
}

function createNewSession() {
  const newSession = {
    id: Date.now().toString(),
    title: 'New Chat',
    messages: [],
  };
  sessions.unshift(newSession);
  activeSessionId = newSession.id;
  saveSessions();
  loadSession(activeSessionId);
  renderSessionList();
}

function loadSession(id) {
  activeSessionId = id;
  const session = sessions.find(s => s.id === id);
  conversation = session ? [...session.messages] : [];

  chatBox.innerHTML = '';
  conversation.forEach(msg => {
    appendMessage(
      msg.role === 'user' ? 'user' : 'bot',
      msg.text,
      false,
    );
  });
  saveSessions();
}

function deleteSession(id) {
  sessions = sessions.filter(s => s.id !== id);
  if (sessions.length === 0) {
    createNewSession();
  } else if (activeSessionId === id) {
    loadSession(sessions[0].id);
  } else {
    saveSessions();
  }
  renderSessionList();
}

function renderSessionList() {
  sessionList.innerHTML = '';
  sessions.forEach(session => {
    const item = document.createElement('div');
    item.classList.add('session-item');
    if (session.id === activeSessionId)
      item.classList.add('active');

    const titleSpan = document.createElement('span');
    titleSpan.classList.add('session-name');
    titleSpan.textContent = session.title;
    titleSpan.onclick = () => {
      loadSession(session.id);
      renderSessionList();
    };

    const delBtn = document.createElement('button');
    delBtn.classList.add('delete-btn');
    delBtn.innerHTML = '✖';
    delBtn.onclick = e => {
      e.stopPropagation();
      deleteSession(session.id);
    };

    item.appendChild(titleSpan);
    item.appendChild(delBtn);
    sessionList.appendChild(item);
  });
}

newChatBtn.addEventListener('click', createNewSession);

clearAllBtn.addEventListener('click', () => {
  if (
    confirm('Are you sure you want to clear all sessions?')
  ) {
    sessions = [];
    localStorage.removeItem('chat_sessions');
    createNewSession();
  }
});

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  const activeSession = sessions.find(
    s => s.id === activeSessionId,
  );
  if (
    activeSession &&
    activeSession.messages.length === 0
  ) {
    activeSession.title =
      userMessage.slice(0, 20) +
      (userMessage.length > 20 ? '...' : '');
    renderSessionList();
  }

  appendMessage('user', userMessage);
  input.value = '';

  conversation.push({role: 'user', text: userMessage});
  if (activeSession)
    activeSession.messages = [...conversation];
  saveSessions();

  try {
    const res = await fetch(
      'http://localhost:3001/api/chat',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({conversation}),
      },
    );
    const data = await res.json();

    if (res.ok && data.response) {
      appendMessage('bot', data.response);
      conversation.push({
        role: 'model',
        text: data.response,
      });
      if (activeSession)
        activeSession.messages = [...conversation];
      saveSessions();
    } else {
      appendMessage(
        'bot',
        'Error: ' + (data.error || 'Server error...'),
      );
    }
  } catch (error) {
    appendMessage(
      'bot',
      'Error connecting to the server...',
    );
  }
});

function appendMessage(sender, text, animateScroll = true) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);

  if (sender === 'bot') {
    msg.innerHTML = marked.parse(text);
  } else {
    msg.textContent = text;
  }

  chatBox.appendChild(msg);
  if (animateScroll) {
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}

// Initialize
init();
