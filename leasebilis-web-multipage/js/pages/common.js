import { store } from '../state/store.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { showToast } from '../components/toast.js';
import { initAIChatWidget } from '../components/aiChatWidget.js';

let globalBound = false;

export function mountPage(pageKey, renderFn) {
  const appRoot = document.getElementById('app-root');
  if (!appRoot) return;

  const renderAll = () => {
    renderNavbar(pageKey);
    renderFooter();
    renderFn(appRoot);
  };

  if (!globalBound) {
    globalBound = true;
    document.addEventListener('click', (e) => {
      const favBtn = e.target.closest('[data-action="toggle-favorite"]');
      if (favBtn) {
        e.preventDefault();
        const added = store.toggleFavorite(favBtn.dataset.id);
        showToast(added ? 'Saved to your favorites' : 'Removed from favorites');
      }
    });
  }

  store.subscribe(renderAll);
  renderAll();
  initAIChatWidget();
}