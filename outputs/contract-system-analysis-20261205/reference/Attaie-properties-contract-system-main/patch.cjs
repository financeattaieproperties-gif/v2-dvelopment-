const fs = require('fs');
let code = fs.readFileSync('src/components/ContractWizard.tsx', 'utf8');

// 1. Add state for showPreviewModal
code = code.replace(
  "const [clausesNote, setClausesNote] = useState<string>(initialContract?.clausesNote || STANDARD_NOTE);",
  "const [clausesNote, setClausesNote] = useState<string>(initialContract?.clausesNote || STANDARD_NOTE);\n  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);"
);

// 2. Add Editor and Preview Trigger to Step 4
const step4Injection = `
            {/* Editor for Property Specs and Clauses */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div className="border border-slate-200 rounded-xl bg-slate-50 p-4">
                <label className="block text-xs font-bold text-slate-800 mb-2">مشخصات جایداد (Property Description)</label>
                <textarea
                  rows={4}
                  className="w-full text-xs p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500"
                  value={propertyDescription}
                  onChange={(e) => setPropertyDescription(e.target.value)}
                  placeholder="مشخصات کامل آپارتمان..."
                />
              </div>
              <div className="border border-slate-200 rounded-xl bg-slate-50 p-4">
                <label className="block text-xs font-bold text-slate-800 mb-2">شرایط و قوانین قرار داد (Terms & Clauses)</label>
                <textarea
                  rows={4}
                  className="w-full text-xs p-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 font-naskh leading-relaxed"
                  value={clauses.join('\\n')}
                  onChange={(e) => setClauses(e.target.value.split('\\n'))}
                  placeholder="هر بند را در یک خط جدید بنویسید..."
                />
              </div>
            </div>

            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md transition-all"
              >
                <Sparkles className="w-5 h-5" />
                <span>بازبینی صفحات قرارداد (Preview Contract Pages)</span>
              </button>
            </div>

            {/* Action Buttons */}`;

code = code.replace("{/* Action Buttons */}", step4Injection);

// 3. Add Preview Modal at the end of return
const modalInjection = `
      {/* Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 overflow-hidden">
          <div className="bg-white w-full max-w-5xl max-h-[95vh] flex flex-col rounded-2xl shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">پیش‌نمایش قرارداد نهایی</h3>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-bold"
              >
                بستن پیش‌نمایش
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 bg-slate-400/20">
              <div className="bg-white mx-auto shadow-md transform scale-[0.85] origin-top">
                <ContractPrintView
                  contract={{
                    id: 'preview-id',
                    contractNumber,
                    serialNumber,
                    contractDate: new Date().toISOString(),
                    jalaliDate: formatAfghanNumericDate(contractDate),
                    project: activeProject,
                    property: currentProperty,
                    propertyDescription,
                    sellers,
                    constructionResponsible,
                    buyer,
                    buyerPhotoUrl: buyer.photoUrl,
                    areaSqm,
                    pricePerSqm,
                    totalPrice,
                    currency,
                    installments,
                    payments: [],
                    status: 'draft',
                    clauses,
                    clausesNote,
                    realtorName: 'خدمات املاک عطایی',
                    realtorPhone: '0799123456',
                    realtorOffice: 'کابل، تایمنی، پروژه تکتاز',
                    createdBy: 'کارشناس فروش',
                    templateVersion: 'v1.0',
                    documents: [],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  }}
                  onBack={() => setShowPreviewModal(false)}
                  lang="fa"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
`;

code = code.replace(/<\/div>\s*<\/div>\s*\);\s*};\s*$/m, "</div>\n" + modalInjection);

fs.writeFileSync('src/components/ContractWizard.tsx', code);
