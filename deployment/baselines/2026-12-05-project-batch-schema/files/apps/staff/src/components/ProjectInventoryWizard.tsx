import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Building2, ClipboardCheck, Download, Layers3, Pencil, Plus, Save, Trash2, UsersRound, X } from 'lucide-react';
import type { Branch, InventoryApartment, InventoryProject, Role, StaffUser } from '../../../../packages/staff-contracts/types';
import { apartmentNumber, copyTypicalFloor, duplexNumber, typicalFloorCopyQuantity, validateInventoryLayout } from '../../../../packages/staff-contracts/inventory.mjs';
import { ProjectOccupancyChart } from './ProjectOccupancyChart';
import './ProjectInventoryWizard.css';
export interface ProjectInventoryWizardProps {
    projects: InventoryProject[];
    staffUsers: StaffUser[];
    branches?: Branch[];
    actorRole: Role;
    onSaveProject: (project: Partial<InventoryProject>) => Promise<unknown>;
    onDeleteProject?: (project: InventoryProject, confirmationCode: string, key: string) => Promise<unknown>;
    onNotice: (message: string) => void;
    onError: (message: string) => void;
    onUpload?: (dataURL: string, fileName: string, purpose: string) => Promise<{
        url: string;
    }>;
    onExportSheets?: () => void;
    language?: 'en' | 'fa';
}
const fa: Record<string, string> = {
    'Sales team leader (Optional)': 'سرگروه فروش (اختیاری)', 'Sales agents (Optional)': 'کارمندان فروش (اختیاری)',
    'Assign later': 'تعیین در آینده', 'Sales assignments (Optional)': 'تعیین تیم فروش (اختیاری)',
    'You can save this project without a sales team. Use Edit / assign sales team later.': 'می‌توانید پروژه را بدون تیم فروش ذخیره کنید. برای تعیین تیم در آینده از گزینهٔ ویرایش / تعیین تیم فروش استفاده کنید.',
    'Edit / assign sales team': 'ویرایش / تعیین تیم فروش',

    'Project inventory': 'فهرست پروژه‌ها', 'Add New Project': 'افزودن پروژه جدید', 'Close': 'بستن', 'Project details': 'مشخصات پروژه',
    'Floors and corridors': 'طبقات و دهلیزها', 'Units': 'واحدها', 'Review and assignment': 'بررسی و تعیین کارمند',
    'Project name': 'نام پروژه', 'Project code': 'کد پروژه', 'Project address': 'آدرس پروژه', 'Total building area (m²)': 'مساحت کل ساختمان (متر مربع)',
    'Total floors': 'تعداد طبقات', 'Corridor count (A–Z)': 'تعداد دهلیزها (A–Z)', 'Exterior cover photo': 'عکس نمای بیرونی',
    'Commercial floors': 'طبقات تجارتی', 'Residential floors': 'طبقات رهایشی', 'Select each exact floor; every floor belongs to one category.': 'هر طبقه را دقیق انتخاب کنید؛ هر طبقه در یک دسته قرار می‌گیرد.',
    'Kind': 'نوع', 'Apartment': 'آپارتمان', 'Duplex apartment': 'آپارتمان دوبلکس', 'Second floor': 'طبقه دوم', 'Commercial': 'تجارتی', 'Shop': 'دکان', 'Supermarket': 'سوپرمارکت', 'Floor': 'طبقه', 'Corridor': 'دهلیز',
    'Unit suffix (01–99)': 'شماره واحد (01–99)', 'Commercial identifier': 'شناسه واحد تجارتی', 'Area (m²)': 'مساحت (متر مربع)', 'Price per m²': 'قیمت هر متر مربع',
    'Currency': 'واحد پول', 'Rooms': 'اتاق‌ها', 'Side': 'موقعیت', 'Front': 'پیش‌رو', 'Back': 'عقب', 'Road': 'کنار سرک', 'Custom': 'دیگر',
    'Custom side': 'شرح موقعیت', 'Top-floor VIP': 'وی‌آی‌پی طبقه آخر', 'Separate roof area (m²)': 'مساحت جداگانه بام (متر مربع)',
    'Roof area does not increase apartment price.': 'مساحت بام به قیمت آپارتمان افزوده نمی‌شود.', 'Add unit': 'افزودن واحد', 'Remove': 'حذف',
    'Typical floor copy': 'کاپی طبقه مشابه', 'Source floor': 'طبقه مبدا', 'Target floors': 'طبقات مقصد', 'Review copy': 'بررسی کاپی', 'Confirm copy': 'تایید کاپی',
    'Sales team leader': 'سرپرست فروش', 'Sales agents': 'کارمندان فروش', 'None': 'هیچ‌کدام', 'Save draft': 'ذخیره پیش‌نویس', 'Save project': 'ذخیره پروژه',
    'Back step': 'قبلی', 'Next': 'بعدی', 'Edit': 'ویرایش', 'Saving…': 'در حال ذخیره…', 'No projects yet.': 'هنوز پروژه‌ای وجود ندارد.',
    'No units yet.': 'هنوز واحدی وجود ندارد.', 'Cancel copy': 'لغو کاپی', 'Edit unit': 'ویرایش واحد', 'Update unit': 'ذخیره واحد',
    'Cover upload unavailable.': 'آپلود عکس در دسترس نیست.', 'Choose one JPEG, PNG or WebP image up to 5 MB.': 'یک عکس JPEG، PNG یا WebP تا ۵ مگابایت انتخاب کنید.',
    'Complete project name, code, address and positive building area.': 'نام، کد، آدرس و مساحت مثبت ساختمان را تکمیل کنید.',
    'A cover photo and at least one unit are required to save an active project.': 'برای ذخیره پروژه فعال، عکس و حداقل یک واحد ضروری است.',
    'Project saved.': 'پروژه ذخیره شد.', 'Unit added.': 'واحد افزوده شد.', 'Review generated units before confirming.': 'واحدهای تولیدشده را پیش از تایید بررسی کنید.',
    'Units per typical floor': 'واحدها در هر طبقه مشابه', 'Selected target floors': 'طبقات مقصد انتخاب‌شده', 'Units to add': 'واحدهای قابل افزودن', 'Project total after copy': 'مجموع واحدهای پروژه پس از کاپی',
    'Quantities update automatically. Units are added only after you confirm the copy.': 'تعدادها خودکار محاسبه می‌شوند. واحدها تنها پس از تایید کاپی افزوده می‌شوند.',
    'Cannot copy this selection. Check the source and target floors.': 'این انتخاب قابل کاپی نیست. طبقه مبدا و طبقات مقصد را بررسی کنید.',
    'A project can contain at most 5,000 units.': 'هر پروژه می‌تواند حداکثر ۵۰۰۰ واحد داشته باشد.',
    "Project deletion was not confirmed.": "حذف پروژه تایید نشد.",
    "Only the CEO can delete a project.": "تنها مدیر عمومی می‌تواند پروژه را حذف کند.",
    "Your access changed. Sign in again before deleting a project.": "دسترسی شما تغییر کرده است. پیش از حذف پروژه دوباره وارد شوید.",
    "Project management permission is required.": "اجازهٔ مدیریت پروژه لازم است.",
    "A positive project version is required.": "نسخهٔ معتبر پروژه لازم است.",
    "Type the exact project code to confirm deletion.": "برای تایید حذف، کد پروژه را دقیق وارد کنید.",
    "Only an unused draft or pre-sale project can be deleted.": "تنها پیش‌نویس یا پروژهٔ پیش‌فروش بدون سابقهٔ کاری قابل حذف است.",
    "This project has reserved or sold units and cannot be deleted.": "این پروژه واحدهای رزروشده یا فروخته‌شده دارد و قابل حذف نیست.",
    "This project has linked leads, contracts, payments or work history and cannot be deleted.": "این پروژه مشتریان، قراردادها، پرداخت‌ها یا سابقهٔ کاری مرتبط دارد و قابل حذف نیست.",
    "This project has linked customer property records and cannot be deleted.": "این پروژه اسناد مرتبط ملک و مشتری دارد و قابل حذف نیست.",
    "This project has seller or construction-company records and cannot be deleted.": "این پروژه اسناد فروشنده یا شرکت ساختمانی دارد و قابل حذف نیست.",
    "This project has preparation history and cannot be deleted.": "این پروژه سابقهٔ آماده‌سازی دارد و قابل حذف نیست.",
    "Project dependencies require review before deletion.": "ارتباطات پروژه باید پیش از حذف بررسی شود.",
    "This project has linked business records and cannot be deleted.": "این پروژه اسناد کاری مرتبط دارد و قابل حذف نیست.",
    "This project has cross-database dependencies requiring review and cannot be deleted.": "این پروژه با دیتابیس دیگر ارتباط دارد و تا بررسی قابل حذف نیست.",
    "This project has alternate-key dependencies requiring review and cannot be deleted.": "ارتباطات خاص این پروژه نیاز به بررسی دارد و قابل حذف نیست.",
    'Delete project': 'حذف پروژه', 'Confirm deletion': 'تایید حذف', 'Cancel': 'انصراف',
    'Project code to confirm': 'کد پروژه برای تایید', 'Deleting…': 'در حال حذف…', 'Project deleted.': 'پروژه حذف شد.',
    'Only unused draft or pre-sale projects can be deleted. Projects with linked business records are protected.': 'تنها پیش‌نویس یا پروژهٔ پیش‌فروش بدون سابقهٔ کاری قابل حذف است. پروژه‌های دارای اسناد و معاملات مرتبط محافظت می‌شوند.',
    'Type the project code exactly to confirm.': 'برای تایید، کد پروژه را دقیق وارد کنید.',
    'Branch': 'نمایندگی',
    'Select an active branch.': 'یک نمایندگی فعال را انتخاب کنید.',
    'No active branches are available. Ask the CEO to check branch settings.': 'هیچ نمایندگی فعالی در دسترس نیست. از مدیر عمومی بخواهید تنظیمات نمایندگی را بررسی کند.',
};
const blank = () => ({ name: '', code: '', location: '', description: '', branchId: undefined as number | undefined, totalAreaSqm: 0, floors: 12, corridorCount: 1, commercialFloors: [] as number[], residentialFloors: [] as number[], coverPhotoUrl: '', assignedTeamLeaderId: null as number | null, assignedSalesAgentIds: [] as number[] });
const unitBlank = () => ({ kind: 'apartment' as 'apartment' | 'duplex' | 'shop' | 'supermarket', floor: 1, secondaryFloor: 2, corridor: 'A', suffix: '01', commercialName: '', areaSqm: 0, pricePerSqm: 0, rooms: 3, direction: 'front', customSide: '', isVip: false, roofAreaSqm: 0, currency: 'USD' as 'USD' | 'AFN' });
export function ProjectInventoryWizard({ projects, staffUsers, branches = [], actorRole, onSaveProject, onDeleteProject, onNotice, onError, onUpload, onExportSheets, language = 'en' }: ProjectInventoryWizardProps) {
    const t = (s: string) => language === 'fa' ? fa[s] || s : s;
    const [open, setOpen] = useState(false), [step, setStep] = useState(0), [project, setProject] = useState(blank());
    const [editing, setEditing] = useState<InventoryProject | null>(null), [units, setUnits] = useState<InventoryApartment[]>([]);
    const [unit, setUnit] = useState(unitBlank()), [unitIndex, setUnitIndex] = useState<number | null>(null);
    const [source, setSource] = useState(1), [targets, setTargets] = useState<number[]>([]), [pending, setPending] = useState<InventoryApartment[]>([]);
    const [busy, setBusy] = useState(false), [error, setError] = useState('');
    const errorRef = useRef<HTMLParagraphElement>(null);
    const [deleteTarget, setDeleteTarget] = useState<InventoryProject | null>(null);
    const [deleteConfirmation, setDeleteConfirmation] = useState('');
    const [deleteError, setDeleteError] = useState('');
    const [deleteBusy, setDeleteBusy] = useState(false);
    const deleteKey = useRef(''), deleteInFlight = useRef(false), deletionMounted = useRef(true), wizardRevision = useRef(0);
    const deleteTrigger = useRef<HTMLButtonElement | null>(null), deleteErrorRef = useRef<HTMLParagraphElement>(null);
    useEffect(() => { deletionMounted.current = true; return () => { deletionMounted.current = false; }; }, []);
    const canManage = actorRole === 'ceo';
    const activeBranches = branches
        .filter(branch => Number(branch.active) === 1 && Number.isSafeInteger(Number(branch.id)) && Number(branch.id) > 0)
        .map(branch => ({ ...branch, id: Number(branch.id) }));
    const selectedBranchId = activeBranches.find(branch => branch.id === Number(project.branchId))?.id;
    const fail = (message: string) => {
        const localized = language === 'fa' ? message
            .replace('Floors must be between 1 and 200.', 'تعداد طبقات باید بین ۱ و ۲۰۰ باشد.')
            .replace('Corridors must be between 1 and 26.', 'تعداد دهلیزها باید بین ۱ و ۲۶ باشد.')
            .replace('Choose valid, non-overlapping commercial and residential floors.', 'طبقات تجارتی و رهایشی معتبر و بدون تداخل انتخاب کنید.')
            .replace('Classify every floor as commercial or residential.', 'تمام طبقات را به تجارتی یا رهایشی دسته‌بندی کنید.')
            .replace('Each unit needs a unique identifier.', 'هر واحد به شناسه یکتا نیاز دارد.')
            .replace('VIP roof area is separate and allowed only on the top residential floor.', 'مساحت بام جدا است و فقط برای وی‌آی‌پی طبقه آخر رهایشی مجاز است.')
            .replace('Choose an ordinary residential source floor without roof exceptions.', 'یک طبقه رهایشی عادی بدون استثنای بام را به عنوان مبدا انتخاب کنید.')
            .replace('Choose distinct target floors excluding the source.', 'طبقات مقصد متفاوت از مبدا انتخاب کنید.')
            .replace('Invalid corridor, floor or unit suffix.', 'دهلیز، طبقه یا شماره واحد نامعتبر است.')
            .replace(/Duplicate unit: /g, 'واحد تکراری: ')
            .replace(/Invalid floor for /g, 'طبقه نامعتبر برای ')
            .replace(/Invalid corridor for /g, 'دهلیز نامعتبر برای ')
            .replace(/Invalid apartment number: /g, 'شماره آپارتمان نامعتبر: ')
            .replace(/Area and price must be positive for /g, 'مساحت و قیمت باید مثبت باشد: ') : message;
        setError(localized);
        onError(localized);
        requestAnimationFrame(() => errorRef.current?.focus());
    };
    const patch = (key: string, value: unknown) => setProject(p => ({ ...p, [key]: value }));
    const unitPatch = (key: string, value: unknown) => setUnit(p => ({ ...p, [key]: value }));
    const floors = Array.from({ length: Math.min(200, Math.max(0, project.floors || 0)) }, (_, i) => i + 1);
    const corridors = Array.from({ length: Math.min(26, Math.max(1, project.corridorCount || 1)) }, (_, i) => String.fromCharCode(65 + i));
    const sourceFloors = project.residentialFloors.filter(floor => floors.includes(floor));
    const targetFloors = sourceFloors.filter(floor => floor !== source && floor !== project.floors);
    useEffect(() => {
        const nextSource = sourceFloors.includes(source) ? source : sourceFloors[0] ?? 1;
        if (nextSource !== source) setSource(nextSource);
        setTargets(current => current.filter(floor => sourceFloors.includes(floor) && floor !== nextSource && floor !== project.floors));
        setPending([]);
    }, [project.floors, project.corridorCount, project.commercialFloors, project.residentialFloors, source]);
    const copySelectionValid = sourceFloors.includes(source) && targets.every(floor => targetFloors.includes(floor));
    const copyQuantity = useMemo(() => {
        const result = typicalFloorCopyQuantity(units, source, targets, units);
        return copySelectionValid ? result : {...result, additionalUnits: 0, totalUnits: units.length, error: targets.length ? 'Cannot copy this selection. Check the source and target floors.' : ''};
    }, [units, source, targets, copySelectionValid]);
    const start = (p?: InventoryProject) => { if (deleteInFlight.current) return; wizardRevision.current += 1; setEditing(p || null); setProject(p ? { name: p.name, code: p.code, location: p.location, description: p.description, branchId: p.branchId, totalAreaSqm: p.totalAreaSqm, floors: p.floors, corridorCount: p.corridorCount, commercialFloors: p.commercialFloors, residentialFloors: p.residentialFloors, coverPhotoUrl: p.coverPhotoUrl, assignedTeamLeaderId: p.assignedTeamLeaderId, assignedSalesAgentIds: p.assignedSalesAgentIds } : { ...blank(), branchId: activeBranches[0]?.id }); setUnits(p?.apartments || []); setSource(p?.residentialFloors[0] ?? 1); setTargets([]); setPending([]); setUnit(unitBlank()); setUnitIndex(null); setError(''); setStep(0); setOpen(true); };
    const field = (label: string, value: string | number, onChange: (value: string) => void, type = 'text', min?: number, max?: number) => <label className="field"><span>{t(label)}</span><input type={type} value={value} min={min} max={max} onChange={e => onChange(e.target.value)}/></label>;
    const floorChecks = (label: string, selected: number[], change: (next: number[]) => void, available = floors) => <fieldset className="inventory-floor-set"><legend>{t(label)} ({selected.length})</legend><div>{available.map(f => <label key={f}><input type="checkbox" checked={selected.includes(f)} onChange={() => { change(selected.includes(f) ? selected.filter(n => n !== f) : [...selected, f].sort((a, b) => a - b)); setPending([]); }}/>{f}</label>)}</div></fieldset>;
    const upload = async (file?: File) => { if (!file)
        return; if (!onUpload) {
        fail(t('Cover upload unavailable.'));
        return;
    } if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
        fail(t('Choose one JPEG, PNG or WebP image up to 5 MB.'));
        return;
    } setBusy(true); try {
        const data = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); });
        const result = await onUpload(data, file.name, 'project_cover');
        patch('coverPhotoUrl', result.url);
    }
    catch (e) {
        fail((e as Error).message);
    }
    finally {
        setBusy(false);
    } };
    const addUnit = () => {
        try {
            const isResidential = unit.kind === 'apartment' || unit.kind === 'duplex';
            const unitNumber = unit.kind === 'duplex'
                ? duplexNumber(unit.corridor, unit.floor, unit.secondaryFloor, unit.suffix)
                : unit.kind === 'apartment'
                    ? apartmentNumber(unit.corridor, unit.floor, unit.suffix)
                    : unit.commercialName.trim();
            const previous = unitIndex === null ? undefined : units[unitIndex];
            const candidate = { ...previous, id: previous?.id || 0, projectId: editing?.id || 0, unitNumber, serialNumber: previous?.serialNumber || `${project.code}-${unitNumber}`, kind: unit.kind, unitSuffix: isResidential ? String(Number(unit.suffix)).padStart(2, '0') : undefined, corridor: isResidential ? unit.corridor : '', floor: unit.floor, secondaryFloor: unit.kind === 'duplex' ? unit.secondaryFloor : undefined, rooms: isResidential ? unit.rooms : 0, areaSqm: unit.areaSqm, pricePerSqm: unit.pricePerSqm, totalPrice: Math.round(unit.areaSqm * unit.pricePerSqm * 100) / 100, currency: unit.currency, direction: unit.direction === 'custom' ? unit.customSide : unit.direction, isVip: unit.isVip, roofAreaSqm: unit.isVip ? unit.roofAreaSqm : 0, status: previous?.status || 'available', boundaryNorth: previous?.boundaryNorth || '', boundarySouth: previous?.boundarySouth || '', boundaryEast: previous?.boundaryEast || '', boundaryWest: previous?.boundaryWest || '' } as InventoryApartment;
            const next = unitIndex === null ? [...units, candidate] : units.map((u, i) => i === unitIndex ? candidate : u);
            const errors = validateInventoryLayout({ ...project, apartments: next });
            if (errors.length)
                throw new Error(errors.join(' '));
            if (isResidential && (!Number.isInteger(unit.rooms) || unit.rooms < 1 || !candidate.direction.trim()))
                throw new Error(language === 'fa' ? 'تعداد اتاق و موقعیت را وارد کنید.' : 'Enter rooms and apartment side.');
            setUnits(next);
            setPending([]);
            setUnitIndex(null);
            setUnit({ ...unit, suffix: String(Math.min(99, Number(unit.suffix) + 1)).padStart(2, '0'), commercialName: '' });
            setError('');
            onNotice(t('Unit added.'));
        }
        catch (e) {
            fail((e as Error).message);
        }
    };
    const save = async (draft: boolean) => { if (busy || deleteInFlight.current || !canManage)
        return; setError(''); if (!selectedBranchId) {
        setStep(0);
        fail(t(activeBranches.length ? 'Select an active branch.' : 'No active branches are available. Ask the CEO to check branch settings.'));
        return;
    } if (!project.name.trim() || !/^[A-Z0-9-]+$/.test(project.code) || !project.location.trim() || project.totalAreaSqm <= 0) {
        fail(t('Complete project name, code, address and positive building area.'));
        return;
    } const errors = validateInventoryLayout({ ...project, apartments: units }); if (errors.length) {
        fail(errors.join(' '));
        return;
    } if (!draft && (!project.coverPhotoUrl || !units.length)) {
        fail(t('A cover photo and at least one unit are required to save an active project.'));
        return;
    } if (pending.length) {
        fail(t('Review generated units before confirming.'));
        return;
    } setBusy(true); try {
        await onSaveProject({ ...project, branchId: selectedBranchId, id: editing?.id, version: editing?.version, status: draft ? 'draft' : editing?.status === 'active' ? 'active' : 'presale', apartments: units });
        setOpen(false);
        onNotice(t('Project saved.'));
    }
    catch (e) {
        fail((e as Error).message);
    }
    finally {
        setBusy(false);
    } };
    const beginDeletion = (target: InventoryProject, trigger: HTMLButtonElement) => {
        if (!canManage || !onDeleteProject || deleteInFlight.current || busy) return;
        deleteTrigger.current = trigger;
        deleteKey.current = crypto.randomUUID();
        setDeleteTarget(target); setDeleteConfirmation(''); setDeleteError('');
    };
    const cancelDeletion = () => {
        if (deleteInFlight.current) return;
        setDeleteTarget(null); setDeleteConfirmation(''); setDeleteError('');
        deleteTrigger.current?.focus();
    };
    const confirmDeletion = async () => {
        if (!canManage || !onDeleteProject || !deleteTarget || deleteConfirmation !== deleteTarget.code || deleteInFlight.current || busy) return;
        const target = deleteTarget, confirmationCode = deleteConfirmation, key = deleteKey.current, revision = wizardRevision.current;
        deleteInFlight.current = true; setDeleteBusy(true); setDeleteError('');
        try {
            await onDeleteProject(target, confirmationCode, key);
            if (!deletionMounted.current) return;
            if (wizardRevision.current === revision && editing?.id === target.id) { setOpen(false); setEditing(null); setUnits([]); setPending([]); }
            setDeleteTarget(null); setDeleteConfirmation(''); onNotice(t('Project deleted.'));
        } catch (failure) {
            if (!deletionMounted.current) return;
            const message = failure instanceof Error ? failure.message : t('Project deletion was not confirmed.');
            setDeleteError(t(message)); onError(t(message));
            requestAnimationFrame(() => deleteErrorRef.current?.focus());
        } finally {
            deleteInFlight.current = false;
            if (deletionMounted.current) setDeleteBusy(false);
        }
    };
    const allClassifiedFloors = [...project.residentialFloors, ...project.commercialFloors].sort((a, b) => a - b);
    const isResidentialUnit = unit.kind === 'apartment' || unit.kind === 'duplex';
    const selectableFloors = isResidentialUnit ? allClassifiedFloors : project.commercialFloors;
    const floorDisplay = (u: InventoryApartment) => u.kind === 'duplex' && u.secondaryFloor ? `${u.floor} & ${u.secondaryFloor}` : String(u.floor);
    const kindLabel = (k?: InventoryApartment['kind']) => t(k === 'shop' ? 'Shop' : k === 'supermarket' ? 'Supermarket' : k === 'duplex' ? 'Duplex apartment' : 'Apartment');
    const unitTable = (list: InventoryApartment[], editable = false) => <div className="table-scroll"><table><thead><tr>{['Units', 'Kind', 'Floor', 'Area (m²)', 'Price per m²', 'Separate roof area (m²)', 'Side'].map(h => <th key={h}>{t(h)}</th>)}{editable && <th />}</tr></thead><tbody>{list.map((u, i) => <tr key={`${u.unitNumber}-${i}`}><td>{u.unitNumber}{u.isVip ? <span className="inventory-vip-badge">VIP</span> : ''}</td><td>{kindLabel(u.kind)}</td><td>{floorDisplay(u)}</td><td>{u.areaSqm}</td><td>{u.pricePerSqm} {u.currency}<small>{u.totalPrice} {u.currency}</small></td><td>{u.roofAreaSqm || 0}</td><td>{u.direction}</td>{editable && <td><button type="button" className="button secondary" onClick={() => { setUnitIndex(i); setUnit({ kind: u.kind || 'apartment', floor: u.floor, secondaryFloor: u.secondaryFloor || Math.min(project.floors, u.floor + 1), corridor: u.corridor || 'A', suffix: u.unitNumber.slice(-2), commercialName: u.unitNumber, areaSqm: u.areaSqm, pricePerSqm: u.pricePerSqm, rooms: u.rooms, direction: ['front', 'back', 'road'].includes(u.direction) ? u.direction : 'custom', customSide: u.direction, isVip: !!u.isVip, roofAreaSqm: u.roofAreaSqm || 0, currency: u.currency }); }}>{t('Edit unit')}</button> <button type="button" className="button secondary" disabled={u.status !== 'available'} onClick={() => { setUnits(units.filter((_, index) => index !== i)); setPending([]); setUnitIndex(null); }}>{t('Remove')}</button></td>}</tr>)}</tbody></table></div>;
    return <section className="panel inventory-wizard" dir={language === 'fa' ? 'rtl' : 'ltr'} data-testid="inventory-projects-section"><div className="panel-heading"><h2 className="staff-section-title"><Building2 size={22} aria-hidden="true" />{t('Project inventory')}</h2><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>{onExportSheets && <button type="button" className="button secondary" data-testid="export-projects-sheets-btn" onClick={onExportSheets}><Download size={17} aria-hidden="true" />{language === 'fa' ? 'خروجی گوگل شیتس' : 'Export to Google Sheets'}</button>}{canManage && <button type="button" className="button" data-testid="open-project-wizard-btn" disabled={deleteBusy} onClick={() => { if (deleteInFlight.current) return; if (open) { wizardRevision.current += 1; setOpen(false); } else start(); }}>{open ? <X size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}{t(open ? 'Close' : 'Add New Project')}</button>}</div></div>
    {open && canManage && <div className="inventory-editor"><nav className="inventory-steps" aria-label={t('Project details')}>{['Project details', 'Floors and corridors', 'Units', 'Review and assignment'].map((title, i) => <button type="button" key={title} className={`button ${i === step ? '' : 'secondary'}`} aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}>{i === 0 ? <Building2 size={17} aria-hidden="true" /> : i === 1 ? <Layers3 size={17} aria-hidden="true" /> : i === 2 ? <ClipboardCheck size={17} aria-hidden="true" /> : <UsersRound size={17} aria-hidden="true" />}<span>{i + 1}. {t(title)}</span></button>)}</nav>{error && <p ref={errorRef} tabIndex={-1} role="alert" className="error">{error}</p>}
    {step === 0 && <div className="form-grid" data-testid="wizard-step-1">{field('Project name', project.name, v => patch('name', v))}{field('Project code', project.code, v => patch('code', v.toUpperCase().replace(/\s/g, '')))}{field('Project address', project.location, v => patch('location', v))}{field('Total building area (m²)', project.totalAreaSqm, v => patch('totalAreaSqm', Number(v)), 'number', 1)}{field('Total floors', project.floors, v => { patch('floors', Number(v)); setPending([]); }, 'number', 1, 200)}<label className="field"><span>{t('Branch')}</span><select aria-label={t('Branch')} required disabled={busy || activeBranches.length === 0} aria-invalid={Boolean(error && !selectedBranchId)} value={selectedBranchId ?? ''} onChange={e => patch('branchId', e.target.value ? Number(e.target.value) : undefined)}><option value="" disabled>{t('Select an active branch.')}</option>{activeBranches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>{activeBranches.length === 0 && <small>{t('No active branches are available. Ask the CEO to check branch settings.')}</small>}</label><label className="field"><span>{t('Exterior cover photo')}</span><input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || !onUpload} onChange={e => void upload(e.target.files?.[0])}/>{project.coverPhotoUrl && <img className="inventory-cover" src={project.coverPhotoUrl} alt={project.name}/>}</label></div>}
    {step === 1 && <div data-testid="wizard-step-2">{field('Corridor count (A–Z)', project.corridorCount, v => patch('corridorCount', Number(v)), 'number', 1, 26)}<p>{t('Select each exact floor; every floor belongs to one category.')}</p>{floorChecks('Commercial floors', project.commercialFloors, v => patch('commercialFloors', v))}{floorChecks('Residential floors', project.residentialFloors, v => patch('residentialFloors', v))}</div>}
    {step === 2 && <div data-testid="wizard-step-3"><div className="form-grid"><label className="field"><span>{t('Kind')}</span><select value={unit.kind} onChange={e => unitPatch('kind', e.target.value)}>{[['apartment', 'Apartment'], ['duplex', 'Duplex apartment'], ['shop', 'Shop'], ['supermarket', 'Supermarket']].map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></label><label className="field"><span>{t('Floor')}</span><select value={unit.floor} onChange={e => unitPatch('floor', Number(e.target.value))}><option value={unit.floor}>{unit.floor}{project.commercialFloors.includes(unit.floor) ? ` (${t('Commercial')})` : ''}</option>{selectableFloors.filter(f => f !== unit.floor).map(f => <option key={f} value={f}>{f}{project.commercialFloors.includes(f) ? ` (${t('Commercial')})` : ''}</option>)}</select></label>{unit.kind === 'duplex' && <label className="field"><span>{t('Second floor')}</span><select value={unit.secondaryFloor} onChange={e => unitPatch('secondaryFloor', Number(e.target.value))}>{allClassifiedFloors.filter(f => f !== unit.floor).map(f => <option key={f} value={f}>{f}{project.commercialFloors.includes(f) ? ` (${t('Commercial')})` : ''}</option>)}</select></label>}
    {isResidentialUnit ? <><label className="field"><span>{t('Corridor')}</span><select value={unit.corridor} onChange={e => unitPatch('corridor', e.target.value)}>{corridors.map(c => <option key={c}>{c}</option>)}</select></label>{field('Unit suffix (01–99)', unit.suffix, v => unitPatch('suffix', v))}{field('Rooms', unit.rooms, v => unitPatch('rooms', Number(v)), 'number', 1)}<label className="field"><span>{t('Side')}</span><select value={unit.direction} onChange={e => unitPatch('direction', e.target.value)}>{[['front', 'Front'], ['back', 'Back'], ['road', 'Road'], ['custom', 'Custom']].map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></label>{unit.direction === 'custom' && field('Custom side', unit.customSide, v => unitPatch('customSide', v))}<label><input type="checkbox" disabled={!(unit.floor === project.floors || (unit.kind === 'duplex' && unit.secondaryFloor === project.floors))} checked={unit.isVip} onChange={e => unitPatch('isVip', e.target.checked)}/>{t('Top-floor VIP')}</label>{unit.isVip && field('Separate roof area (m²)', unit.roofAreaSqm, v => unitPatch('roofAreaSqm', Number(v)), 'number', 0)}</> : field('Commercial identifier', unit.commercialName, v => unitPatch('commercialName', v))}
    {field('Area (m²)', unit.areaSqm, v => unitPatch('areaSqm', Number(v)), 'number', 0)}{field('Price per m²', unit.pricePerSqm, v => unitPatch('pricePerSqm', Number(v)), 'number', 0)}<label className="field"><span>{t('Currency')}</span><select value={unit.currency} onChange={e => unitPatch('currency', e.target.value)}><option>USD</option><option>AFN</option></select></label></div><p>{t('Roof area does not increase apartment price.')}</p><button type="button" className="button" onClick={addUnit}>{t(unitIndex === null ? 'Add unit' : 'Update unit')}</button>{unitTable(units, true)}
    <h3>{t('Typical floor copy')}</h3><label className="field"><span>{t('Source floor')}</span><select value={source} onChange={e => { setSource(Number(e.target.value)); setPending([]); }}><option value={source}>{source}</option>{sourceFloors.filter(f => f !== source).map(f => <option key={f}>{f}</option>)}</select></label>{floorChecks('Target floors', targets, setTargets, targetFloors)}<div className="inventory-summary-card" data-testid="typical-copy-quantity" role="status" aria-live="polite" aria-atomic="true"><dl className="form-grid">{[
        ['Units per typical floor', copyQuantity.unitsPerFloor], ['Selected target floors', copyQuantity.targetFloorCount], ['Units to add', copyQuantity.additionalUnits], ['Project total after copy', copyQuantity.totalUnits],
    ].map(([label, count]) => <div key={label}><dt>{t(String(label))}</dt><dd>{count}</dd></div>)}</dl><p className="form-note">{t('Quantities update automatically. Units are added only after you confirm the copy.')}</p>{copyQuantity.error && <p className="form-note">{language === 'fa' ? t('Cannot copy this selection. Check the source and target floors.') : copyQuantity.error}</p>}</div><button type="button" className="button secondary" disabled={busy || !copySelectionValid || !copyQuantity.additionalUnits || !!copyQuantity.error} onClick={() => { try {
                if (!copySelectionValid || copyQuantity.error) throw new Error(copyQuantity.error || 'Cannot copy this selection. Check the source and target floors.');
                setPending(copyTypicalFloor(units, source, targets, units) as InventoryApartment[]);
                setError('');
            }
            catch (e) {
                fail((e as Error).message);
            } }}>{t('Review copy')}</button>{pending.length > 0 && <div><p>{t('Review generated units before confirming.')}</p>{unitTable(pending)}<button type="button" className="button" onClick={() => { try {
                const next = [...units, ...pending];
                const errors = validateInventoryLayout({ ...project, apartments: next });
                if (errors.length)
                    throw new Error(errors.join(' '));
                setUnits(next);
                setPending([]);
                setTargets([]);
            }
            catch (e) {
                fail((e as Error).message);
            } }}>{t('Confirm copy')}</button> <button type="button" className="button secondary" onClick={() => setPending([])}>{t('Cancel copy')}</button></div>}</div>}
    {step === 3 && <div data-testid="wizard-step-4"><div className="inventory-summary-card"><h3>{project.code} — {project.name}</h3><p className="inventory-meta">{project.location} · {project.totalAreaSqm} m² · {project.floors} {t('Total floors')}</p><p className="inventory-meta">{t('Commercial floors')}: {project.commercialFloors.join(', ')} · {t('Residential floors')}: {project.residentialFloors.join(', ')}</p></div>{unitTable(units)}<h3>{t('Sales assignments (Optional)')}</h3><p className="form-note">{t('You can save this project without a sales team. Use Edit / assign sales team later.')}</p><div className="form-grid"><label className="field"><span>{t('Sales team leader (Optional)')}</span><select value={project.assignedTeamLeaderId || ''} onChange={e => patch('assignedTeamLeaderId', e.target.value ? Number(e.target.value) : null)}><option value="">{t('Assign later')}</option>{staffUsers.filter(u => u.role === 'sales_leader').map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label><fieldset><legend>{t('Sales agents (Optional)')}</legend>{staffUsers.filter(u => u.role === 'sales').map(u => <label className="inventory-agent" key={u.id}><input type="checkbox" checked={project.assignedSalesAgentIds.includes(u.id)} onChange={() => patch('assignedSalesAgentIds', project.assignedSalesAgentIds.includes(u.id) ? project.assignedSalesAgentIds.filter(id => id !== u.id) : [...project.assignedSalesAgentIds, u.id])}/>{u.name}</label>)}</fieldset></div><div className="modal-actions"><button type="button" className="button secondary" disabled={busy || deleteBusy} onClick={() => void save(true)}><Save size={17} aria-hidden="true" />{t('Save draft')}</button><button type="button" className="button" disabled={busy || deleteBusy} data-testid="save-project-inventory-btn" onClick={() => void save(false)}><Save size={17} aria-hidden="true" />{t(busy ? 'Saving…' : 'Save project')}</button></div></div>}
    <div className="modal-actions">{step > 0 && <button type="button" className="button secondary" onClick={() => setStep(step - 1)}><ArrowLeft className="directional-icon" size={17} aria-hidden="true" />{t('Back step')}</button>}{step < 3 && <button type="button" className="button" onClick={() => setStep(step + 1)}>{t('Next')}<ArrowRight className="directional-icon" size={17} aria-hidden="true" /></button>}</div></div>}
    <ProjectOccupancyChart projects={projects} language={language} />
    {!projects.length && <p className="inventory-empty">{t('No projects yet.')}</p>}{projects.map(p => <article className="customer-card inventory-project-card" key={p.id} data-testid={`project-card-${p.code}`}><div className="panel-heading"><div><h3>{p.code} — {p.name}</h3><p className="inventory-meta">{p.location} · <span className={`inventory-status-badge status-${p.status}`}>{p.status}</span> · {p.apartments.length} {t('Units')}</p></div>{canManage && <div className="modal-actions"><button type="button" className="button secondary" disabled={deleteBusy} onClick={() => start(p)}><Pencil size={16} aria-hidden="true" />{t('Edit / assign sales team')}</button>{onDeleteProject && <button type="button" className="button secondary" disabled={deleteBusy || busy} onClick={event => beginDeletion(p, event.currentTarget)}><Trash2 size={16} aria-hidden="true" />{t('Delete project')}</button>}</div>}</div>{canManage && onDeleteProject && deleteTarget?.id === p.id && <form className="inventory-summary-card" data-testid="project-delete-confirmation" aria-label={t('Delete project')} onSubmit={event => { event.preventDefault(); void confirmDeletion(); }}><h4>{t('Delete project')}: {p.code}</h4><p>{t('Only unused draft or pre-sale projects can be deleted. Projects with linked business records are protected.')}</p><p>{t('Type the project code exactly to confirm.')}</p><label className="field"><span>{t('Project code to confirm')}</span><input aria-label={t('Project code to confirm')} value={deleteConfirmation} disabled={deleteBusy} required autoComplete="off" autoFocus onChange={event => setDeleteConfirmation(event.target.value)} /></label>{deleteError && <p ref={deleteErrorRef} tabIndex={-1} role="alert" className="error">{deleteError}</p>}<div className="modal-actions"><button type="submit" className="button" disabled={deleteBusy || busy || deleteConfirmation !== deleteTarget.code}>{t(deleteBusy ? 'Deleting…' : 'Confirm deletion')}</button><button type="button" className="button secondary" disabled={deleteBusy} onClick={cancelDeletion}>{t('Cancel')}</button></div></form>}{unitTable(p.apartments)}</article>)}
  </section>;
}
