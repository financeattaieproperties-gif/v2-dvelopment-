import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizePaymentForUi } from './api.mjs';
test('normalizes database payment rows for project finance calculations', () => {
    const payment = normalizePaymentForUi({
        id: 'payment-1',
        contract_id: 'contract-1',
        installment_id: 'installment-1',
        receipt_number: 'R-100',
        amount: '1250.50',
        payment_date: '2026-10-28',
        payment_method: 'bank_transfer',
        notes: 'October installment',
        recorded_by: 'Finance',
        created_at: '2026-10-28 09:00:00',
    });
    assert.deepEqual(payment, {
        id: 'payment-1',
        contractId: 'contract-1',
        installmentId: 'installment-1',
        receiptNumber: 'R-100',
        amount: 1250.5,
        paymentDate: '2026-10-28',
        paymentMethod: 'bank_transfer',
        notes: 'October installment',
        recordedBy: 'Finance',
        createdAt: '2026-10-28 09:00:00',
    });
});
