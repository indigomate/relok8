import React, { useEffect, useId, useState } from 'react';
import { Check, Copy, Download, FileText, Printer, Scale, X } from 'lucide-react';
import { CesjaAgreementData, Listing } from '../types';
import { SupportedLocale } from '../utils/formatters';
import { useDialogFocus } from '../utils/useDialogFocus';
import { Badge, Button, FormField, IconButton, Input, Surface, TabPanel, Tabs } from './ui';

interface CesjaGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  presetListing?: Listing | null;
  presetDates?: { originalLeaseDate: string; effectiveDate: string } | null;
  locale?: SupportedLocale;
}

export const CesjaGeneratorModal: React.FC<CesjaGeneratorModalProps> = ({
  isOpen,
  onClose,
  presetListing,
  presetDates,
  locale = 'en',
}) => {
  const titleId = useId();
  const dialogRef = useDialogFocus(isOpen, onClose);
  const [copied, setCopied] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);

  const [data, setData] = useState<CesjaAgreementData>({
    contractNumber: `CESJA-${presetListing?.city.toUpperCase().slice(0, 3) || 'WAW'}-${Date.now().toString().slice(-4)}`,
    city: presetListing?.city || 'Warsaw',
    date: new Date().toISOString().split('T')[0],
    effectiveDate: presetListing?.availableDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    landlordName: presetListing?.landlordName || '',
    landlordId: '',
    landlordAddress: presetListing?.address || '',
    departingName: presetListing?.currentTenant?.name || (presetListing as any)?.departingTenant?.name || '',
    departingPassport: '',
    departingAddress: presetListing?.address || '',
    departingIban: '',
    incomingName: '',
    incomingPassport: '',
    incomingAddress: '',
    incomingAffiliation: '',
    propertyAddress: presetListing?.address || '',
    originalLeaseDate: '',
    monthlyRentPLN: presetListing?.monthlyRentPLN || 2400,
    depositPLN: presetListing?.depositPLN || 2500,
    inspectionProtocolDate: presetListing?.availableDate || new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
  });

  const [activeTab, setActiveTab] = useState<'bilingual' | 'fields'>('bilingual');

  useEffect(() => {
    if (!isOpen || !presetDates) return;
    setData((current) => ({
      ...current,
      originalLeaseDate: presetDates.originalLeaseDate,
      effectiveDate: presetDates.effectiveDate,
      inspectionProtocolDate: presetDates.effectiveDate,
    }));
  }, [isOpen, presetDates]);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyText = () => {
    const text = document.getElementById('cesja-print-area')?.innerText || '';
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const text = document.getElementById('cesja-print-area')?.innerText || '';
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${data.contractNumber}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 2000);
  };

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-[var(--z-modal)] overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex justify-center p-3 sm:p-6 md:p-8"
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[920px] bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)] rounded-[var(--radius-dialog)] shadow-[var(--shadow-overlay)] overflow-hidden flex flex-col my-auto max-h-[90dvh]"
      >
        <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3 bg-[var(--color-surface)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--color-secondary)] border border-[var(--color-info-border)] flex items-center justify-center text-[var(--color-primary-text)] shrink-0">
              <FileText className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h2 id={titleId} className="text-sm sm:text-base font-bold text-[var(--color-text)] truncate">
                {locale === 'pl' ? 'Wzór cesji umowy najmu' : 'Bilingual Cesja Agreement'}
              </h2>
              <Badge tone="success">Review before signing</Badge>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Printer className="w-3.5 h-3.5" />}
              onClick={handlePrint}
            >
              <span className="hidden sm:inline">PDF / Print</span>
              <span className="sm:hidden">Print</span>
            </Button>

            <Button
              variant="secondary"
              size="sm"
              leadingIcon={copied ? <Check className="w-3.5 h-3.5 text-[var(--color-success)]" /> : <Copy className="w-3.5 h-3.5" />}
              onClick={handleCopyText}
            >
              {copied ? 'Copied' : 'Copy'}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              leadingIcon={downloadSuccess ? <Check className="w-3.5 h-3.5 text-[var(--color-success)]" /> : <Download className="w-3.5 h-3.5" />}
              onClick={handleDownload}
            >
              Text
            </Button>

            <IconButton label={locale === 'pl' ? 'Zamknij' : 'Close'} onClick={onClose} size="md">
              <X className="w-4 h-4" />
            </IconButton>
          </div>
        </div>

        <div className="px-4 sm:px-6 py-2.5 bg-[var(--color-bg-subtle)] border-b border-[var(--color-border)]">
          <Tabs
            idPrefix="cesja-modal"
            ariaLabel={locale === 'pl' ? 'Tryb dokumentu' : 'Document view'}
            value={activeTab}
            onChange={(value) => setActiveTab(value as 'bilingual' | 'fields')}
            items={[
              {
                id: 'bilingual',
                label: locale === 'pl' ? 'Podgląd polsko-angielski' : 'Bilingual Contract Document',
              },
              {
                id: 'fields',
                label: locale === 'pl' ? 'Edytuj dane stron i IBAN' : 'Edit Parties & Bank IBAN',
              },
            ]}
          />
        </div>

        <div className="p-4 sm:p-6 md:p-8 overflow-y-auto overscroll-contain flex-1">
          <TabPanel
            id="cesja-modal-panel-fields"
            labelledBy="cesja-modal-tab-fields"
            hidden={activeTab !== 'fields'}
          >
            <div className="space-y-4 max-w-2xl mx-auto">
              <Surface tone="subtle" padding="md" className="space-y-3">
                <div className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
                  Agreement dates
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Original lease date" htmlFor="cesja-original-lease-date">
                    <Input
                      id="cesja-original-lease-date"
                      type="date"
                      value={data.originalLeaseDate}
                      onChange={(event) => {
                        const originalLeaseDate = event.target.value;
                        setData({
                          ...data,
                          originalLeaseDate,
                          ...(data.effectiveDate < originalLeaseDate
                            ? { effectiveDate: '', inspectionProtocolDate: '' }
                            : {}),
                        });
                      }}
                    />
                  </FormField>
                  <FormField label="Takeover effective date" htmlFor="cesja-effective-date">
                    <Input
                      id="cesja-effective-date"
                      type="date"
                      min={data.originalLeaseDate || undefined}
                      value={data.effectiveDate}
                      onChange={(event) =>
                        setData({
                          ...data,
                          effectiveDate: event.target.value,
                          inspectionProtocolDate: event.target.value,
                        })
                      }
                    />
                  </FormField>
                </div>
              </Surface>

              <Surface tone="subtle" padding="md" className="space-y-3">
                <div className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
                  Wynajmujący (Landlord)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Full Legal Name" htmlFor="cesja-landlord-name">
                    <Input
                      id="cesja-landlord-name"
                      type="text"
                      value={data.landlordName}
                      onChange={(e) => setData({ ...data, landlordName: e.target.value })}
                      placeholder="e.g. Marek Wiśniewski"
                    />
                  </FormField>
                  <FormField label="PESEL / ID Number" htmlFor="cesja-landlord-id">
                    <Input
                      id="cesja-landlord-id"
                      type="text"
                      value={data.landlordId}
                      onChange={(e) => setData({ ...data, landlordId: e.target.value })}
                      placeholder="e.g. PESEL: 78041209871 / ID: ABE 129841"
                    />
                  </FormField>
                </div>
              </Surface>

              <Surface tone="subtle" padding="md" className="space-y-3">
                <div className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
                  Cedent (Outgoing Tenant) & Bank Details
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Tenant Name" htmlFor="cesja-departing-name">
                    <Input
                      id="cesja-departing-name"
                      type="text"
                      value={data.departingName}
                      onChange={(e) => setData({ ...data, departingName: e.target.value })}
                      placeholder="e.g. Piotr Kamiński"
                    />
                  </FormField>
                  <FormField label="Passport / ID" htmlFor="cesja-departing-passport">
                    <Input
                      id="cesja-departing-passport"
                      type="text"
                      value={data.departingPassport}
                      onChange={(e) => setData({ ...data, departingPassport: e.target.value })}
                      placeholder="e.g. Passport: YA8921041 (Italy)"
                    />
                  </FormField>
                  <div className="sm:col-span-2">
                    <FormField label="Bank IBAN (Receiving Deposit Transfer)" htmlFor="cesja-departing-iban">
                      <Input
                        id="cesja-departing-iban"
                        type="text"
                        value={data.departingIban}
                        onChange={(e) => setData({ ...data, departingIban: e.target.value })}
                        placeholder="e.g. PL 42 1050 1445 1000 0098 7654 3210"
                        className="font-mono"
                      />
                    </FormField>
                  </div>
                </div>
              </Surface>

              <Surface tone="subtle" padding="md" className="space-y-3">
                <div className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider">
                  Cesjonariusz (Replacement Tenant)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Incoming Tenant Name" htmlFor="cesja-incoming-name">
                    <Input
                      id="cesja-incoming-name"
                      type="text"
                      value={data.incomingName}
                      onChange={(e) => setData({ ...data, incomingName: e.target.value })}
                      placeholder="e.g. Alexander Novak"
                    />
                  </FormField>
                  <FormField label="Passport / Student ID" htmlFor="cesja-incoming-passport">
                    <Input
                      id="cesja-incoming-passport"
                      type="text"
                      value={data.incomingPassport}
                      onChange={(e) => setData({ ...data, incomingPassport: e.target.value })}
                      placeholder="e.g. Passport: C90481249 (Germany)"
                    />
                  </FormField>
                </div>
              </Surface>

              <Button variant="primary" fullWidth onClick={() => setActiveTab('bilingual')}>
                {locale === 'pl' ? 'Zobacz zaktualizowany dokument' : 'Update contract preview'}
              </Button>
            </div>
          </TabPanel>

          <TabPanel
            id="cesja-modal-panel-bilingual"
            labelledBy="cesja-modal-tab-bilingual"
            hidden={activeTab !== 'bilingual'}
          >
            <Surface
              id="cesja-print-area"
              tone="subtle"
              padding="lg"
              className="text-xs md:text-sm leading-relaxed space-y-5"
            >
              <div className="text-center pb-4 border-b border-[var(--color-border)] space-y-1">
                <div className="text-xs font-mono tracking-wider text-[var(--color-text-muted)] uppercase">
                  USTAWA Z DNIA 23 KWIETNIA 1964 R. KODEKS CYWILNY (ART. 509 &amp; 519 KC)
                </div>
                <h3 className="text-base md:text-lg font-bold text-[var(--color-text)]">
                  POROZUMIENIE O CESJI PRAW I OBOWIĄZKÓW Z UMOWY NAJMU
                </h3>
                <p className="text-xs text-[var(--color-text-muted)] italic">
                  AGREEMENT ON THE ASSIGNMENT OF RIGHTS AND OBLIGATIONS UNDER LEASE AGREEMENT
                </p>
                <div className="text-xs font-mono text-[var(--color-primary-text)] pt-1">
                  Document Ref: {data.contractNumber}
                </div>
              </div>

              <div className="space-y-2 text-xs">
                <Surface padding="sm">
                  <strong>1. WYNAJMUJĄCY / LANDLORD:</strong>{' '}
                  {data.landlordName || '[Imię i nazwisko właściciela / Landlord Name]'},{' '}
                  {data.landlordId || '[PESEL / ID]'}, adres: {data.landlordAddress || '[Adres lokalu / Address]'}
                </Surface>
                <Surface padding="sm">
                  <strong>2. CEDENT / OUTGOING TENANT:</strong>{' '}
                  {data.departingName || '[Dotychczasowy najemca / Outgoing Tenant]'},{' '}
                  {data.departingPassport || '[Dokument tożsamości / Passport/ID]'}. Rachunek bankowy / IBAN:{' '}
                  <code className="font-mono text-[var(--color-success)]">
                    {data.departingIban || '[Numer konta do zwrotu kaucji / Bank IBAN]'}
                  </code>
                </Surface>
                <Surface padding="sm">
                  <strong>3. CESJONARIUSZ / INCOMING TENANT:</strong>{' '}
                  {data.incomingName || '[Nowy najemca / Incoming Tenant]'},{' '}
                  {data.incomingPassport || '[Paszport/ID / Student ID]'},{' '}
                  {data.incomingAffiliation || '[Uczelnia / Status]'}
                </Surface>
              </div>

              <div className="space-y-3 pt-2 text-xs">
                <Surface padding="sm" className="space-y-1.5">
                  <div className="font-bold text-[var(--color-text)]">§ 1 Przedmiot umowy / Subject of the Assignment</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[var(--color-text-muted)]">
                    <p>
                      <strong>[PL]</strong> Na podstawie art. 509 i art. 519 Kodeksu Cywilnego, Cedent – za uprzednią
                      zgodą Wynajmującego – przenosi na Cesjonariusza ogół praw i obowiązków wynikających z Umowy Najmu z
                      dnia {data.originalLeaseDate || '[data umowy]'}, dotyczącej lokalu położonego przy:{' '}
                      {data.propertyAddress}.
                    </p>
                    <p className="italic">
                      <strong>[EN]</strong> Pursuant to Articles 509 and 519 of the Polish Civil Code, the Assignor, with
                      the prior express consent of the Landlord, hereby assigns to the Assignee all rights and obligations
                      arising from the Lease Agreement dated {data.originalLeaseDate || '[original lease date]'} for
                      premises at: {data.propertyAddress}.
                    </p>
                  </div>
                </Surface>

                <Surface padding="sm" className="space-y-1.5">
                  <div className="font-bold text-[var(--color-text)]">§ 2 Data przejęcia / Effective Date</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[var(--color-text-muted)]">
                    <p>
                      <strong>[PL]</strong> Przejęcie lokalu i praw następuje z dniem {data.effectiveDate}. Od tej daty
                      Cesjonariusz zobowiązany jest do regularnego uiszczania czynszu w kwocie {data.monthlyRentPLN} PLN.
                    </p>
                    <p className="italic">
                      <strong>[EN]</strong> The assumption of rights and obligations takes legal effect on{' '}
                      {data.effectiveDate}. Starting from this date, the Assignee is obligated to make rental payments of
                      PLN {data.monthlyRentPLN}.
                    </p>
                  </div>
                </Surface>

                <Surface padding="sm" className="space-y-1.5">
                  <div className="font-bold text-[var(--color-text)]">§ 3 Rozliczenie kaucji / P2P Deposit Clearing</div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-[var(--color-text-muted)]">
                    <p>
                      <strong>[PL]</strong> Kaucja w wysokości {data.depositPLN} PLN zostaje rozliczona bezpośrednio:
                      Cesjonariusz zwraca Cedentowi kwotę {data.depositPLN} PLN na wskazany rachunek bankowy.
                      Wynajmujący przypisuje zatrzymaną kaucję na zabezpieczenie roszczeń Cesjonariusza.
                    </p>
                    <p className="italic">
                      <strong>[EN]</strong> The security deposit of PLN {data.depositPLN} is settled directly: Assignee
                      pays PLN {data.depositPLN} directly to Assignor&apos;s IBAN. The Landlord confirms the held deposit
                      henceforth secures the Assignee&apos;s lease obligations.
                    </p>
                  </div>
                </Surface>
              </div>

              <div className="pt-6 border-t border-[var(--color-border)] grid grid-cols-1 sm:grid-cols-3 gap-4 text-center text-xs">
                <div className="space-y-6">
                  <div className="border-b border-dashed border-[var(--color-border-strong)] pb-1 text-xs text-[var(--color-text-muted)]">
                    Cedent (Assignor)
                  </div>
                  <span className="font-medium text-[var(--color-text)] block">{data.departingName}</span>
                </div>
                <div className="space-y-6">
                  <div className="border-b border-dashed border-[var(--color-border-strong)] pb-1 text-xs text-[var(--color-text-muted)]">
                    Cesjonariusz (Assignee)
                  </div>
                  <span className="font-medium text-[var(--color-text)] block">{data.incomingName}</span>
                </div>
                <div className="space-y-6">
                  <div className="border-b border-dashed border-[var(--color-border-strong)] pb-1 text-xs text-[var(--color-text-muted)]">
                    Wynajmujący (Landlord)
                  </div>
                  <span className="font-medium text-[var(--color-text)] block">{data.landlordName}</span>
                </div>
              </div>
            </Surface>
          </TabPanel>
        </div>

        <div className="px-4 sm:px-6 py-3 bg-[var(--color-surface)] border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]">
          <div className="flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-[var(--color-primary)] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>Enforceable under Polish Civil Code. Relok8 provides tools, not legal counsel.</span>
          </div>
          <span className="font-mono">v1.1</span>
        </div>
      </section>
    </div>
  );
};
