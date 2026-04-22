import Dexie, { type Table } from 'dexie';

export interface Debt {
	id?: number;
	name: string;
	amount: number;
	term?: string;
	debtor: string;
	startDate: string;
	endDate?: string;
	createdAt: string;
	notes?: string;
}

export interface Payment {
	id?: number;
	debtId: number;
	amount: number;
	date: string;
	note?: string;
	imageData?: string;
}

export type DebtWithPayments = Debt & { payments: Payment[] };

class PayMeDB extends Dexie {
	debts!: Table<Debt>;
	payments!: Table<Payment>;

	constructor() {
		super('payme-db');
		this.version(2).stores({
			debts: '++id, debtor, createdAt',
			payments: '++id, debtId, date'
		});
	}
}

export const db = new PayMeDB();
