import { db, type Debt, type DebtWithPayments } from '../db';

export async function getDebtsWithPayments(): Promise<DebtWithPayments[]> {
	const [debts, allPayments] = await Promise.all([
		db.debts.orderBy('createdAt').reverse().toArray(),
		db.payments.toArray()
	]);
	const payMap = new Map<number, typeof allPayments>();
	for (const p of allPayments) {
		const arr = payMap.get(p.debtId) ?? [];
		arr.push(p);
		payMap.set(p.debtId, arr);
	}
	return debts.map((d) => ({ ...d, payments: payMap.get(d.id!) ?? [] }));
}

export async function getDebtWithPayments(id: number): Promise<DebtWithPayments | undefined> {
	const [debt, payments] = await Promise.all([
		db.debts.get(id),
		db.payments.where('debtId').equals(id).sortBy('date')
	]);
	if (!debt) return undefined;
	return { ...debt, payments };
}

export async function addDebt(debt: Omit<Debt, 'id'>): Promise<number> {
	return db.debts.add(debt);
}

export async function updateDebt(id: number, changes: Partial<Debt>): Promise<void> {
	await db.debts.update(id, changes);
}

export async function deleteDebt(id: number): Promise<void> {
	await db.payments.where('debtId').equals(id).delete();
	await db.debts.delete(id);
}

export function totalPaid(payments: { amount: number }[]): number {
	return payments.reduce((s, p) => s + Number(p.amount), 0);
}

export function debtStatus(debt: { amount: number; startDate: string; endDate?: string }, paid: number) {
	const today = new Date().toISOString().slice(0, 10);
	if (paid >= debt.amount) return 'cancelado';
	if (paid === 0 && debt.startDate > today) return 'pendiente';
	if (paid === 0) return 'abierto';
	return 'enproceso';
}

export function daysRemaining(endDate?: string): number | null {
	if (!endDate) return null;
	const today = new Date(); today.setHours(0, 0, 0, 0);
	const end = new Date(endDate + 'T00:00:00');
	return Math.ceil((end.getTime() - today.getTime()) / 86400000);
}

export function progressPct(amount: number, paid: number): number {
	if (!amount) return 0;
	return Math.min(100, Math.round((paid / amount) * 100));
}

export function formatCurrency(n: number): string {
	return '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

export function formatDate(iso: string, long = false): string {
	if (!iso) return '—';
	const d = new Date(iso + 'T00:00:00');
	if (long) return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
	return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const STATUS_LABELS: Record<string, string> = {
	cancelado: 'Cancelado',
	abierto: 'Abierto',
	enproceso: 'En proceso',
	pendiente: 'Pendiente'
};
