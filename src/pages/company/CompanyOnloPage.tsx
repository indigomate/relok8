import React from 'react';
import { ArrowRight, BookOpenCheck, ClipboardList, FilePenLine, Globe2, LockKeyhole, UserCheck } from 'lucide-react';
import {
  CorporateFeatures,
  CorporateHero,
  CorporateNext,
  CorporatePage,
  CorporateSection,
  CorporateStatus,
  tr,
  type CompanyLocale,
} from '../../components/company/CompanyPageSystem';
import { OnloWorkflowDemo } from '../../components/company/CompanyProductDemos';

type CompanyOnloPageProps = {
  locale: CompanyLocale;
  onOpenOnlo?: () => void;
};

export const CompanyOnloPage: React.FC<CompanyOnloPageProps> = ({ locale, onOpenOnlo = () => {} }) => {
  const t = (en: string, pl: string) => tr(locale, en, pl);

  return (
    <CorporatePage name="onlo">
      <CorporateHero
        route="company-onlo"
        locale={locale}
        kicker="Onlo AI"
        status="partial"
        title={t('Intelligence for', 'Inteligencja dla')}
        highlight={t('the way you rent.', 'Twojego najmu.')}
        description={t(
          'Context-aware housing assistance that makes renting easier to understand, from finding a home to coordinating the everyday work of a tenancy.',
          'Kontekstowa pomoc mieszkaniowa ułatwiająca zrozumienie najmu — od poszukiwania lokalu po codzienną koordynację.',
        )}
        visual={<OnloWorkflowDemo locale={locale} />}
        actions={
          <button
            type="button"
            onClick={onOpenOnlo}
            aria-haspopup="dialog"
            className="r8-corp-link r8-corp-link--primary"
          >
            {t('Chat with Onlo', 'Porozmawiaj z Onlo')}
            <span className="r8-corp-link-icon">
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </button>
        }
      />
      <CorporateSection
        id="onlo-capabilities"
        title={t('More context. Less friction.', 'Więcej kontekstu. Mniej trudności.')}
        description={t(
          'Onlo uses relevant information and curated guidance to assist, not to replace the people responsible for a housing decision.',
          'Onlo wykorzystuje istotne informacje i opracowane wskazówki, aby pomagać, a nie zastępować osoby odpowiedzialne za decyzje.',
        )}
      >
        <CorporateFeatures
          features={[
            {
              icon: BookOpenCheck,
              title: t('Housing guidance', 'Wskazówki mieszkaniowe'),
              description: t(
                'Ask questions about marketplace discovery and the rental experience in Poland.',
                'Zadawaj pytania o poszukiwanie lokalu i doświadczenie najmu w Polsce.',
              ),
            },
            {
              icon: ClipboardList,
              title: t('Listing context', 'Kontekst ogłoszenia'),
              description: t(
                'Explore listing-specific facts instead of treating every property as interchangeable.',
                'Poznawaj fakty dotyczące konkretnego ogłoszenia.',
              ),
            },
            {
              icon: Globe2,
              title: t('Bilingual assistance', 'Dwujęzyczna pomoc'),
              description: t(
                'Reduce language friction through Polish and English guidance.',
                'Ogranicz bariery językowe dzięki pomocy po polsku i angielsku.',
              ),
            },
            {
              icon: FilePenLine,
              title: t('Editable drafts', 'Edytowalne szkice'),
              description: t(
                'Prepare messages for human review and editing before sending.',
                'Przygotuj wiadomości do sprawdzenia i edycji.',
              ),
            },
            {
              icon: LockKeyhole,
              title: t('Scoped information', 'Ograniczony dostęp'),
              description: t(
                'Respect listing and tenancy boundaries; do not grant rights through a conversation.',
                'Szanuj zakres ogłoszenia i najmu; rozmowa nie nadaje uprawnień.',
              ),
            },
            {
              icon: UserCheck,
              title: t('Human control', 'Kontrola człowieka'),
              description: t(
                'Review advice and authorize decisions yourself. AI output can be inaccurate and is not legal advice.',
                'Sprawdzaj wskazówki i samodzielnie zatwierdzaj decyzje. AI może się mylić i nie stanowi porady prawnej.',
              ),
            },
          ]}
        />
      </CorporateSection>
      <CorporateSection
        id="onlo-status"
        tone="soft"
        title={t('Assistance today. Supervised workflows next.', 'Pomoc dziś. Nadzorowane procesy w przyszłości.')}
      >
        <CorporateStatus
          locale={locale}
          status="partial"
          available={t(
            'Global Q&A, listing-scoped analysis and supervised editable drafts use Gemini and curated knowledge retrieval.',
            'Ogólne pytania, analiza ogłoszeń i nadzorowane szkice wykorzystują Gemini i przygotowaną bazę wiedzy.',
          )}
          next={t(
            'Deeper operational workflows are in development. The assistant does not independently approve tenancy decisions or send messages in the illustrative scenarios.',
            'Rozbudowane procesy operacyjne są w trakcie rozwoju. W przykładach asystent nie zatwierdza samodzielnie decyzji ani nie wysyła wiadomości.',
          )}
        />
      </CorporateSection>
      <CorporateNext
        locale={locale}
        title={t('Make intelligence part of everyday tenancy.', 'Włącz inteligencję w codzienny najem.')}
        link={{ path: '/platform/tenant-os', label: 'Tenant OS' }}
        secondary={{ path: '/platform', label: t('Explore the platform', 'Poznaj platformę') }}
      />
    </CorporatePage>
  );
};
