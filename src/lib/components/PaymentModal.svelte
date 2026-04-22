<script lang="ts">
	import Icon from './Icon.svelte';
	import type { Payment } from '$lib/db';
	import { formatCurrency, totalPaid } from '$lib/services/debts';

	interface Props {
		debt: { id?: number; name: string; amount: number; payments: Payment[] };
		onSave: (p: Omit<Payment, 'id'>) => void;
		onClose: () => void;
	}
	let { debt, onSave, onClose }: Props = $props();

	const today = new Date().toISOString().slice(0, 10);
	const remaining = $derived(debt.amount - totalPaid(debt.payments));

	let amount = $state('');
	let date = $state(today);
	let note = $state('');
	let imageData = $state<string | undefined>(undefined);
	let fileInput: HTMLInputElement;

	const valid = $derived(Number(amount) > 0 && !!date);

	function onFile(e: Event) {
		const f = (e.target as HTMLInputElement).files?.[0];
		if (!f) return;
		const reader = new FileReader();
		reader.onload = () => { imageData = reader.result as string; };
		reader.readAsDataURL(f);
	}

	function submit() {
		if (!valid) return;
		onSave({ debtId: debt.id!, amount: Number(amount), date, note: note.trim(), imageData });
		onClose();
	}

	function onBackdrop(e: MouseEvent) {
		if (e.target === e.currentTarget) onClose();
	}
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') onClose(); }} />

<div class="modal-backdrop" onclick={onBackdrop} role="dialog" aria-modal="true">
	<div class="modal" onclick={(e) => e.stopPropagation()}>
		<div class="modal-grabber"></div>
		<div class="modal-head">
			<h2>Registrar pago</h2>
			<button class="modal-close" onclick={onClose}><Icon name="x" size={18} /></button>
		</div>

		<div class="debt-strip">
			<span>{debt.name}</span>
			<span class="mono">Saldo: {formatCurrency(remaining)}</span>
		</div>

		<div class="form-group">
			<label class="form-label">Monto</label>
			<div class="input-with-prefix">
				<span class="input-prefix">$</span>
				<input class="input mono" type="number" inputmode="decimal" bind:value={amount} placeholder="0.00" autofocus />
			</div>
		</div>

		<div class="form-group">
			<label class="form-label">Fecha</label>
			<input class="input" type="date" bind:value={date} />
		</div>

		<div class="form-group">
			<label class="form-label">Nota (opcional)</label>
			<input class="input" bind:value={note} placeholder="Ej. Transferencia SPEI" />
		</div>

		<div class="form-group">
			<label class="form-label">Comprobante (opcional)</label>
			{#if imageData}
				<div class="file-preview">
					<img src={imageData} alt="Comprobante" />
					<button class="file-preview-remove" onclick={() => { imageData = undefined; }}>
						<Icon name="x" size={14} />
					</button>
				</div>
			{:else}
				<label class="file-upload">
					<Icon name="camera" size={18} />
					<span style="margin-left:8px">Adjuntar imagen</span>
					<input type="file" accept="image/*" bind:this={fileInput} onchange={onFile} />
				</label>
			{/if}
		</div>

		<div class="modal-actions">
			<button class="btn btn-secondary" onclick={onClose}>Cancelar</button>
			<button class="btn btn-primary" onclick={submit} disabled={!valid}>Guardar pago</button>
		</div>
	</div>
</div>
