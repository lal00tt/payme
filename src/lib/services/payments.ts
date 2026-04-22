import { db, type Payment } from '../db';

export async function addPayment(payment: Omit<Payment, 'id'>): Promise<number> {
	return db.payments.add(payment);
}

export async function deletePayment(id: number): Promise<void> {
	await db.payments.delete(id);
}
