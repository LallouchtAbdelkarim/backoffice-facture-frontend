import { invoices, mock } from './mock/store'

// Replace this adapter with Symfony endpoints when their contract is available.
// API mode has no demo authentication and deliberately has no fallback to mock data.
export type DataService = typeof mock & { invoices: typeof invoices }
export const dataService: DataService = { ...mock, invoices }
