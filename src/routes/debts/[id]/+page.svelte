<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import Icon from '$lib/components/Icon.svelte';
	import DebtModal from '$lib/components/DebtModal.svelte';
	import PaymentModal from '$lib/components/PaymentModal.svelte';
	import ConfirmDialog from '$lib/components/ConfirmDialog.svelte';
	import {
		getDebtWithPayments,
		updateDebt,
		deleteDebt as svcDeleteDebt,
		totalPaid,
		debtStatus,
		daysRemaining,
		progressPct,
		formatCurrency,
		formatDate,
		STATUS_LABELS
	} from '$lib/services/debts';
	import { addPayment, deletePayment } from '$lib/services/payments';
	import type { Debt, DebtWithPayments, Payment } from '$lib/db';

	let debt = $state<DebtWithPayments | null>(null);
	let loaded = $state(false);
	let modal = $state<null | 'edit' | 'payment' | 'confirm-debt' | 'confirm-payment'>(null);
	let targetPayment = $state<Payment | null>(null);
	let lightbox = $state<string | null>(null);

	const id = $derived(Number($page.params.id));

	const paid = $derived(debt ? totalPaid(debt.payments) : 0);
	const pct = $derived(debt ? progressPct(debt.amount, paid) : 0);
	const status = $derived(debt ? debtStatus(debt, paid) : 'abierto');
	const days = $derived(debt ? daysRemaining(debt.endDate) : null);
	const remaining = $derived(debt ? Math.max(0, debt.amount - paid) : 0);

	const progressClass = $derived.by(() => {
		if (!debt || status === 'cancelado') return '';
		if (days !== null && days < 0) return 'danger';
		if (days !== null && days < 7) return 'warning';
		return '';
	});

	onMount(async () => {
		debt = (await getDebtWithPayments(id)) ?? null;
		loaded = true;
	});

	async function reload() {
		debt = (await getDebtWithPayments(id)) ?? null;
	}

	async function handleSaveDebt(data: Omit<Debt, 'id'> & { id?: number }) {
		if (data.id) await updateDebt(data.id, data);
		await reload();
	}

	async function handleSavePayment(p: Parameters<typeof addPayment>[0]) {
		await addPayment(p);
		await reload();
	}

	async function handleDeleteDebt() {
		if (!debt?.id) return;
		await svcDeleteDebt(debt.id);
		goto('/');
	}

	async function handleDeletePayment() {
		if (!targetPayment?.id) return;
		await deletePayment(targetPayment.id);
		await reload();
	}

	const sortedPayments = $derived(
		debt ? [...debt.payments].sort((a, b) => b.date.localeCompare(a.date)) : []
	);
</script>

<svelte:head><title>{debt?.name ?? 'Detalle'} — PaymeToPayou</title></svelte:head>

{#if lightbox}
	<div class="lightbox" onclick={() => (lightbox = null)}>
		<img src={lightbox} alt="Comprobante" />
		<button class="lightbox-close"><Icon name="x" size={18} /></button>
	</div>
{/if}

<div class="screen">
	<button class="back-btn" onclick={() => goto('/')}>
		<Icon name="arrowLeft" size={16} />
		Volver
	</button>

	{#if !loaded}
		<div style="height:180px;border-radius:var(--radius-xl);background:var(--bg-elev);border:1px solid var(--border)"></div>
	{:else if !debt}
		<div class="empty">
			<div class="empty-icon"><Icon name="alert" size={22} /></div>
			<h3>Deuda no encontrada</h3>
			<p>Es posible que haya sido eliminada.</p>
		</div>
	{:else}
		<!-- Main card -->
		<div class="detail-top">
			<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
				<div>
					<div class="detail-title">{debt.name}</div>
					<div class="detail-debtor">
						<Icon name="user" size={13} stroke={1.5} style="display:inline;margin-right:4px" />
						{debt.debtor}
					</div>
				</div>
				<span class="badge {status}">
					<span class="badge-dot"></span>
					{STATUS_LABELS[status]}
				</span>
			</div>

			<div class="detail-amount-row">
				<div class="detail-amount">{formatCurrency(paid)}</div>
				<div class="detail-of">de {formatCurrency(debt.amount)}</div>
			</div>

			<div class="detail-progress-wrap">
				<div class="progress">
					<div class="progress-fill {progressClass}" style="width:{pct}%"></div>
				</div>
				<div class="detail-progress-meta">
					<span>{pct}% cobrado</span>
					<span>Saldo: {formatCurrency(remaining)}</span>
				</div>
			</div>
		</div>

		<!-- Info grid -->
		<div class="info-grid">
			<div>
				<div class="info-item-label">Inicio</div>
				<div class="info-item-value">{formatDate(debt.startDate)}</div>
			</div>
			<div>
				<div class="info-item-label">Vencimiento</div>
				<div class="info-item-value">
					{debt.endDate ? formatDate(debt.endDate) : '—'}
					{#if days !== null && status !== 'cancelado'}
						<span style="font-size:11px;margin-left:4px;color:{days < 0 ? 'var(--danger)' : days < 7 ? 'var(--warning)' : 'var(--text-subtle)'}">
							{days < 0 ? `Vencido ${Math.abs(days)}d` : days === 0 ? 'Hoy' : `${days}d`}
						</span>
					{/if}
				</div>
			</div>
			{#if debt.term}
				<div>
					<div class="info-item-label">Plazo</div>
					<div class="info-item-value">{debt.term}</div>
				</div>
			{/if}
			<div>
				<div class="info-item-label">Pagos</div>
				<div class="info-item-value mono">{debt.payments.length}</div>
			</div>
		</div>

		{#if debt.notes}
			<div style="background:var(--bg-elev);border:1px solid var(--border);border-radius:var(--radius-lg);padding:14px 16px;margin-bottom:16px;font-size:13.5px;color:var(--text-muted);line-height:1.55">
				{debt.notes}
			</div>
		{/if}

		<!-- Action bar -->
		<div class="detail-actions">
			<button class="btn-outline" onclick={() => (modal = 'edit')}>
				<Icon name="edit" size={15} />Editar
			</button>
			<button class="btn-outline danger" onclick={() => (modal = 'confirm-debt')}>
				<Icon name="trash" size={15} />Eliminar
			</button>
		</div>

		<!-- Payments section -->
		<div class="section-head">
			<h3>Pagos registrados</h3>
			<div style="display:flex;align-items:center;gap:10px">
				<span class="count mono">{debt.payments.length}</span>
				<button class="btn-add-pay" onclick={() => (modal = 'payment')}>
					<Icon name="plus" size={14} />Agregar
				</button>
			</div>
		</div>

		{#if sortedPayments.length === 0}
			<div class="empty" style="padding:32px 20px">
				<div class="empty-icon"><Icon name="wallet" size={20} stroke={1.5} /></div>
				<h3>Sin pagos</h3>
				<p>Registra el primer abono.</p>
			</div>
		{:else}
			<div class="payment-list">
				{#each sortedPayments as p (p.id)}
					<div class="payment-item">
						<div
							class="payment-thumb"
							onclick={() => { if (p.imageData) lightbox = p.imageData; }}
							title={p.imageData ? 'Ver comprobante' : undefined}
						>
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
							{#if p.note}
								<div class="payment-note">{p.note}</div>
							{/if}
						</div>
						<button
							class="payment-del icon-btn"
							onclick={() => { targetPayment = p; modal = 'confirm-payment'; }}
							aria-label="Eliminar pago"
						>
							<Icon name="trash" size={15} />
						</button>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>

{#if modal === 'edit' && debt}
	<DebtModal debt={debt} onSave={handleSaveDebt} onClose={() => (modal = null)} />
{/if}
{#if modal === 'payment' && debt}
	<PaymentModal debt={debt} onSave={handleSavePayment} onClose={() => (modal = null)} />
{/if}
{#if modal === 'confirm-debt'}
	<ConfirmDialog
		title="Eliminar deuda"
		message="Se eliminarán también todos los pagos. Esta acción no se puede deshacer."
		onConfirm={handleDeleteDebt}
		onClose={() => (modal = null)}
	/>
{/if}
{#if modal === 'confirm-payment'}
	<ConfirmDialog
		title="Eliminar pago"
		message="¿Confirmas que deseas eliminar este pago?"
		onConfirm={handleDeletePayment}
		onClose={() => (modal = null)}
	/>
{/if}
