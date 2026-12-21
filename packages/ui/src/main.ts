import { unexpected } from '@rhonde-kit/core';
import { copyText } from './services/clipboard';
import { mount } from 'svelte';
import './styles/tokens.css';
import './styles/theme.css';
import App from './App.svelte';

const target = document.getElementById('app') ?? document.body;
try {
  mount(App, { target });
} catch (error) {
  // Mount failures happen before the normal error banner can render.
  const banner = document.createElement('section');
  banner.setAttribute('role', 'alert');
  banner.textContent = 'Rhonde Kit could not start. Reopen the plugin and try again.';
  const details = document.createElement('textarea');
  details.readOnly = true;
  details.setAttribute('aria-label', 'Debug info');
  details.value = JSON.stringify([unexpected('ui', error)]);
  const button = document.createElement('button');
  button.textContent = 'Copy debug info';
  button.onclick = () => {
    void copyText(details.value)
      .then((copied) => {
        if (copied) button.textContent = 'Debug info copied';
        else details.select();
      })
      .catch(() => details.select());
  };
  banner.append(button, details);
  target.replaceChildren(banner);
}
