export function initAIChatWidget() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('lb-ai-chat-widget')) return;
  
    if (!document.getElementById('lb-ai-chat-styles')) {
      const style = document.createElement('style');
      style.id = 'lb-ai-chat-styles';
      style.textContent = `
        .lb-ai-widget {
          position: fixed;
          right: 1.25rem;
          bottom: 1.25rem;
          z-index: 950;
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 0.75rem;
          font-family: inherit;
        }
  
        .lb-ai-panel {
          width: 340px;
          max-width: calc(100vw - 2.5rem);
          height: 420px;
          max-height: calc(100vh - 6.5rem);
          background: #ffffff;
          border: 1px solid var(--border-subtle, #e2e8f0);
          border-radius: 16px;
          box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
  
        .lb-ai-panel.hidden {
          display: none;
        }
  
        .lb-ai-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.85rem 1rem;
          background: var(--green-900, #14532d);
          color: #ffffff;
        }
  
        .lb-ai-title {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          font-size: 0.9rem;
          font-weight: 600;
          margin: 0;
        }
  
        .lb-ai-dot {
          width: 8px;
          height: 8px;
          border-radius: 999px;
          background: #4ade80;
        }
  
        .lb-ai-close {
          background: transparent;
          border: 1px solid rgba(255, 255, 255, 0.25);
          color: #ffffff;
          width: 28px;
          height: 28px;
          border-radius: 8px;
          cursor: pointer;
          font-size: 0.85rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
  
        .lb-ai-close:hover {
          background: rgba(255, 255, 255, 0.12);
        }
  
        .lb-ai-blank-body {
          flex: 1;
          background: #ffffff;
        }
  
        .lb-ai-trigger {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1.1rem;
          border-radius: 999px;
          border: none;
          background: var(--green-900, #14532d);
          color: #ffffff;
          font-size: 0.875rem;
          font-weight: 600;
          cursor: pointer;
          box-shadow: 0 10px 24px rgba(20, 83, 45, 0.28);
          transition: transform 0.15s ease, background 0.15s ease;
        }
  
        .lb-ai-trigger:hover {
          background: var(--green-800, #166534);
          transform: translateY(-1px);
        }
      `;
      document.head.appendChild(style);
    }
  
    const wrapper = document.createElement('div');
    wrapper.id = 'lb-ai-chat-widget';
    wrapper.className = 'lb-ai-widget';
    wrapper.innerHTML = `
      <div id="lb-ai-panel" class="lb-ai-panel hidden" role="dialog" aria-label="AI Assistant">
        <div class="lb-ai-header">
          <h3 class="lb-ai-title">
            <span class="lb-ai-dot"></span>
            <span>AI Assistant</span>
          </h3>
          <button type="button" id="lb-ai-close-btn" class="lb-ai-close" aria-label="Close AI Assistant">✕</button>
        </div>
  
        <!-- Blank workspace for future AI chatbot UI -->
        <div id="lb-ai-body" class="lb-ai-blank-body"></div>
      </div>
  
      <button
        type="button"
        id="lb-ai-toggle-btn"
        class="lb-ai-trigger"
        aria-expanded="false"
        aria-controls="lb-ai-panel"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        <span>AI Assistant</span>
      </button>
    `;
  
    document.body.appendChild(wrapper);
  
    const panel = wrapper.querySelector('#lb-ai-panel');
    const toggleBtn = wrapper.querySelector('#lb-ai-toggle-btn');
    const closeBtn = wrapper.querySelector('#lb-ai-close-btn');
  
    const setOpen = (isOpen) => {
      panel.classList.toggle('hidden', !isOpen);
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    };
  
    toggleBtn.addEventListener('click', () => {
      const isCurrentlyHidden = panel.classList.contains('hidden');
      setOpen(isCurrentlyHidden);
    });
  
    closeBtn.addEventListener('click', () => setOpen(false));
  }