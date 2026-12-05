import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateProjectFinanceSummary, generatePropertiesForProject, } from './projectInventory.mjs';
const project = {
    id: 'project-1',
    name: 'Test Project',
    code: 'TP',
    address: 'Kabul',
};
const createPayment = (id, contractId, amount) => ({
    id,
    contractId,
    installmentId: undefined,
    receiptNumber: `${id}-receipt`,
    amount,
    paymentDate: '2026-10-28',
    paymentMethod: 'cash',
    notes: '',
    recordedBy: 'Finance',
    createdAt: '2026-10-28T00:00:00.000Z',
});
test('generates apartment inventory from mixed floor patterns without directions', () => {
    const patterns = [
        { startFloor: 1, endFloor: 2, unitsPerFloor: 2, rooms: 'Shop', areaSqm: 45, pricePerSqm: 900 },
        { startFloor: 3, endFloor: 4, unitsPerFloor: 3, rooms: '3 bedrooms', areaSqm: 140, pricePerSqm: 750 },
    ];
    const properties = generatePropertiesForProject(project, patterns, 4);
    assert.equal(properties.length, 10);
    assert.deepEqual(properties.map(({ apartmentNumber, floor }) => [floor, apartmentNumber]), [
        ['1', '101'], ['1', '102'],
        ['2', '201'], ['2', '202'],
        ['3', '301'], ['3', '302'], ['3', '303'],
        ['4', '401'], ['4', '402'], ['4', '403'],
    ]);
    assert.equal(properties[0].serialNumber, 'SN-TP-101');
    assert.equal(properties[0].totalPrice, 40500);
    assert.ok(properties.every((property) => property.direction === '' &&
        property.eastBoundary === '' &&
        property.westBoundary === '' &&
        property.northBoundary === '' &&
        property.southBoundary === ''));
});
test('requires floor patterns to cover every floor in the project', () => {
    assert.throws(() => generatePropertiesForProject(project, [
        { startFloor: 1, endFloor: 2, unitsPerFloor: 2, rooms: 'Shop', areaSqm: 45, pricePerSqm: 900 },
        { startFloor: 4, endFloor: 4, unitsPerFloor: 3, rooms: '3 bedrooms', areaSqm: 140, pricePerSqm: 750 },
    ], 4), /cover every floor/i);
});
test('rejects overlapping floor patterns instead of generating duplicate units', () => {
    assert.throws(() => generatePropertiesForProject(project, [
        { startFloor: 1, endFloor: 3, unitsPerFloor: 2, rooms: 'Shop', areaSqm: 45, pricePerSqm: 900 },
        { startFloor: 3, endFloor: 4, unitsPerFloor: 3, rooms: '3 bedrooms', areaSqm: 140, pricePerSqm: 750 },
    ]), /overlap/i);
});
test('summarizes project sales, collected and pending amounts, and agent commissions', () => {
    const contracts = [
        {
            id: 'contract-1',
            project: { id: project.id },
            property: { id: 'unit-1' },
            totalPrice: 10000,
            currency: 'USD',
            status: 'active',
            salesAgentName: 'Nadia',
        },
        {
            id: 'contract-2',
            project: { id: project.id },
            property: { id: 'unit-2' },
            totalPrice: 5000,
            currency: 'USD',
            status: 'completed',
            salesAgentName: 'Nadia',
        },
        {
            id: 'contract-cancelled',
            project: { id: project.id },
            property: { id: 'unit-3' },
            totalPrice: 9000,
            currency: 'USD',
            status: 'cancelled',
            salesAgentName: 'Nadia',
        },
        {
            id: 'contract-draft',
            project: { id: project.id },
            property: { id: 'unit-5' },
            totalPrice: 3000,
            currency: 'USD',
            status: 'draft',
            salesAgentName: 'Nadia',
        },
    ];
    const properties = [
        { id: 'unit-1', projectId: project.id, status: 'contracted' },
        { id: 'unit-2', projectId: project.id, status: 'sold' },
        { id: 'unit-3', projectId: project.id, status: 'available' },
        { id: 'unit-4', projectId: project.id, status: 'available' },
        { id: 'unit-5', projectId: project.id, status: 'contracted' },
        { id: 'unit-6', projectId: project.id, status: 'reserved' },
    ];
    const payments = [
        createPayment('payment-1', 'contract-1', 2000),
        createPayment('payment-2', 'contract-2', 5000),
        createPayment('payment-other-project', 'other-contract', 4000),
    ];
    const summary = calculateProjectFinanceSummary(project.id, properties, contracts, payments);
    assert.deepEqual(summary, {
        totalUnits: 6,
        soldUnits: 2,
        availableUnits: 3,
        reservedUnits: 1,
        currencySummaries: [
            {
                currency: 'USD',
                collectedAmount: 7000,
                pendingAmount: 8000,
                companyCommission: 225,
                salesAgentCommission: 22.5,
                agentCommissions: [
                    { salesAgentName: 'Nadia', companyCommission: 225, salesAgentCommission: 22.5, contractCount: 2 },
                ],
            },
        ],
    });
});
test('keeps project finance totals separate when contracts use different currencies', () => {
    const contracts = [
        {
            id: 'usd-contract',
            project: { id: project.id },
            property: { id: 'unit-usd' },
            totalPrice: 10000,
            currency: 'USD',
            status: 'active',
            salesAgentName: 'Nadia',
        },
        {
            id: 'afn-contract',
            project: { id: project.id },
            property: { id: 'unit-afn' },
            totalPrice: 10000,
            currency: 'AFN',
            status: 'active',
            salesAgentName: 'Nadia',
        },
    ];
    const summary = calculateProjectFinanceSummary(project.id, [], contracts, [createPayment('usd-payment', 'usd-contract', 5000)]);
    assert.deepEqual(summary.currencySummaries.map((currencySummary) => [
        currencySummary.currency,
        currencySummary.collectedAmount,
        currencySummary.pendingAmount,
        currencySummary.companyCommission,
        currencySummary.salesAgentCommission,
    ]), [
        ['AFN', 0, 10000, 150, 15],
        ['USD', 5000, 5000, 150, 15],
    ]);
});
