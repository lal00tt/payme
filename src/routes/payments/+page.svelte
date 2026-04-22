<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import Icon from '$lib/components/Icon.svelte';
	import { getDebtsWithPayments, totalPaid, formatCurrency, formatDate } from '$lib/services/debts';
	import type { DebtWithPayments, Payment } from '$lib/db';

	type PaymentRow = Payment & { debtName: string; debtId: number };

	let rows = $state<PaymentRow[]>([]);
	let loaded = $state(false);
	let total = $state(0);

	onMount(async () => {
		const debts: DebtWithPayments[] = await getDebtsWithPayments();
		const all: PaymentRow[] = [];
		for (const d of debts) {
			for (const p of d.payments) {
				all.push({ ...p, debtName: d.name, debtId: d.id! });
			}
		}
		all.sort((a, b) => b.date.localeCompare(a.date));
		rows = all;
		total = all.reduce((s, p) => s + p.amount, 0);
		loaded = true;
	});
</script>

<svelte:head><title>Historial — PaymeToPayou</title></svelte:head>

<div class="screen">
	<div class="screen-header">
		<h2>Historial</h2>
		<p>Todos los pagos registrados</p>
	</div>

	{#if !loaded}
		<div style="height:80px;border-radius:var(--radius-lg);background:var(--bg-elev);border:1px solid var(--border)"></div>
	{:else if rows.length === 0}
		<div class="empty">
			<div class="empty-icon"><Icon name="wallet" size={26} stroke={1.6} /></div>
			<h3>Sin pagos</h3>
			<p>Aún no hay pagos registrados. Crea una deuda y agrega pagos.</p>
		</div>
	{:else}
		<div class="kpi-row" style="margin-bottom:20px">
			<div class="kpi">
				<div class="kpi-label">Total cobrado</div>
				<div class="kpi-value" style="color:var(--accent-text)">{formatCurrency(total)}</div>
				<div class="kpi-sub">en {rows.length} pagos</div>
			</div>
		</div>

		<div class="payment-list">
			{#each rows as p (p.id)}
				<div
					class="payment-item"
					style="cursor:pointer"
					onclick={() => goto(`/debts/${p.debtId}`)}
					role="link"
					tabindex="0"
					onkeydown={(e) => e.key === 'Enter' && goto(`/debts/${p.debtId}`)}
				>
					<div class="payment-thumb">
						{#if p.imageData}
							<img src={p.imageData} alt="Comprobante" />
						{:else}
							<Icon name="image" size={18} stroke={1.5} />
						{/if}
					</div>
					<div class="payment-info">
						<div class="payment-info-top">
							<span class="payment-amount">{formatCurrency(p.amount)}</span>
							<span class="payment-date">{formatDate(p.date)}</span>
						</div>
						<div class="payment-note" style="color:var(--text-muted);font-size:12px">
							{p.debtName}{p.note ? ` · ${p.note}` : ''}
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
