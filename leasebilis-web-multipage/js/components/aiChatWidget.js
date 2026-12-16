const WIDGET_POS_KEY = 'leasebilis_ai_widget_pos_v1';

function loadSavedPosition() {
  try {
    const raw = localStorage.getItem(WIDGET_POS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.left === 'number' && typeof parsed?.top === 'number') {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function savePosition(pos) {
  try {
    localStorage.setItem(WIDGET_POS_KEY, JSON.stringify(pos));
  } catch {
    // Ignore storage errors
  }
}

export function initAIChatWidget() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('lb-ai-chat-widget')) return;

  if (!document.getElementById('lb-ai-chat-styles')) {
    const style = document.createElement('style');
    style.id = 'lb-ai-chat-styles';
    style.textContent = `
      .lb-ai-panel {
        position: fixed;
        z-index: 951;
        width: 340px;
        max-width: calc(100vw - 24px);
        height: 420px;
        max-height: calc(100vh - 96px);
        background: #ffffff;
        border: 1px solid var(--border-subtle, #e2e8f0);
        border-radius: 16px;
        box-shadow: 0 18px 40px rgba(15, 23, 42, 0.16);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        font-family: inherit;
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
        position: fixed;
        z-index: 950;
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.75rem 1.1rem;
        border-radius: 999px;
        border: none;
        background: var(--green-900, #14532d);
        color: #ffffff;
        font-family: inherit;
        font-size: 0.875rem;
        font-weight: 600;
        cursor: grab;
        user-select: none;
        -webkit-user-select: none;
        touch-action: none;
        box-shadow: 0 10px 24px rgba(20, 83, 45, 0.28);
        transition: background 0.15s ease, box-shadow 0.15s ease;
      }

      .lb-ai-trigger:hover {
        background: var(--green-800, #166534);
      }

      .lb-ai-trigger.dragging {
        cursor: grabbing;
        box-shadow: 0 16px 32px rgba(20, 83, 45, 0.38);
        opacity: 0.94;
      }

      .lb-ai-grip {
        opacity: 0.65;
        font-size: 0.85rem;
        letter-spacing: -1px;
        line-height: 1;
      }
    `;
    document.head.appendChild(style);
  }

  const wrapper = document.createElement('div');
  wrapper.id = 'lb-ai-chat-widget';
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
      title="Click to open • Drag to move anywhere"
      aria-expanded="false"
      aria-controls="lb-ai-panel"
    >
      <span class="lb-ai-grip" aria-hidden="true">⋮⋮</span>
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

  const clampButtonPosition = (left, top) => {
    const rect = toggleBtn.getBoundingClientRect();
    const margin = 10;
    const maxLeft = Math.max(margin, window.innerWidth - rect.width - margin);
    const maxTop = Math.max(margin, window.innerHeight - rect.height - margin);
    return {
      left: Math.min(Math.max(margin, left), maxLeft),
      top: Math.min(Math.max(margin, top), maxTop)
    };
  };

  const applyButtonPosition = (left, top) => {
    const pos = clampButtonPosition(left, top);
    toggleBtn.style.left = `${pos.left}px`;
    toggleBtn.style.top = `${pos.top}px`;
    return pos;
  };

  const positionPanel = () => {
    const btnRect = toggleBtn.getBoundingClientRect();
    const margin = 12;
    const gap = 10;
    const panelWidth = Math.min(340, window.innerWidth - margin * 2);
    const desiredHeight = Math.min(420, window.innerHeight - margin * 2);

    let left =
      btnRect.left + btnRect.width / 2 > window.innerWidth / 2
        ? btnRect.right - panelWidth
        : btnRect.left;
    left = Math.min(Math.max(margin, left), window.innerWidth - panelWidth - margin);

    const spaceAbove = btnRect.top - margin - gap;
    const spaceBelow = window.innerHeight - btnRect.bottom - margin - gap;
    let top;
    let height = desiredHeight;

    if (spaceAbove >= desiredHeight || spaceAbove >= spaceBelow) {
      height = Math.min(desiredHeight, Math.max(180, spaceAbove));
      top = Math.max(margin, btnRect.top - gap - height);
    } else {
      height = Math.min(desiredHeight, Math.max(180, spaceBelow));
      top = Math.min(window.innerHeight - margin - height, btnRect.bottom + gap);
    }

    panel.style.width = `${panelWidth}px`;
    panel.style.height = `${height}px`;
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  };

  const setOpen = (isOpen) => {
    panel.classList.toggle('hidden', !isOpen);
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      positionPanel();
    }
  };

  const placeInitialButton = () => {
    const saved = loadSavedPosition();
    const rect = toggleBtn.getBoundingClientRect();
    if (saved) {
      applyButtonPosition(saved.left, saved.top);
    } else {
      applyButtonPosition(
        window.innerWidth - rect.width - 20,
        window.innerHeight - rect.height - 20
      );
    }
  };

  placeInitialButton();
  requestAnimationFrame(placeInitialButton);

  let isPointerDown = false;
  let hasDragged = false;
  let startPointerX = 0;
  let startPointerY = 0;
  let startBtnLeft = 0;
  let startBtnTop = 0;

  toggleBtn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isPointerDown = true;
    hasDragged = false;
    startPointerX = e.clientX;
    startPointerY = e.clientY;
    const rect = toggleBtn.getBoundingClientRect();
    startBtnLeft = rect.left;
    startBtnTop = rect.top;
    toggleBtn.setPointerCapture(e.pointerId);
    toggleBtn.classList.add('dragging');
  });

  toggleBtn.addEventListener('pointermove', (e) => {
    if (!isPointerDown) return;
    const dx = e.clientX - startPointerX;
    const dy = e.clientY - startPointerY;

    if (!hasDragged && Math.hypot(dx, dy) > 5) {
      hasDragged = true;
    }

    if (hasDragged) {
      applyButtonPosition(startBtnLeft + dx, startBtnTop + dy);
      if (!panel.classList.contains('hidden')) {
        positionPanel();
      }
    }
  });

  const endDrag = (e) => {
    if (!isPointerDown) return;
    isPointerDown = false;
    toggleBtn.classList.remove('dragging');
    if (toggleBtn.hasPointerCapture?.(e.pointerId)) {
      toggleBtn.releasePointerCapture(e.pointerId);
    }
    if (hasDragged) {
      const rect = toggleBtn.getBoundingClientRect();
      savePosition({ left: rect.left, top: rect.top });
    }
  };

  toggleBtn.addEventListener('pointerup', endDrag);
  toggleBtn.addEventListener('pointercancel', endDrag);

  toggleBtn.addEventListener('click', (e) => {
    if (hasDragged) {
      e.preventDefault();
      e.stopImmediatePropagation();
      hasDragged = false;
      return;
    }
    const isCurrentlyHidden = panel.classList.contains('hidden');
    setOpen(isCurrentlyHidden);
  });

  closeBtn.addEventListener('click', () => setOpen(false));

  window.addEventListener('resize', () => {
    const rect = toggleBtn.getBoundingClientRect();
    applyButtonPosition(rect.left, rect.top);
    if (!panel.classList.contains('hidden')) {
      positionPanel();
    }
  });
}