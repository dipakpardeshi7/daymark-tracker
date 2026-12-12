if (window.parent !== window) {
  document.documentElement.classList.add('in-daymark');
  const page = location.pathname.includes('/challenges/') ? 'challenges' : 'learn';
  window.parent.postMessage({ type: 'daymark-learn-page', page }, location.origin);
}
