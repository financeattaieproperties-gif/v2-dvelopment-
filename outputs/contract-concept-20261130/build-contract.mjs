import fs from 'node:fs/promises';
import path from 'node:path';
import { Workbook, SpreadsheetFile } from '@oai/artifact-tool';

const dir = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const wb = Workbook.create();
const contract = wb.worksheets.add('Contract');
const data = wb.worksheets.add('Contract Data');
const pay = wb.worksheets.add('Installments');
const color = { blue:'#0072BC', green:'#14A850', ink:'#1E293B', muted:'#64748B', line:'#E2E8F0', soft:'#E6F2FA', amber:'#FFF4D6', white:'#FFFFFF', pale:'#F8FAFC' };
const fields = {}, inputs = [], validations = [];
function value(s,a,v){ s.getRange(a).values=[[v]]; }
function formula(s,a,v){ s.getRange(a).formulas=[[v]]; }
function block(s,a,v,{fill,fontSize=10,bold=false,textColor=color.ink,align='left',wrap=false}={}){
  s.mergeCells(a); const r=s.getRange(a); r.format.font={name:'Arial',size:fontSize,bold,color:textColor};
  r.format.horizontalAlignment=align; r.format.verticalAlignment='center'; r.format.wrapText=wrap;
  if(fill)r.format.fill=fill;
  const top=a.split(':')[0]; if(typeof v==='string'&&v.startsWith('='))formula(s,top,v);else value(s,top,v);
}
for(const s of [contract,data,pay]){
  s.showGridLines=false;
  s.getRange(s===contract?'A1:N120':s===data?'A1:E104':'A1:K43').format.font={name:'Arial',size:10,color:color.ink};
  s.getRange(s===contract?'A1:N120':s===data?'A1:E104':'A1:K43').format.verticalAlignment='center';
}
contract.tabColor=color.blue; data.tabColor='#83B6D6';pay.tabColor=color.green;

// One authoritative editable record. Mock data is intentional and clearly identified.
data.getRange('A1:A104').format.columnWidth=3;
data.getRange('B1:B104').format.columnWidth=29;
data.getRange('C1:C104').format.columnWidth=62;
data.getRange('D1:D104').format.columnWidth=13;
data.getRange('E1:E104').format.columnWidth=76;
data.getRange('A1:E104').format.rowHeight=21;
value(data,'B2','Contract data'); data.getRange('B2').format.font={name:'Arial',size:16,bold:true,color:color.blue};
value(data,'B4','How to use'); value(data,'C4','1. Replace amber inputs here.  2. Set payment terms below.');
value(data,'C5','3. Enter receipts on Installments.  4. Print only Contract, pages 1–2.');
value(data,'C6','All identities, IDs, project details and commercial terms are mock examples.');
data.getRange('C4:C6').format.font={name:'Arial',size:10,color:color.muted};
let row=8;
function section(name){
  value(data,`B${row}`,name); data.getRange(`B${row}:E${row}`).format.fill=color.soft;
  data.getRange(`B${row}:E${row}`).format.font={name:'Arial',size:10,bold:true,color:color.blue};row++;
}
function input(key,label,v,note='',kind='text',unit=''){
  const r=row++; fields[key]=`C${r}`;inputs.push(`C${r}`);
  data.getRange(`B${r}:E${r}`).values=[[label,v,unit,note]];
  data.getRange(`C${r}`).format.fill=color.amber;
  data.getRange(`C${r}`).format.font={name:'Arial',size:10,color:'#174C86'};
  data.getRange(`E${r}`).format.font={name:'Arial',size:10,color:color.muted};
  if(kind==='date')data.getRange(`C${r}`).setNumberFormat('dd mmm yyyy');
  else if(kind==='money')data.getRange(`C${r}`).setNumberFormat('#,##0.00');
  else if(kind==='percent')data.getRange(`C${r}`).setNumberFormat('0.0%');
  else if(kind==='text')data.getRange(`C${r}`).setNumberFormat('@');
  if(kind==='long'){data.getRange(`C${r}`).format.wrapText=true;data.getRange(`B${r}:E${r}`).format.rowHeight=48;}
  if(Array.isArray(kind)){data.getRange(`C${r}`).dataValidation={rule:{type:'list',values:kind}};validations.push({cell:`C${r}`,kind});}
  return r;
}
section('01   Contract identity');
input('company','Company / seller','Attaie Properties','Company name repeats automatically across all tabs.');
input('project','Project name','Skyline Residences (Mock)','Replace the mock project wordmark on Contract with your project logo.');
input('number','Contract reference','AP-PS-2026-001','One contract / one buyer record per workbook.');
input('date','Contract date',new Date('2026-11-30T00:00:00Z'),'Dates use the Gregorian calendar.','date');
input('status','Document status','Concept / mock data','Keep this as a concept until commercial and legal terms are reviewed.',['Concept / mock data','Draft for review','Final review pending']);
input('currency','Contract currency','USD','All monetary amounts use the same currency.',['USD','AFN']);
input('asof','Receipt review date',new Date('2026-11-30T00:00:00Z'),'Used to calculate overdue status; update when reviewing receipts.','date');
section('02   Seller and corporate information');
input('sellerrep','Seller representative','Demo Seller Representative','Enter the actual authorized signatory.');
input('sellerrole','Representative position','Authorized representative');
input('sellerreg','Registration / license','MOCK-REG-001');
input('authority','Signing authority reference','MOCK-AUTH-001','Authority document or power of attorney reference.');
input('sellerphone','Seller contact','+93 7XX XXX XXX');
input('selleraddress','Seller registered address','Mock office address, Kabul, Afghanistan');
section('03   Buyer information');
input('buyer','Buyer full name','Demo Buyer');
input('father','Father / parent name','Demo Parent');
input('idtype','Buyer identification type','Tazkira',[''].join(''),['Tazkira','Passport','Company registration']);
input('buyerid','Buyer ID / registration','MOCK-ID-001');
input('buyerphone','Buyer contact','+93 7XX XXX XXX');
input('buyeraddress','Buyer address','Mock residential address, Kabul, Afghanistan');
section('04   Construction company and responsible officer');
input('builder','Construction company','Mock Construction Co.');
input('officer','Senior / responsible officer','Demo Site Director');
input('builderlicense','Construction license / ID','MOCK-CON-001');
input('builderphone','Officer contact','+93 7XX XXX XXX');
input('responsibility','Construction responsibility','Construction delivery, approved drawings, quality checks and handover coordination.','Confirm actual scope and responsibility before signing.','long');
section('05   Apartment and project');
input('location','Project location','Mock development site, Kabul, Afghanistan');
input('title','Land / title reference','MOCK-TITLE-001','Placeholder only; verify property rights and supporting documents.');
input('permit','Construction permit','MOCK-PERMIT-001','Confirm permit reference and approved plans.');
input('unit','Apartment / unit','A-0804');
input('block','Building / block','A');
input('floor','Floor number',8,'', 'number');
input('bedrooms','Bedrooms',3,'', 'number');
input('bathrooms','Bathrooms',2,'', 'number');
input('area','Apartment area',145,'Area basis appears on the printed contract.','number','m²');
input('basis','Area basis','Net saleable','Confirm treatment of common areas and final measurement.',['Net saleable','Gross built-up']);
input('parking','Parking spaces',1,'', 'number');
input('handover','Expected handover date',new Date('2027-12-31T00:00:00Z'),'Illustrative target; final obligations need agreement.','date');
input('spec','Finish / specification','Mock specification: standard finishes; final drawings, inclusions and approved specification to be agreed.','Keep concise so it fits the two-page contract.','long');
section('06   Price and payment drivers');
input('rate','Price per square meter',650,'Total = area × rate + extras − discount.','money','/ m²');
input('extras','Agreed extras / charges',0,'Include only expressly agreed fixed charges.','money');
input('discount','Agreed discount',0,'Must not exceed base price plus extras.','money');
input('downpct','Down payment',0.20,'Share of the total contract price.','percent','%');
input('downdue','Down payment due',new Date('2026-12-01T00:00:00Z'),'Separate from the installment schedule.','date');
input('count','Number of installments',12,'Supported range: 1–12. Empty schedule rows stay blank.','number');
input('firstdue','First installment due',new Date('2027-01-15T00:00:00Z'),'Use a date on or after the down payment due date.','date');
input('interval','Months between installments',1,'1 = monthly; 3 = quarterly; final installment clears rounding.','number','months');
input('bank','Receiving bank','Mock Bank');
input('account','Bank account / reference','MOCK-ACCOUNT-001','Replace this placeholder with verified payment instructions.');
section('07   Editable draft terms');
input('terms1','Delivery and specification','Delivery follows the agreed specification and expected handover date. Any change to design, area or delivery must be recorded in writing by the parties.','Concept wording; replace with approved terms.','long');
input('terms2','Charges and title transfer','Taxes, registration costs, service charges and transfer conditions must be agreed in writing. No ownership transfer is evidenced by this unsigned concept.','Confirm inclusions, title documents and transfer process.','long');
input('terms3','Delay, cancellation and disputes','Delay, default, cancellation, refunds and dispute procedures remain subject to separately approved written terms. No penalty or refund rate is assumed.','Complete these terms with local legal review before signing.','long');
input('witness1','Witness 1 full name','Demo Witness One');
input('witness2','Witness 2 full name','Demo Witness Two');
const ref=k=>`'Contract Data'!${fields[k]}`;
const link=k=>`=${ref(k)}`;
const join=(...parts)=>'='+parts.join('&');
for(const [key,min,max] of [['area',0.01,100000],['rate',0.01,100000000],['extras',0,100000000],['discount',0,100000000],['floor',0,200],['bedrooms',0,50],['bathrooms',0,50],['parking',0,100],['count',1,12],['interval',1,24],['downpct',0,1]]){
  data.dataValidations.add({range:fields[key],rule:{type:['count','interval','floor','bedrooms','bathrooms','parking'].includes(key)?'whole':'decimal',operator:'between',formula1:min,formula2:max}});
}
value(data,`B${row+1}`,'Print contract');value(data,`C${row+1}`,'Select Contract only. A4 portrait, two pages. Other tabs are working sheets.');
value(data,`C${row+2}`,'Amber cells = editable inputs. White / blue cells = linked or calculated.');
value(data,`C${row+3}`,'Logo: existing company artwork; mock project wordmark. All other source data is illustrative.');
data.freezePanes.freezeRows(8);

// Payments own the financial calculations and schedule; Contract only presents them.
pay.getRange('A1:A43').format.columnWidth=3;
pay.getRange('B1:B43').format.columnWidth=7;
pay.getRange('C1:C43').format.columnWidth=24;
pay.getRange('D1:D43').format.columnWidth=16;
pay.getRange('E1:H43').format.columnWidth=16;
pay.getRange('I1:I43').format.columnWidth=23;
pay.getRange('J1:J43').format.columnWidth=14;
pay.getRange('K1:K43').format.columnWidth=3;
pay.getRange('A1:K43').format.rowHeight=22;
value(pay,'B2','Installments');pay.getRange('B2').format.font={name:'Arial',size:16,bold:true,color:color.blue};
block(pay,'B3:J3',join(ref('company'),'"  /  "',ref('project')),{textColor:color.muted});
block(pay,'B4:J4',join('"Contract "',ref('number'),'"    Currency: "',ref('currency')),{textColor:color.muted});
value(pay,'B6','Total price');value(pay,'E6','Down payment');value(pay,'H6','Financed balance');
formula(pay,'C7',`=IF(OR(NOT(ISNUMBER(${ref('area')})),NOT(ISNUMBER(${ref('rate')})),NOT(ISNUMBER(${ref('extras')})),NOT(ISNUMBER(${ref('discount')})),${ref('area')}<=0,${ref('rate')}<=0,${ref('extras')}<0,${ref('discount')}<0,${ref('discount')}>${ref('area')}*${ref('rate')}+${ref('extras')}),"Check price inputs",ROUND(${ref('area')}*${ref('rate')}+${ref('extras')}-${ref('discount')},2))`);
formula(pay,'F7',`=IF(OR(NOT(ISNUMBER(C7)),NOT(ISNUMBER(${ref('downpct')})),${ref('downpct')}<0,${ref('downpct')}>1),"Check down payment",ROUND(C7*${ref('downpct')},2))`);
formula(pay,'I7','=IF(AND(ISNUMBER(C7),ISNUMBER(F7)),C7-F7,"Check payment inputs")');
for(const a of ['C7','F7','I7']){pay.getRange(a).setNumberFormat('#,##0.00');pay.getRange(a).format.font={name:'Arial',size:15,bold:true,color:color.blue};}
value(pay,'B9','Count');formula(pay,'C9',link('count'));
value(pay,'E9','Spacing (months)');formula(pay,'F9',link('interval'));
value(pay,'H9','First due');formula(pay,'I9',link('firstdue'));pay.getRange('I9').setNumberFormat('dd mmm yyyy');
value(pay,'B11','As of');formula(pay,'C11',link('asof'));pay.getRange('C11').setNumberFormat('dd mmm yyyy');
block(pay,'E11:J11','Enter receipts only in amber cells. Amounts are in the contract currency.',{textColor:color.muted});
pay.getRange('B14:J14').values=[['No.','Payment event','Due date','Scheduled','Received','Unpaid','Paid on','Receipt / reference','Status']];
pay.getRange('B14:J14').format.fill=color.blue;pay.getRange('B14:J14').format.font={name:'Arial',size:10,bold:true,color:color.white};
pay.getRange('B14:J14').format.horizontalAlignment='center';
for(let r=15;r<=27;r++){
  const i=r-15;
  if(i===0){value(pay,`B${r}`,0);value(pay,`C${r}`,'Down payment');formula(pay,`D${r}`,`=IF(ISNUMBER(${ref('downdue')}),${ref('downdue')},"")`);formula(pay,`E${r}`,'=IF(ISNUMBER($F$7),$F$7,"")');}
  else{
    formula(pay,`B${r}`,`=IF(AND(ISNUMBER($C$9),$C$9>=${i},$C$9<=12),${i},"")`);
    formula(pay,`C${r}`,`=IF(B${r}="","","Installment "&B${r})`);
    formula(pay,`D${r}`,`=IF(OR(B${r}="",NOT(ISNUMBER($I$9)),NOT(ISNUMBER($F$9)),$F$9<1),"",EDATE($I$9,(${i}-1)*$F$9))`);
    formula(pay,`E${r}`,`=IF(OR(B${r}="",NOT(ISNUMBER($I$7))),"",IF(B${r}=$C$9,$I$7-ROUND($I$7/$C$9,2)*($C$9-1),ROUND($I$7/$C$9,2)))`);
  }
  value(pay,`F${r}`,0);pay.getRange(`F${r}`).format.fill=color.amber;pay.getRange(`H${r}:I${r}`).format.fill=color.amber;
  formula(pay,`G${r}`,`=IF(E${r}="","",MAX(0,E${r}-F${r}))`);
  formula(pay,`J${r}`,`=IF(E${r}="",IF(F${r}>0,"Check receipt",""),IF(F${r}>E${r},"Overpaid",IF(F${r}=E${r},"Paid",IF(AND(ISNUMBER($C$11),ISNUMBER(D${r}),D${r}<$C$11,G${r}>0),"Overdue",IF(F${r}>0,"Part paid","Unpaid")))))`);
  pay.getRange(`B${r}:J${r}`).format.borders={bottom:{style:'hair',color:color.line}};
}
pay.getRange('D15:D27').setNumberFormat('dd mmm yyyy');pay.getRange('H15:H27').setNumberFormat('dd mmm yyyy');pay.getRange('E15:G29').setNumberFormat('#,##0.00');
pay.dataValidations.add({range:'F15:F27',rule:{type:'decimal',operator:'between',formula1:0,formula2:1000000000}});
value(pay,'C29','Total');formula(pay,'E29','=SUM(E15:E27)');formula(pay,'F29','=SUM(F15:F27)');formula(pay,'G29','=SUM(G15:G27)');
pay.getRange('B29:J29').format.fill=color.soft;pay.getRange('B29:J29').format.font={name:'Arial',size:10,bold:true,color:color.blue};
value(pay,'C32','Received to date');formula(pay,'E32','=SUM(F15:F27)');
value(pay,'C33','Contract outstanding');formula(pay,'E33','=IF(ISNUMBER(C7),MAX(0,C7-E32),"Check price inputs")');
value(pay,'C34','Schedule difference');formula(pay,'E34','=IF(ISNUMBER(C7),ROUND(SUM(E15:E27)-C7,2),"Check price inputs")');
value(pay,'C35','Overpayments');formula(pay,'E35','=SUM(F15:F27)-SUM(E15:E27)+SUM(G15:G27)');
value(pay,'C36','Schedule input check');
formula(pay,'E36',`=IF(OR(NOT(ISNUMBER(C9)),C9<1,C9>12,C9<>INT(C9)),"Set count 1–12",IF(OR(NOT(ISNUMBER(F9)),F9<1,F9<>INT(F9)),"Check spacing",IF(OR(NOT(ISNUMBER(I9)),NOT(ISNUMBER(${ref('downdue')})),NOT(ISNUMBER(C11))),"Enter valid dates",IF(I9<${ref('downdue')},"Check date order",IF(NOT(ISNUMBER(C7)),"Check price inputs",IF(NOT(ISNUMBER(F7)),"Check down payment","Inputs complete"))))))`);
pay.getRange('E32:E35').setNumberFormat('#,##0.00');
block(pay,'B38:J38',join('"Bank: "',ref('bank'),'"    Beneficiary: "',ref('company')),{textColor:color.muted});
block(pay,'B39:J39',join('"Account / reference: "',ref('account')),{textColor:color.muted});
block(pay,'B41:J41','Schedule difference must be 0.00. Overpayments and receipts against inactive rows require review.',{textColor:color.muted});
block(pay,'B42:J42','Changing the installment count does not erase receipts. Review payment allocations after any schedule change.',{textColor:color.muted});
for(const word of ['Overdue','Overpaid','Check receipt'])pay.getRange('J15:J27').conditionalFormats.add('containsText',{text:word,format:{fill:'#FEE2E2',font:{color:'#B91C1C',bold:true}}});
pay.getRange('J15:J27').conditionalFormats.add('cellIs',{operator:'equal',formula:'"Paid"',format:{font:{color:color.green}}});
pay.getRange('E34:E35').conditionalFormats.add('cellIs',{operator:'notEqual',formula:0,format:{fill:'#FEE2E2',font:{color:'#B91C1C',bold:true}}});
pay.freezePanes.freezeRows(14);

// Contract: an intentionally fixed two-page form. Presentation merges preserve the layout.
contract.getRange('A1:N120').format.rowHeight=12;
contract.getRange('A1:A120').format.columnWidthPx=14;
contract.getRange('N1:N120').format.columnWidthPx=14;
contract.getRange('B1:M120').format.columnWidthPx=55;
const logo=await fs.readFile(path.resolve(dir,'../../public/logo.png'));
const logoUrl='data:image/png;base64,'+logo.toString('base64');
function sectionC(r,text){block(contract,`B${r}:M${r}`,text,{fill:color.soft,textColor:color.blue,bold:true,fontSize:9.5});}
function field(labelRow,valueRow,left,right,label,v,opts={}){
  block(contract,`${left}${labelRow}:${right}${labelRow}`,label,{fontSize:8.5,textColor:color.muted});
  block(contract,`${left}${valueRow}:${right}${valueRow+(opts.tall?1:0)}`,v,{fontSize:opts.size||10,bold:opts.bold||false,wrap:true,fill:opts.fill});
  if(opts.format)contract.getRange(`${left}${valueRow}`).setNumberFormat(opts.format);
}
function header(base,page,title){
  contract.images.add({dataUrl:logoUrl,anchor:{from:{row:base+1,col:1},extent:{widthPx:170,heightPx:107}}});
  block(contract,`F${base+2}:M${base+3}`,link('company'),{fontSize:14,bold:true,textColor:color.blue,align:'right'});
  block(contract,`J${base+4}:M${base+5}`,'SR',{fontSize:20,bold:true,textColor:color.green,align:'right'});
  block(contract,`F${base+6}:M${base+6}`,link('project'),{fontSize:10,bold:true,align:'right'});
  block(contract,`F${base+7}:M${base+7}`,'MOCK PROJECT WORDMARK',{fontSize:8,textColor:color.muted,align:'right'});
  contract.getRange(`B${base+8}:M${base+8}`).format.borders={bottom:{style:'medium',color:color.green}};
  block(contract,`B${base+9}:M${base+10}`,title,{fontSize:16,bold:true,textColor:color.ink});
  block(contract,`B${base+11}:H${base+11}`,join('"REFERENCE  "',ref('number')),{fontSize:9});
  block(contract,`I${base+11}:M${base+11}`,join('"DATE  "',`TEXT(${ref('date')},"dd mmm yyyy")`),{fontSize:9,align:'right'});
  block(contract,`B${base+12}:M${base+12}`,link('status'),{fontSize:9,textColor:'#A16207'});
  contract.getRange(`B${base+58}:M${base+58}`).format.borders={bottom:{style:'thin',color:color.line}};
  block(contract,`B${base+59}:M${base+59}`,join(ref('company'),'"  /  "',ref('project')),{fontSize:8.5,textColor:color.muted});
  block(contract,`B${base+60}:M${base+60}`,`PAGE ${page} OF 2`,{fontSize:8,textColor:color.muted,align:'right'});
}
header(0,1,'APARTMENT PRE-SALE AGREEMENT');
sectionC(14,'01   SELLER / COMPANY');
field(15,16,'B','G','Company / seller',link('company'),{tall:true,bold:true});
field(15,16,'H','M','Authorized representative',join(ref('sellerrep'),'" / "',ref('sellerrole')),{tall:true});
field(18,19,'B','G','Corporate registration / license',link('sellerreg'));
field(18,19,'H','M','Contact number',link('sellerphone'));
field(20,21,'B','G','Registered address',link('selleraddress'),{tall:true});
field(20,21,'H','M','Signing authority reference',link('authority'),{tall:true});
sectionC(24,'02   BUYER');
field(25,26,'B','G','Full legal name',link('buyer'),{bold:true});
field(25,26,'H','M','Father / parent name',link('father'));
field(27,28,'B','G','Identification type and number',join(ref('idtype'),'" / "',ref('buyerid')));
field(27,28,'H','M','Contact number',link('buyerphone'));
field(29,30,'B','M','Residential / registered address',link('buyeraddress'),{tall:true});
sectionC(33,'03   CONSTRUCTION COMPANY / RESPONSIBLE OFFICER');
field(34,35,'B','G','Construction company',link('builder'),{bold:true});
field(34,35,'H','M','Senior / responsible officer',link('officer'));
field(36,37,'B','G','Construction license / ID',link('builderlicense'));
field(36,37,'H','M','Officer contact',link('builderphone'));
field(38,39,'B','M','Construction responsibility',link('responsibility'),{tall:true});
sectionC(42,'04   APARTMENT / PROJECT DETAILS');
block(contract,'B43:M43',join(ref('project'),'"  /  "',ref('location')),{fontSize:10,bold:true});
block(contract,'B44:M44',join('"Title: "',ref('title'),'"     Permit: "',ref('permit')),{fontSize:9,textColor:color.muted});
field(45,46,'B','E','Apartment / unit',link('unit'),{bold:true});
field(45,46,'F','I','Building / block',link('block'));
field(45,46,'J','M','Floor',link('floor'));
field(47,48,'B','E','Area (m²)',link('area'),{tall:true,bold:true,size:13,format:'0.00'});
field(47,48,'F','I','Rate per m²',link('rate'),{tall:true,bold:true,size:13,format:'#,##0.00'});
field(47,48,'J','M','Total contract price',"='Installments'!C7",{tall:true,bold:true,size:13,format:'#,##0.00',fill:color.soft});
field(50,51,'B','E','Bedrooms / bathrooms',join(ref('bedrooms'),'" / "',ref('bathrooms')));
field(50,51,'F','I','Parking spaces',link('parking'));
field(50,51,'J','M','Expected handover',link('handover'),{format:'dd mmm yyyy'});
block(contract,'B52:M52',join('"Area basis: "',ref('basis'),'"    Currency: "',ref('currency'),'"    Extras: "',`TEXT(${ref('extras')},"#,##0.00")`,'"    Discount: "',`TEXT(${ref('discount')},"#,##0.00")`),{fontSize:9,textColor:color.muted});
block(contract,'B53:M54',link('spec'),{fontSize:9.5,wrap:true});
block(contract,'B56:M57','Concept draft with mock data. Confirm title, permits, authority and final commercial terms before signing.',{fontSize:9,textColor:'#A16207',wrap:true});

header(60,2,'PAYMENTS, TERMS & SIGNATURES');
sectionC(74,'05   PURCHASE PRICE / PAYMENT TERMS');
field(75,76,'B','E','Total price',"='Installments'!C7",{tall:true,bold:true,size:13,format:'#,##0.00'});
field(75,76,'F','I','Down payment',"='Installments'!F7",{tall:true,bold:true,size:13,format:'#,##0.00'});
field(75,76,'J','M','Installment balance',"='Installments'!I7",{tall:true,bold:true,size:13,format:'#,##0.00',fill:color.soft});
block(contract,'B78:M78',join('"Down payment due "',`TEXT(${ref('downdue')},"dd mmm yyyy")`,'" ("',`TEXT(${ref('downpct')},"0.0%")`,'" of price). Currency: "',ref('currency')),{fontSize:9.5});
block(contract,'B79:M79',join(ref('count'),'" installments, every "',ref('interval'),'" month(s). Final installment includes rounding adjustment."'),{fontSize:9,textColor:color.muted});
sectionC(80,'06   AGREED INSTALLMENT SCHEDULE');
block(contract,'B81:C81','NO.',{fontSize:9,bold:true,textColor:color.muted});
block(contract,'D81:F81','DUE DATE',{fontSize:9,bold:true,textColor:color.muted});
block(contract,'G81:J81','AMOUNT',{fontSize:9,bold:true,textColor:color.muted,align:'right'});
block(contract,'K81:M81','PAYMENT EVENT',{fontSize:9,bold:true,textColor:color.muted,align:'right'});
for(let i=1;i<=12;i++){
  const r=81+i,p=15+i;
  block(contract,`B${r}:C${r}`,`=IF('Installments'!B${p}="","",'Installments'!B${p})`,{fontSize:9.5});
  block(contract,`D${r}:F${r}`,`=IF('Installments'!B${p}="","",'Installments'!D${p})`,{fontSize:9.5});contract.getRange(`D${r}`).setNumberFormat('dd mmm yyyy');
  block(contract,`G${r}:J${r}`,`=IF('Installments'!B${p}="","",'Installments'!E${p})`,{fontSize:9.5,align:'right'});contract.getRange(`G${r}`).setNumberFormat('#,##0.00');
  block(contract,`K${r}:M${r}`,`=IF('Installments'!B${p}="","","Installment "&'Installments'!B${p})`,{fontSize:9,align:'right'});
  contract.getRange(`B${r}:M${r}`).format.borders={bottom:{style:'hair',color:color.line}};
}
block(contract,'B94:F94','INSTALLMENTS TOTAL',{fontSize:9,bold:true,textColor:color.blue});
block(contract,'G94:J94',"=SUM('Installments'!E16:E27)",{fontSize:10,bold:true,textColor:color.blue,align:'right'});contract.getRange('G94').setNumberFormat('#,##0.00');
block(contract,'K94:M94',link('currency'),{fontSize:9,bold:true,align:'right'});
block(contract,'B95:M96',join('"Pay to: "',ref('company'),'" / "',ref('bank'),'" / "',ref('account'),'". Quote "',ref('number'),'" on each payment."'),{fontSize:9,wrap:true});
sectionC(97,'07   DRAFT TERMS / PARTY ACKNOWLEDGMENT');
block(contract,'B98:M99',link('terms1'),{fontSize:9,wrap:true});
block(contract,'B100:M101',link('terms2'),{fontSize:9,wrap:true});
block(contract,'B102:M103',link('terms3'),{fontSize:9,wrap:true});
sectionC(104,'08   SIGNATURES / COMPANY STAMPS');
block(contract,'B105:E105','SELLER / COMPANY',{fontSize:8.5,bold:true,textColor:color.muted});
block(contract,'F105:I105','BUYER',{fontSize:8.5,bold:true,textColor:color.muted});
block(contract,'J105:M105','CONSTRUCTION OFFICER',{fontSize:8.5,bold:true,textColor:color.muted});
for(const [l,r,k] of [['B','E','sellerrep'],['F','I','buyer'],['J','M','officer']]){
  contract.getRange(`${l}108:${r}108`).format.borders={bottom:{style:'thin',color:color.muted}};
  block(contract,`${l}109:${r}109`,link(k),{fontSize:8.5});
  block(contract,`${l}110:${r}110`,'Signature / date / stamp',{fontSize:8.5,textColor:color.muted});
}
block(contract,'B111:G111','WITNESS 1',{fontSize:8.5,bold:true,textColor:color.muted});
block(contract,'H111:M111','WITNESS 2',{fontSize:8.5,bold:true,textColor:color.muted});
for(const [l,r,k] of [['B','G','witness1'],['H','M','witness2']]){
  contract.getRange(`${l}114:${r}114`).format.borders={bottom:{style:'thin',color:color.muted}};
  block(contract,`${l}115:${r}115`,link(k),{fontSize:9});
  block(contract,`${l}116:${r}116`,'Signature / ID / date',{fontSize:8.5,textColor:color.muted});
}
block(contract,'B117:M117','Concept wording only. Complete and review the final terms before execution.',{fontSize:8.5,textColor:'#A16207'});

// Test live dependencies and rounding in the same calculation engine, then restore sample data.
wb.recalculate();
const get=(s,a)=>s.getRange(a).values[0][0];
function assert(ok,msg){if(!ok)throw new Error(msg);}
assert(get(pay,'C7')===94250,'sample price');assert(get(pay,'F7')===18850,'sample down payment');
assert(Math.abs(get(pay,'E29')-94250)<0.001,'sample schedule reconciles');assert(Math.abs(get(pay,'E27')-6283.37)<0.001,'last installment rounding');
value(data,fields.area,150);assert(get(pay,'C7')===97500,'area change recalculates price');assert(get(contract,'J48')===97500,'area change reaches contract');value(data,fields.area,145);
value(data,fields.count,1);assert(get(pay,'E16')===75400,'one installment');assert(get(contract,'B83')==='','unused installment row blank');value(data,fields.count,12);
value(data,fields.count,7);assert(Math.abs(get(pay,'E29')-94250)<0.001,'seven installment rounding');value(data,fields.count,12);
value(data,fields.downpct,0);assert(get(pay,'F7')===0,'zero down payment');assert(Math.abs(get(pay,'E29')-94250)<0.001,'zero down schedule');
value(data,fields.downpct,1);assert(get(pay,'I7')===0,'full down payment');value(data,fields.downpct,0.2);
value(data,fields.area,null);assert(get(pay,'C7')==='Check price inputs','missing area visible');value(data,fields.area,145);
value(pay,'F16',100);assert(get(pay,'J16')==='Part paid','part receipt');value(pay,'F16',0);
value(data,fields.asof,new Date('2027-02-01T00:00:00Z'));assert(get(pay,'J16')==='Overdue','review date changes overdue');value(data,fields.asof,new Date('2026-11-30T00:00:00Z'));
value(data,fields.company,'Example Renamed Company');assert(get(contract,'F2')==='Example Renamed Company','name change reaches contract');value(data,fields.company,'Attaie Properties');
wb.recalculate();
const inspect=await wb.inspect({kind:'table',range:'Installments!B14:J29',include:'values,formulas',tableMaxRows:16,tableMaxCols:9,maxChars:3500});
await fs.writeFile(path.join(dir,'formula-checks.txt'),inspect.ndjson);
const errors=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:100},summary:'Final formula error scan'});
console.log(errors.ndjson);
await fs.writeFile(path.join(dir,'workbook-map.json'),JSON.stringify({fields,inputs,dataLastRow:row+3,tests:'Passed artifact calculation tests: base, area, name, count 1/7/12, 0%/100% deposit, missing area, receipts and overdue.'},null,2));
await (await SpreadsheetFile.exportXlsx(wb)).save(path.join(dir,'Attaie_Apartment_PreSale_Contract.xlsx'));
for(const [sheetName,range,name] of [['Contract','A1:N60','contract-page-1'],['Contract','A61:N120','contract-page-2'],['Contract Data','B8:E28','contract-data'],['Installments','B2:J42','installments']]){
  const blob=await wb.render({sheetName,range,scale:1.6,format:'png'});await fs.writeFile(path.join(dir,`${name}.png`),new Uint8Array(await blob.arrayBuffer()));
}
console.log(JSON.stringify({file:path.join(dir,'Attaie_Apartment_PreSale_Contract.xlsx'),fields:Object.keys(fields).length,total:get(pay,'C7'),deposit:get(pay,'F7'),balance:get(pay,'I7'),scheduleDifference:get(pay,'E34'),finalInstallment:get(pay,'E27')}));
