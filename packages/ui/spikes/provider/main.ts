import { mount } from 'svelte';
import '../../src/styles/tokens.css';
import App from './App.svelte';
import type { SpikeProviderId } from './providers';

declare const __RHONDE_SPIKE_PROVIDER__: SpikeProviderId;

const target = document.getElementById('app');
if (!target) throw new Error('The provider test mount point is missing.');
mount(App, { target, props: { providerId: __RHONDE_SPIKE_PROVIDER__ } });
