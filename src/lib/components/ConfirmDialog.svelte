<script lang="ts">
	import Icon from './Icon.svelte';

	interface Props {
		title: string;
		message: string;
		onConfirm: () => void;
		onClose: () => void;
	}
	let { title, message, onConfirm, onClose }: Props = $props();

	function onBackdrop(e: MouseEvent) {
		if (e.target === e.currentTarget) onClose();
	}
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') onClose(); }} />

<div class="modal-backdrop" onclick={onBackdrop} role="dialog" aria-modal="true" style="align-items:center">
	<div class="modal confirm-modal" onclick={(e) => e.stopPropagation()}>
		<div class="confirm-icon">
			<Icon name="trash" size={22} />
		</div>
		<h3>{title}</h3>
		<p>{message}</p>
		<div class="modal-actions" style="margin-top:18px">
			<button class="btn btn-secondary" onclick={onClose}>Cancelar</button>
			<button class="btn btn-danger" onclick={() => { onConfirm(); onClose(); }}>Eliminar</button>
		</div>
	</div>
</div>
