<script lang="ts">
	import '../app.css';
	import { page } from '$app/stores';
	import Icon from '$lib/components/Icon.svelte';
	import { onMount } from 'svelte';

	let { children } = $props();

	let theme = $state('light');

	onMount(() => {
		theme = localStorage.getItem('pmp_theme') ?? 'light';
		document.documentElement.setAttribute('data-theme', theme);
	});

	function toggleTheme() {
		theme = theme === 'dark' ? 'light' : 'dark';
		document.documentElement.setAttribute('data-theme', theme);
		localStorage.setItem('pmp_theme', theme);
	}

	const tabs = [
		{ href: '/', label: 'Deudas', icon: 'list' },
		{ href: '/payments', label: 'Historial', icon: 'wallet' }
	];
</script>

<div class="app">
	<header class="header">
		<h1>
			<span class="logo-dot"></span>
			PaymeToPayou
		</h1>
		<div class="header-actions">
			<button class="icon-btn" onclick={toggleTheme} aria-label="Cambiar tema">
				<Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
			</button>
		</div>
	</header>

	{@render children()}

	<nav class="tabbar">
		<div class="tabbar-inner">
			{#each tabs as tab}
				<a href={tab.href} class="tab-btn {$page.url.pathname === tab.href ? 'active' : ''}">
					<Icon name={tab.icon} size={20} />
					{tab.label}
				</a>
			{/each}
		</div>
	</nav>
</div>
