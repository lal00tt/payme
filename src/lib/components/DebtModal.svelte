<script lang="ts">
	import Icon from './Icon.svelte';
	import type { Debt } from '$lib/db';

	interface Props {
		debt?: Debt;
		onSave: (d: Omit<Debt, 'id'> & { id?: number }) => void;
		onClose: () => void;
	}
	let { debt, onSave, onClose }: Props = $props();

	const isEdit = $derived(!!debt?.id);
	const today = new Date().toISOString().slice(0, 10);

	let name = $state(debt?.name ?? '');
	let debtor = $state(debt?.debtor ?? '');
	let amount = $state<string>(debt?.amount?.toString() ?? '');
	let term = $state(debt?.term ?? '');
	let startDate = $state(debt?.startDate ?? today);
	let endDate = $state(debt?.endDate ?? '');
	let notes = $state(debt?.notes ?? '');

	const valid = $derived(name.trim() && Number(amount) > 0 && debtor.trim() && startDate && endDate);

	function submit() {
		if (!valid) return;
		onSave({
			...(debt ?? {}),
			name: name.trim(),
			debtor: debtor.trim(),
			amount: Number(amount),
			term: term.trim(),
			startDate,
			endDate,
			notes: notes.trim(),
			createdAt: debt?.createdAt ?? today
		});
		onClose();
	}

	function onBackdrop(e: MouseEvent) {
		if (e.target === e.currentTarget) onClose();
	}
</script>

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape') onClose();
	}}
/>

<div class="modal-backdrop" onclick={onBackdrop} role="dialog" aria-modal="true">
	<div class="modal" onclick={(e) => e.stopPropagation()}>
		<div class="modal-grabber"></div>
		<div class="modal-head">
			<h2>{isEdit ? 'Editar deuda' : 'Nueva deuda'}</h2>
			<button class="modal-close" onclick={onClose}><Icon name="x" size={18} /></button>
		</div>

		<div class="form-group">
			<label class="form-label">Nombre de la deuda</label>
			<input class="input" bind:value={name} placeholder="Ej. Préstamo laptop" autofocus />
		</div>

		<div class="form-group">
			<label class="form-label">Nombre del deudor</label>
			<input class="input" bind:value={debtor} placeholder="Ej. Carlos Mendoza" />
		</div>

		<div class="form-row">
			<div class="form-group">
				<label class="form-label">Monto</label>
				<div class="input-with-prefix">
					<span class="input-prefix">$</span>
					<input class="input mono" type="number" inputmode="decimal" bind:value={amount} placeholder="0.00" />
				</div>
			</div>
			<div class="form-group">
				<label class="form-label">Plazo</label>
				<input class="input" bind:value={term} placeholder="Ej. 3 meses" />
			</div>
		</div>

		<div class="form-row">
			<div class="form-group">
				<label class="form-label">Fecha inicio</label>
				<input class="input" type="date" bind:value={startDate} />
			</div>
			<div class="form-group">
				<label class="form-label">Fecha fin</label>
				<input class="input" type="date" bind:value={endDate} />
			</div>
		</div>

		<div class="form-group">
			<label class="form-label">Notas (opcional)</label>
			<textarea class="input" bind:value={notes} placeholder="Detalles adicionales…" rows={3}></textarea>
		</div>

		<div class="modal-actions">
			<button class="btn btn-secondary" onclick={onClose}>Cancelar</button>
			<button class="btn btn-primary" onclick={submit} disabled={!valid}>
				{isEdit ? 'Guardar cambios' : 'Crear deuda'}
			</button>
		</div>
	</div>
</div>
