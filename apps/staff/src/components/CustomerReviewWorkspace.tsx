import { useId, useRef, useState } from "react";
import { ArrowRight, Building2, Check, CheckCheck, CircleCheck, Download, FileSearch, House, Inbox, Info, MessageSquareText, RefreshCw, ShieldCheck, X } from "lucide-react";
import { customerReviewApi, type CustomerReviewItem } from "../api";

export function CustomerReviewWorkspace({ language, preview }: { language: string; preview: boolean }) {
  const fa = language === "fa";
  const words = fa ? {
    heading: "بررسی اعلان‌ها و شرکت‌ها", listing: "اعلان‌های مشتریان", agency: "درخواست شرکت", load: "دریافت صف بررسی",
    next: "صفحه بعد", empty: "درخواستی برای بررسی وجود ندارد.", unavailable: "بررسی واقعی در پیش‌نمایش غیرفعال است.",
    choose: "یک درخواست را برای بررسی انتخاب کنید.", note: "یادداشت بررسی", approve: "تأیید", reject: "رد", changes: "درخواست اصلاح",
    noteRequired: "برای رد یا درخواست اصلاح، دلیل بنویسید.", confirmed: "تصمیم ذخیره شد.", error: "ذخیره تأیید نشد. دوباره تلاش کنید.",
    tazkira: "دریافت تذکره", portrait: "دریافت عکس نماینده", licence: "دریافت جواز", photo: "دریافت عکس اعلان", busy: "در حال دریافت…",
    description: "اعلان‌ها و اسناد شرکت‌ها را پیش از تأیید بررسی کنید.", type: "نوع درخواست", preview: "پیش‌نمایش", start: "آمادهٔ بررسی", startHelp: "نوع درخواست را انتخاب کرده و صف بررسی را دریافت کنید.", previewHelp: "صف واقعی و تصمیم‌گیری پس از ورود به محیط متصل در دسترس است.", waiting: "در انتظار بررسی", details: "جزئیات درخواست", hint: "برای رد یا درخواست اصلاح، دلیل لازم است.", emptyHelp: "برای بررسی درخواست‌های جدید، صف را دوباره دریافت کنید.", pageDone: "درخواست‌های این صفحه بررسی شد.", moreHelp: "برای بررسی درخواست‌های بیشتر به صفحهٔ بعد بروید.",
  } : {
    heading: "Customer listing and company reviews", listing: "Customer listings", agency: "Company applications", load: "Load review queue",
    next: "Next page", empty: "No pending reviews.", unavailable: "Live reviews are disabled in the local preview.",
    choose: "Select a request to review.", note: "Review note", approve: "Approve", reject: "Reject", changes: "Request changes",
    noteRequired: "Give a reason for rejection or requested changes.", confirmed: "Decision saved.", error: "The change was not confirmed. Try again.",
    tazkira: "Download Tazkira", portrait: "Download portrait", licence: "Download licence", photo: "Download listing photo", busy: "Loading…",
    description: "Check listings and company documents before approval.", type: "Request type", preview: "Preview", start: "Ready to review", startHelp: "Choose a request type, then load its review queue.", previewHelp: "The live queue and review decisions are available when you sign in to the connected workspace.", waiting: "Awaiting review", details: "Request details", hint: "A reason is required when rejecting or requesting changes.", emptyHelp: "Refresh the queue to check for new requests.", pageDone: "This page is reviewed.", moreHelp: "Continue to the next page to review more requests.",
  };
  const id = useId();
  const noteInput = useRef<HTMLTextAreaElement>(null);
  const [noteInvalid, setNoteInvalid] = useState(false);
  const [kind, setKind] = useState<"listing" | "agency">("listing");
  const [items, setItems] = useState<CustomerReviewItem[] | null>(null);
  const [selected, setSelected] = useState<CustomerReviewItem | null>(null);
  const [next, setNext] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  async function load(offset = 0) {
    if (preview || busy) return;
    setBusy(true); setMessage(""); setFailed(false);
    try {
      const result = await customerReviewApi.queue(kind, offset);
      setItems(result.items); setNext(result.nextOffset); setSelected(null); setNote(""); setNoteInvalid(false);
    } catch (error) { setFailed(true); setMessage(fa ? words.error : error instanceof Error ? error.message : words.error); }
    finally { setBusy(false); }
  }
  async function decide(decision: "approve" | "reject" | "request_changes") {
    if (!selected || busy || preview) return;
    if (decision !== "approve" && !note.trim()) { setNoteInvalid(true); setFailed(true); setMessage(words.noteRequired); noteInput.current?.focus(); return; }
    setBusy(true); setMessage(""); setFailed(false);
    try {
      await customerReviewApi.decide(kind, selected, decision, note.trim());
      setItems(current => current?.filter(item => item.id !== selected.id) ?? null);
      setSelected(null); setNote(""); setNoteInvalid(false); setMessage(words.confirmed);
    } catch (error) { setFailed(true); setMessage(fa ? words.error : error instanceof Error ? error.message : words.error); }
    finally { setBusy(false); }
  }
  async function evidence(id: string) {
    setBusy(true); setMessage(""); setFailed(false);
    try { await customerReviewApi.evidence(id); }
    catch { setFailed(true); setMessage(words.error); }
    finally { setBusy(false); }
  }
  const title = (item: CustomerReviewItem) => kind === "agency" ? item.businessName : (fa ? item.titleDa || item.titleEn : item.titleEn || item.titleDa);

  return <section className="panel customer-review-workspace" aria-labelledby={`${id}-heading`}>
    <div className="workspace-section-heading"><span className="workspace-symbol"><ShieldCheck aria-hidden="true" size={22} /></span><div><h2 id={`${id}-heading`}>{words.heading}</h2><p>{words.description}</p></div>{preview && <span className="review-preview-label"><Info size={14} aria-hidden="true" />{words.preview}</span>}</div>
    <div className="review-toolbar">
      <fieldset className="review-kind-picker" disabled={busy}><legend>{words.type}</legend>
        {(["listing", "agency"] as const).map(value => {
          const Icon = value === "listing" ? House : Building2;
          return <label key={value} htmlFor={`${id}-${value}`}><input id={`${id}-${value}`} type="radio" name={`${id}-kind`} value={value} checked={kind === value} onChange={() => { setKind(value); setItems(null); setSelected(null); setNext(null); setMessage(""); setNote(""); setNoteInvalid(false); setFailed(false); }} /><Icon size={18} aria-hidden="true" /><span>{value === "listing" ? words.listing : words.agency}</span></label>;
        })}
      </fieldset>
      {!preview && <button type="button" className="button review-load" disabled={busy} onClick={() => void load()}><RefreshCw aria-hidden="true" size={17} />{busy ? words.busy : words.load}</button>}
    </div>
    {message && <p className="review-message" role={failed ? "alert" : "status"}><Info size={17} aria-hidden="true" />{message}</p>}
    {(preview || items === null || items.length === 0) && <div className="review-empty"><span className="workspace-symbol">{items?.length === 0 ? <CheckCheck size={25} aria-hidden="true" /> : <Inbox size={25} aria-hidden="true" />}</span><div><h3>{preview ? words.unavailable : items?.length === 0 ? next !== null ? words.pageDone : words.empty : words.start}</h3><p>{preview ? words.previewHelp : items?.length === 0 ? next !== null ? words.moreHelp : words.emptyHelp : words.startHelp}</p></div></div>}
    {items && items.length > 0 && <div className="review-split">
      <div className="review-queue"><p className="review-queue-caption">{words.waiting} <strong>{items.length.toLocaleString(fa ? "fa-AF" : "en")}</strong></p><div role="group" aria-label={words.heading} className="review-queue-list">
        {items.map(item => <button type="button" key={item.id} className="review-queue-item" aria-pressed={selected?.id === item.id} disabled={busy} onClick={() => { setSelected(item); setNote(""); setMessage(""); setFailed(false); setNoteInvalid(false); }}><FileSearch size={19} aria-hidden="true" /><span>{title(item) || item.id}<small>{words.waiting}</small></span>{selected?.id === item.id ? <Check size={17} aria-hidden="true" /> : <ArrowRight className="directional-icon" size={17} aria-hidden="true" />}</button>)}
      </div></div>
      <div className="review-detail">{selected ? <>
        <p className="review-queue-caption">{words.details}</p>
        <h3>{title(selected)}</h3>
        {kind === "listing" ? <>
          <p>{fa ? selected.descriptionDa || selected.descriptionEn : selected.descriptionEn || selected.descriptionDa}</p>
          <p>{selected.cityEn} {selected.districtEn} · {selected.price} {selected.currency}</p>
          <div className="review-actions">{selected.photoIds?.map((id, index) => <button key={id} type="button" className="button secondary" disabled={busy} onClick={() => void evidence(id)}><Download size={16} aria-hidden="true" />{words.photo} {index + 1}</button>)}</div>
        </> : <>
          <p>{selected.businessAddress}</p><p>{selected.representativeName}</p><p>{selected.businessDetails}</p>
          <div className="review-actions">
            {([[selected.tazkiraId, words.tazkira], [selected.portraitId, words.portrait], [selected.licenceId, words.licence]] as const).map(([id, label]) => id ? <button key={id} type="button" className="button secondary" disabled={busy} onClick={() => void evidence(id)}><Download size={16} aria-hidden="true" />{label}</button> : null)}
          </div>
        </>}
        <div className="review-note"><label htmlFor={`${id}-note`}>{words.note}</label><p id={`${id}-hint`}>{words.hint}</p><textarea ref={noteInput} id={`${id}-note`} aria-describedby={`${id}-hint${noteInvalid ? ` ${id}-note-error` : ""}`} aria-invalid={noteInvalid || undefined} className="ap-ui-input" rows={3} maxLength={2000} value={note} disabled={busy} onChange={event => { setNote(event.target.value); if (noteInvalid) { setNoteInvalid(false); setMessage(""); } }} />{noteInvalid && <p id={`${id}-note-error`}>{words.noteRequired}</p>}</div>
        <div className="review-actions">
          <button type="button" className="button" disabled={busy} onClick={() => void decide("approve")}><CircleCheck size={17} aria-hidden="true" />{words.approve}</button>
          <button type="button" className="button secondary" disabled={busy} onClick={() => void decide("request_changes")}><MessageSquareText size={17} aria-hidden="true" />{words.changes}</button>
          <button type="button" className="button secondary" disabled={busy} onClick={() => void decide("reject")}><X size={17} aria-hidden="true" />{words.reject}</button>
        </div>
      </> : <div className="review-empty"><FileSearch size={26} aria-hidden="true" /><p>{words.choose}</p></div>}</div>
    </div>}
    {next !== null && !preview && <div className="review-pagination"><button type="button" className="button secondary" disabled={busy} onClick={() => void load(next)}>{words.next}<ArrowRight className="directional-icon" size={16} aria-hidden="true" /></button></div>}
  </section>;
}
