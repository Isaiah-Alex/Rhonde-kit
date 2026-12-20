import { mount } from 'svelte';
import './styles/tokens.css';
import './styles/theme.css';
import App from './App.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('The Rhonde Kit mount point is missing.');
mount(App, { target });
