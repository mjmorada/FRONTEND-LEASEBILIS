import { store } from '../state/store.js';
import { escapeHTML } from '../utils/formatters.js';
import { mountPage } from './common.js';

const params = new URLSearchParams(window.location.search);
if (params.get('thread')) {
  store.setActiveThread(params.get('thread'));
}

mountPage('messages', (container) => {
  const { currentUser, threads, activeThreadId } = store.getState();

  if (!currentUser?.isAuthenticated) {
    container.innerHTML = `
      <section class="page-section">
        <div class="container" style="max-width: 540px;">
          <div class="card card-body" style="text-align:center; padding:2.25rem;">
            <span class="badge badge-green" style="margin-bottom:0.75rem;">Inbox</span>
            <h1 class="text-xl" style="margin-bottom:0.5rem;">Sign In to View Messages</h1>
            <p class="text-sm text-secondary" style="margin-bottom:1.5rem;">
              Sign in to message landlords, schedule property viewings, or reply to tenant inquiries.
            </p>
            <div style="display:flex; gap:0.75rem; justify-content:center; flex-wrap:wrap;">
              <a href="./login.html" class="btn btn-primary">Sign In</a>
              <a href="./register.html" class="btn btn-secondary">Create Account</a>
            </div>
          </div>
        </div>
      </section>
    `;
    return;
  }

  const userEmail = (currentUser.email || '').trim().toLowerCase();
  const role = currentUser.role || 'tenant';
  const isDemoUser = userEmail === 'demo@leasebilis.ph';

  const visibleThreads = (threads || []).filter((t) => {
    if (role === 'admin') return true;
    if (isDemoUser) return t.tenantEmail === 'demo@leasebilis.ph';
    return (
      (t.tenantEmail && t.tenantEmail.trim().toLowerCase() === userEmail) ||
      (t.landlordEmail && t.landlordEmail.trim().toLowerCase() === userEmail)
    );
  });

  const activeThread =
    visibleThreads.find((t) => t.id === activeThreadId) || visibleThreads[0] || null;

  container.innerHTML = `
    <section class="page-section">
      <div class="container">
        <div class="page-header">
          <div>
            <h1 class="text-2xl">Messages</h1>
            <p class="text-sm text-muted">Direct communication with verified landlords and tenants.</p>
          </div>
        </div>

        ${
          visibleThreads.length === 0
            ? `
          <div class="card card-body" style="text-align:center; padding:3rem 1.5rem;">
            <h3 class="text-lg" style="margin-bottom:0.4rem;">No Conversations Yet</h3>
            <p class="text-sm text-muted" style="margin-bottom:1.25rem;">
              ${
                role === 'landlord'
                  ? 'Tenant inquiries about your listed properties will appear here.'
                  : 'Open any property listing and click Message Landlord to start a conversation.'
              }
            </p>
            <a href="./explore.html" class="btn btn-primary">Browse Properties</a>
          </div>
        `
            : `
          <div class="messages-layout">
            <div class="chat-list">
              ${visibleThreads
                .map(
                  (t) => `
                <button type="button" class="chat-item ${activeThread && t.id === activeThread.id ? 'active' : ''}" data-thread-id="${t.id}">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <strong class="text-sm">${escapeHTML(t.participant)}</strong>
                    ${t.unread > 0 ? `<span class="badge badge-green">${t.unread}</span>` : ''}
                  </div>
                  <span class="text-xs text-green font-medium">${escapeHTML(t.propertyTitle)}</span>
                  <span class="text-xs text-muted" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    ${escapeHTML(t.messages[t.messages.length - 1]?.text || '')}
                  </span>
                </button>
              `
                )
                .join('')}
            </div>

            <div class="chat-pane">
              ${
                activeThread
                  ? `
                <div class="chat-header">
                  <div>
                    <h3 class="text-base">${escapeHTML(activeThread.participant)}</h3>
                    <p class="text-xs text-muted">${escapeHTML(activeThread.roleLabel)} • ${escapeHTML(activeThread.propertyTitle)}</p>
                  </div>
                  <a href="./property.html?id=${encodeURIComponent(activeThread.propertyId)}" class="btn btn-sm btn-outline">View Property</a>
                </div>

                <div class="chat-messages" id="chat-scroll-area">
                  ${activeThread.messages
                    .map(
                      (m) => `
                    <div class="msg-bubble ${m.sender === 'me' ? 'outgoing' : 'incoming'}">
                      <div>${escapeHTML(m.text)}</div>
                      <div class="text-xs" style="opacity:0.7; margin-top:0.25rem; text-align:right;">${escapeHTML(m.time)}</div>
                    </div>
                  `
                    )
                    .join('')}
                </div>

                <form id="chat-send-form" class="chat-input-bar">
                  <input id="chat-message-input" type="text" class="form-control" placeholder="Type a message..." required />
                  <button type="submit" class="btn btn-primary">Send</button>
                </form>
              `
                  : '<div class="card-body text-muted">Select a conversation.</div>'
              }
            </div>
          </div>
        `
        }
      </div>
    </section>
  `;

  const scrollArea = container.querySelector('#chat-scroll-area');
  if (scrollArea) scrollArea.scrollTop = scrollArea.scrollHeight;

  container.querySelectorAll('[data-thread-id]').forEach((btn) => {
    btn.addEventListener('click', () => store.setActiveThread(btn.dataset.threadId));
  });

  const form = container.querySelector('#chat-send-form');
  if (form && activeThread) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = container.querySelector('#chat-message-input');
      store.sendMessage(activeThread.id, input.value);
    });
  }
});
