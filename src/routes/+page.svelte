<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import Icon from '$lib/components/Icon.svelte';
	import DebtModal from '$lib/components/DebtModal.svelte';
	import ConfirmDialog from '$lib/components/ConfirmDialog.svelte';
	import PaymentModal from '$lib/components/PaymentModal.svelte';
	import {
		getDebtsWithPayments,
		addDebt,
		updateDebt,
		deleteDebt as svcDeleteDebt,
		totalPaid,
		debtStatus,
		daysRemaining,
		progressPct,
		formatCurrency,
		STATUS_LABELS
	} from '$lib/services/debts';
	import { addPayment } from '$lib/services/payments';
	import type { Debt, DebtWithPayments } from '$lib/db';

	let debts = $state<DebtWithPayments[]>([]);
	let loaded = $state(false);
	let query = $state('');
	let statusFilter = $state('all');
	let modal = $state<null | 'new' | 'edit' | 'payment' | 'confirm'>(null);
	let activeDebt = $state<DebtWithPayments | null>(null);
	let openMenuId = $state<number | null>(null);

	const STATUSES = [
		{ key: 'all', label: 'Todas' },
		{ key: 'abierto', label: 'Abierto' },
		{ key: 'enproceso', label: 'En proceso' },
		{ key: 'pendiente', label: 'Pendiente' },
		{ key: 'cancelado', label: 'Cancelado' }
	];

	const filtered = $derived.by(() => {
		let list = debts;
		if (query.trim()) {
			const q = query.toLowerCase();
			list = list.filter(
				(d) => d.name.toLowerCase().includes(q) || d.debtor.toLowerCase().includes(q)
			);
		}
		if (statusFilter !== 'all') {
			list = list.filter((d) => debtStatus(d, totalPaid(d.payments)) === statusFilter);
		}
		return list;
	});

	const kpiActive = $derived(
		debts
			.filter((d) => debtStatus(d, totalPaid(d.payments)) !== 'cancelado')
			.reduce((s, d) => s + Math.max(0, d.amount - totalPaid(d.payments)), 0)
	);
	const kpiCollected = $derived(debts.reduce((s, d) => s + totalPaid(d.payments), 0));

	function countByStatus(key: string) {
		return key === 'all'
			? debts.length
			: debts.filter((d) => debtStatus(d, totalPaid(d.payments)) === key).length;
	}

	function progressClass(debt: DebtWithPayments): string {
		const status = debtStatus(debt, totalPaid(debt.payments));
		if (status === 'cancelado') return '';
		const days = daysRemaining(debt.endDate);
		if (days !== null && days < 0) return 'danger';
		if (days !== null && days < 7) return 'warning';
		return '';
	}

	function daysLabel(debt: DebtWithPayments): string {
		const days = daysRemaining(debt.endDate);
		if (days === null) return '';
		if (days < 0) return `Vencido hace ${Math.abs(days)}d`;
		if (days === 0) return 'Vence hoy';
		return `${days}d restantes`;
	}

	onMount(async () => {
		debts = await getDebtsWithPayments();
		loaded = true;
	});

	async function reload() {
		debts = await getDebtsWithPayments();
	}

	async function handleSaveDebt(data: Omit<Debt, 'id'> & { id?: number }) {
		if (data.id) {
			await updateDebt(data.id, data);
		} else {
			await addDebt(data);
		}
		await reload();
	}

	async function handleDeleteDebt() {
		if (!activeDebt?.id) return;
		await svcDeleteDebt(activeDebt.id);
		await reload();
	}

	async function handleSavePayment(p: Parameters<typeof addPayment>[0]) {
		await addPayment(p);
		await reload();
	}

	function openMenu(e: MouseEvent, id: number) {
		e.stopPropagation();
		openMenuId = openMenuId === id ? null : id;
	}

	function closeMenus() {
		openMenuId = null;
	}
</script>

<svelte:head><title>PaymeToPayou</title></svelte:head>
<svelte:window onclick={closeMenus} />

<div class="screen">
	<div class="screen-header">
		<h2>Deudas</h2>
		<p>Controla lo que te deben y lo que has cobrado</p>
	</div>

	<!-- KPI row -->
	<div class="kpi-row">
		<div class="kpi">
			<div class="kpi-label">Por cobrar</div>
			<div class="kpi-value">{formatCurrency(kpiActive)}</div>
			<div class="kpi-sub">
				{debts.filter((d) => debtStatus(d, totalPaid(d.payments)) !== 'cancelado').length} activas
			</div>
		</div>
		<div class="kpi">
			<div class="kpi-label">Cobrado</div>
			<div class="kpi-value" style="color:var(--accent-text)">{formatCurrency(kpiCollected)}</div>
			<div class="kpi-sub">
				en {debts.reduce((s, d) => s + d.payments.length, 0)} pagos
			</div>
		</div>
	</div>

	<!-- Filters -->
	<div class="filters">
		<div class="search-wrap">
			<Icon name="search" size={16} />
			<input class="search-input" bind:value={query} placeholder="Buscar deuda o deudor…" />
		</div>
		<div class="chip-row">
			{#each STATUSES as s}
				<button
					class="chip {statusFilter === s.key ? 'active' : ''}"
					onclick={() => (statusFilter = s.key)}
				>
					{s.label}
					<span class="chip-count">{countByStatus(s.key)}</span>
				</button>
			{/each}
		</div>
		<div class="sort-row">
			<span>{filtered.length} resultado{filtered.length !== 1 ? 's' : ''}</span>
		</div>
	</div>

	<!-- Debt list -->
	{#if !loaded}
		<div class="debt-list">
			{#each [1, 2, 3] as _}
				<div style="height:110px;border-radius:var(--radius-lg);background:var(--bg-elev);border:1px solid var(--border);animation:pulse 1.5s ease infinite"></div>
			{/each}
		</div>
	{:else if filtered.length === 0}
		<div class="empty">
			<div class="empty-icon"><Icon name="inbox" size={26} stroke={1.6} /></div>
			<h3>Sin resultados</h3>
			<p>{query || statusFilter !== 'all' ? 'Prueba con otros filtros' : 'Registra tu primera deuda'}</p>
		</div>
	{:else}
		<div class="debt-list">
			{#each filtered as debt (debt.id)}
				{@const paid = totalPaid(debt.payments)}
				{@const pct = progressPct(debt.amount, paid)}
				{@const status = debtStatus(debt, paid)}
				{@const pc = progressClass(debt)}
				<div class="debt-card" onclick={() => goto(`/debts/${debt.id}`)}>
					<div class="debt-card-top">
						<div style="flex:1;min-width:0">
							<div class="debt-name">{debt.name}</div>
							<div class="debt-debtor">
								<Icon name="user" size={12} stroke={1.5} />
								{debt.debtor}
							</div>
						</div>
						<div style="flex-shrink:0;text-align:right">
							<div class="debt-amount">{formatCurrency(debt.amount)}</div>
							{#if paid > 0}
								<div class="debt-amount-paid">{formatCurrency(paid)} cobrado</div>
							{/if}
						</div>
					</div>

					<div class="progress">
						<div class="progress-fill {pc}" style="width:{pct}%"></div>
					</div>

					<div class="debt-meta">
						<div class="debt-meta-left">
							<span class="badge {status}">
								<span class="badge-dot"></span>
								{STATUS_LABELS[status]}
							</span>
							{#if debt.endDate}
								<span style="font-size:11.5px">{daysLabel(debt)}</span>
							{/if}
						</div>
						<span style="font-family:var(--font-mono);font-size:11.5px">{pct}%</span>
					</div>

					<!-- Action menu -->
					<div class="actions-menu" onclick={(e) => e.stopPropagation()}>
						<button class="card-action-btn" onclick={(e) => openMenu(e, debt.id!)}>
							<Icon name="more" size={16} />
						</button>
						{#if openMenuId === debt.id}
							<div class="popover">
								<button
									class="popover-item"
									onclick={() => {
										activeDebt = debt;
										modal = 'payment';
										openMenuId = null;
									}}
								>
									<Icon name="plus" size={15} />Registrar pago
								</button>
								<button
									class="popover-item"
									onclick={() => {
										activeDebt = debt;
										modal = 'edit';
										openMenuId = null;
									}}
								>
									<Icon name="edit" size={15} />Editar
								</button>
								<button
									class="popover-item danger"
									onclick={() => {
										activeDebt = debt;
										modal = 'confirm';
										openMenuId = null;
									}}
								>
									<Icon name="trash" size={15} />Eliminar
								</button>
							</div>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<!-- FAB -->
<button class="fab" onclick={() => { activeDebt = null; modal = 'new'; }} aria-label="Nueva deuda">
	<Icon name="plus" size={24} stroke={2.5} />
</button>

<!-- Modals -->
{#if modal === 'new'}
	<DebtModal onSave={handleSaveDebt} onClose={() => (modal = null)} />
{/if}
{#if modal === 'edit' && activeDebt}
	<DebtModal debt={activeDebt} onSave={handleSaveDebt} onClose={() => (modal = null)} />
{/if}
{#if modal === 'payment' && activeDebt}
	<PaymentModal debt={activeDebt} onSave={handleSavePayment} onClose={() => (modal = null)} />
{/if}
{#if modal === 'confirm' && activeDebt}
	<ConfirmDialog
		title="Eliminar deuda"
		message="Se eliminarán también todos los pagos registrados. Esta acción no se puede deshacer."
		onConfirm={handleDeleteDebt}
		onClose={() => (modal = null)}
	/>
{/if}

<style>
	@keyframes pulse {
		0%, 100% { opacity: 1; }
		50% { opacity: 0.5; }
	}
</style>
