const roundCurrency = (amount) => Math.round((amount + Number.EPSILON) * 100) / 100;
export const generatePropertiesForProject = (project, patterns, totalFloors = Math.max(0, ...patterns.map((pattern) => pattern.endFloor))) => {
    if (patterns.length === 0) {
        throw new Error('At least one floor pattern is required.');
    }
    const sortedPatterns = [...patterns].sort((a, b) => a.startFloor - b.startFloor);
    let previousEndFloor = -1;
    let nextExpectedFloor = 1;
    for (const pattern of sortedPatterns) {
        if (!Number.isInteger(pattern.startFloor) ||
            !Number.isInteger(pattern.endFloor) ||
            pattern.startFloor < 1 ||
            pattern.endFloor < pattern.startFloor ||
            !Number.isInteger(pattern.unitsPerFloor) ||
            pattern.unitsPerFloor < 1 ||
            !Number.isFinite(pattern.areaSqm) ||
            pattern.areaSqm <= 0 ||
            !Number.isFinite(pattern.pricePerSqm) ||
            pattern.pricePerSqm < 0 ||
            !pattern.rooms.trim()) {
            throw new Error('Floor patterns need valid floors, unit counts, area, price, and unit type.');
        }
        if (pattern.startFloor <= previousEndFloor) {
            throw new Error('Floor patterns overlap.');
        }
        if (pattern.startFloor !== nextExpectedFloor) {
            throw new Error('Floor patterns must cover every floor in the project.');
        }
        if (pattern.endFloor > totalFloors) {
            throw new Error('Floor patterns cannot extend beyond the project floor count.');
        }
        previousEndFloor = pattern.endFloor;
        nextExpectedFloor = pattern.endFloor + 1;
    }
    if (!Number.isInteger(totalFloors) || totalFloors < 1 || previousEndFloor !== totalFloors) {
        throw new Error('Floor patterns must cover every floor in the project.');
    }
    const projectCode = project.code.trim().toUpperCase();
    if (!project.id.trim() || !projectCode) {
        throw new Error('Project ID and code are required to generate apartment inventory.');
    }
    return sortedPatterns.flatMap((pattern) => {
        const properties = [];
        for (let floorNumber = pattern.startFloor; floorNumber <= pattern.endFloor; floorNumber += 1) {
            for (let unitNumber = 1; unitNumber <= pattern.unitsPerFloor; unitNumber += 1) {
                const apartmentNumber = `${floorNumber}${String(unitNumber).padStart(2, '0')}`;
                properties.push({
                    id: `prop-${project.id}-${floorNumber}-${unitNumber}`,
                    projectId: project.id,
                    serialNumber: `SN-${projectCode}-${apartmentNumber}`,
                    apartmentNumber,
                    rooms: pattern.rooms.trim(),
                    address: project.address,
                    areaSqm: pattern.areaSqm,
                    floor: String(floorNumber),
                    direction: '',
                    eastBoundary: '',
                    westBoundary: '',
                    northBoundary: '',
                    southBoundary: '',
                    pricePerSqm: pattern.pricePerSqm,
                    totalPrice: roundCurrency(pattern.areaSqm * pattern.pricePerSqm),
                    sellers: project.sellers || [],
                    constructionResponsible: project.constructionResponsible,
                    status: 'available',
                });
            }
        }
        return properties;
    });
};
const isFinancialContract = (contract) => !['draft', 'rejected', 'cancelled'].includes(contract.status);
export const calculateProjectFinanceSummary = (projectId, properties, contracts, payments) => {
    const projectProperties = properties.filter((property) => property.projectId === projectId);
    const projectContracts = contracts.filter((contract) => contract.project.id === projectId && isFinancialContract(contract));
    const allProjectContractPropertyIds = new Set(contracts
        .filter((contract) => contract.project.id === projectId)
        .map((contract) => contract.property.id));
    const contractIds = new Set(projectContracts.map((contract) => contract.id));
    const paymentsByContract = new Map();
    for (const payment of payments) {
        if (!contractIds.has(payment.contractId))
            continue;
        const amount = Number(payment.amount);
        if (Number.isFinite(amount)) {
            paymentsByContract.set(payment.contractId, (paymentsByContract.get(payment.contractId) || 0) + amount);
        }
    }
    const contractedPropertyIds = new Set(projectContracts.map((contract) => contract.property.id));
    const soldUnits = projectProperties.filter((property) => property.status === 'sold' ||
        contractedPropertyIds.has(property.id) ||
        (property.status === 'contracted' && !allProjectContractPropertyIds.has(property.id))).length;
    const availableUnits = projectProperties.filter((property) => property.status === 'available' ||
        (property.status === 'contracted' &&
            allProjectContractPropertyIds.has(property.id) &&
            !contractedPropertyIds.has(property.id))).length;
    const currencySummaries = new Map();
    for (const contract of projectContracts) {
        const contractTotal = Number(contract.totalPrice);
        if (!Number.isFinite(contractTotal))
            continue;
        const currencySummary = currencySummaries.get(contract.currency) || {
            currency: contract.currency,
            collectedAmount: 0,
            pendingAmount: 0,
            companyCommission: 0,
            salesAgentCommission: 0,
            agentCommissions: [],
            agents: new Map(),
        };
        const collectedForContract = paymentsByContract.get(contract.id) || 0;
        currencySummary.collectedAmount += collectedForContract;
        currencySummary.pendingAmount += Math.max(0, contractTotal - collectedForContract);
        const contractCompanyCommission = roundCurrency(contractTotal * 0.015);
        currencySummary.companyCommission += contractCompanyCommission;
        const salesAgentName = contract.salesAgentName?.trim();
        if (salesAgentName) {
            const agent = currencySummary.agents.get(salesAgentName) || {
                salesAgentName,
                companyCommission: 0,
                salesAgentCommission: 0,
                contractCount: 0,
            };
            agent.companyCommission = roundCurrency(agent.companyCommission + contractCompanyCommission);
            agent.salesAgentCommission = roundCurrency(agent.companyCommission * 0.1);
            agent.contractCount += 1;
            currencySummary.agents.set(salesAgentName, agent);
        }
        currencySummaries.set(contract.currency, currencySummary);
    }
    const sortedCurrencySummaries = [...currencySummaries.values()]
        .map((summary) => {
        const agentCommissions = [...summary.agents.values()].sort((a, b) => a.salesAgentName.localeCompare(b.salesAgentName));
        return {
            currency: summary.currency,
            collectedAmount: roundCurrency(summary.collectedAmount),
            pendingAmount: roundCurrency(summary.pendingAmount),
            companyCommission: roundCurrency(summary.companyCommission),
            salesAgentCommission: roundCurrency(agentCommissions.reduce((total, agent) => total + agent.salesAgentCommission, 0)),
            agentCommissions,
        };
    })
        .sort((a, b) => a.currency.localeCompare(b.currency));
    return {
        totalUnits: projectProperties.length,
        soldUnits,
        availableUnits,
        reservedUnits: projectProperties.filter((property) => property.status === 'reserved').length,
        currencySummaries: sortedCurrencySummaries,
    };
};
