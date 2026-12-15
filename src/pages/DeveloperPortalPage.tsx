import React, { useEffect, useMemo, useState } from 'react';
import { useConvexAuth, useMutation } from 'convex/react';
import {
  KeyRound,
  Webhook,
  CheckCircle2,
  Copy,
  Trash2,
  Send,
  FileCode2,
  Lock,
  Activity,
} from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { isMissingConvexFunctionError, useOptionalConvexQuery } from '../lib/convex/useOptionalQuery';
import { SupportedLocale } from '../utils/formatters';
import { convexHttpApiOrigin } from '../utils/domains';
import {
  Badge,
  Button,
  Checkbox,
  EmptyState,
  FormField,
  Input,
  LoadingState,
  Select,
  StatusMessage,
  Surface,
  Table,
  WorkspaceLayout,
} from '../components/ui';

const ALL_SCOPES = ['listings:read', 'properties:read', 'tenancies:read', 'webhooks:write'] as const;
const ALL_EVENTS = [
  'listing.published',
  'listing.paused',
  'takeover.requested',
  'takeover.approved',
  'tenancy.transferred',
  'maintenance.created',
] as const;

export function DeveloperPortalPage({
  locale = 'en',
  onRequireLogin,
}: {
  locale?: SupportedLocale;
  onRequireLogin: () => void;
}) {
  const pl = locale === 'pl';
  const lang: 'en' | 'pl' = pl ? 'pl' : 'en';
  const say = (en: string, po: string) => (pl ? po : en);
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const apiOrigin = useMemo(() => convexHttpApiOrigin(), []);

  const developerApi = (api as any).developer;
  const apiKeysQuery = useOptionalConvexQuery<any[]>(
    developerApi?.listApiKeys,
    isAuthenticated && developerApi?.listApiKeys ? {} : 'skip',
  );
  const webhookQuery = useOptionalConvexQuery<{ endpoints: any[]; recentDeliveries: any[] }>(
    developerApi?.listWebhookEndpoints,
    isAuthenticated && developerApi?.listWebhookEndpoints ? {} : 'skip',
  );
  const apiKeys = apiKeysQuery.data;
  const webhookData = webhookQuery.data;
  const developerBackendPending = apiKeysQuery.isMissingFunction || webhookQuery.isMissingFunction;

  const createApiKey = useMutation(developerApi.createApiKey);
  const revokeApiKey = useMutation(developerApi.revokeApiKey);
  const createWebhookEndpoint = useMutation(developerApi.createWebhookEndpoint);
  const revokeWebhookEndpoint = useMutation(developerApi.revokeWebhookEndpoint);
  const queueTestWebhookDelivery = useMutation(developerApi.queueTestWebhookDelivery);

  const [healthStatus, setHealthStatus] = useState<'checking' | 'ok' | 'degraded'>('checking');
  const [healthPayload, setHealthPayload] = useState<string>('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // API key form
  const [keyName, setKeyName] = useState('');
  const [keyEnv, setKeyEnv] = useState<'sandbox' | 'live'>('sandbox');
  const [selectedScopes, setSelectedScopes] = useState<string[]>(['listings:read', 'properties:read']);
  const [revealedKeySecret, setRevealedKeySecret] = useState<string | null>(null);

  // Webhook form
  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookDesc, setWebhookDesc] = useState('');
  const [selectedEvents, setSelectedEvents] = useState<string[]>(['listing.published', 'tenancy.transferred']);
  const [revealedWebhookSecret, setRevealedWebhookSecret] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${apiOrigin}/api/v1/health`)
      .then(async (res) => {
        const text = await res.text();
        if (!active) return;
        setHealthStatus(res.ok ? 'ok' : 'degraded');
        setHealthPayload(text);
      })
      .catch(() => {
        if (!active) return;
        setHealthStatus('degraded');
      });
    return () => {
      active = false;
    };
  }, [apiOrigin]);

  const toggleScope = (scope: string) => {
    setSelectedScopes((prev) =>
      prev.includes(scope) ? prev.filter((item) => item !== scope) : [...prev, scope],
    );
  };

  const toggleEvent = (evt: string) => {
    setSelectedEvents((prev) =>
      prev.includes(evt) ? prev.filter((item) => item !== evt) : [...prev, evt],
    );
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setRevealedKeySecret(null);
    try {
      const created = await createApiKey({
        name: keyName,
        environment: keyEnv,
        scopes: selectedScopes,
      });
      setRevealedKeySecret(created.secret);
      setKeyName('');
      setFeedback({
        kind: 'ok',
        text: say('API key provisioned. Copy the secret now — it will not be shown again.', 'Klucz API utworzony. Skopiuj sekret teraz — nie będzie wyświetlony ponownie.'),
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: isMissingConvexFunctionError(err)
          ? say('Deploy Convex functions (`npx convex deploy`) to provision API keys on this backend.', 'Wdróż funkcje Convex (`npx convex deploy`), aby tworzyć klucze API.')
          : err instanceof Error ? err.message : String(err),
      });
    }
  };

  const handleCreateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setRevealedWebhookSecret(null);
    try {
      const created = await createWebhookEndpoint({
        url: webhookUrl,
        ...(webhookDesc.trim() ? { description: webhookDesc.trim() } : {}),
        events: selectedEvents,
      });
      setRevealedWebhookSecret(created.signingSecret);
      setWebhookUrl('');
      setWebhookDesc('');
      setFeedback({
        kind: 'ok',
        text: say('HTTPS webhook endpoint registered with HMAC-SHA256 signing.', 'Endpoint webhook HTTPS zarejestrowany z podpisem HMAC-SHA256.'),
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: isMissingConvexFunctionError(err)
          ? say('Deploy Convex functions (`npx convex deploy`) to register webhook endpoints on this backend.', 'Wdróż funkcje Convex (`npx convex deploy`), aby rejestrować webhooki.')
          : err instanceof Error ? err.message : String(err),
      });
    }
  };

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback({ kind: 'ok', text: say('Copied to clipboard.', 'Skopiowano do schowka.') });
    } catch {
      setFeedback({ kind: 'err', text: say('Clipboard unavailable.', 'Schowek niedostępny.') });
    }
  };

  const endpoints = [
    { method: 'GET', path: '/api/v1/health', auth: say('Public', 'Publiczny'), desc: say('Platform health, three-domain map, and release status', 'Status platformy i mapa trzech domen') },
    { method: 'GET', path: '/api/v1/openapi.json', auth: say('Public', 'Publiczny'), desc: say('Machine-readable OpenAPI 3.1 specification', 'Specyfikacja OpenAPI 3.1') },
    { method: 'GET', path: '/api/v1/listings', auth: say('Public', 'Publiczny'), desc: say('Redacted public housing catalog (?city=Lublin&limit=25)', 'Publiczny katalog ogłoszeń bez PII') },
    { method: 'GET', path: '/api/v1/properties', auth: 'Bearer listings / properties:read', desc: say('Scoped authorized Property DNA records for API key owner', 'Rekordy Property DNA dla właściciela klucza') },
  ];

  return (
    <WorkspaceLayout
      domain="tech"
      locale={lang}
      sectionLabel={say('Developer & Partner Ecosystem', 'Ekosystem deweloperski i partnerski')}
      title={say('Relok8 Technology Ecosystem', 'Ekosystem technologiczny Relok8')}
      description={say(
        'Public OpenAPI 3.1 endpoints, Bearer API credentials with SHA-256 hash storage, and HMAC-SHA256 signed webhooks synced directly to Property DNA.',
        'Publiczne punkty końcowe OpenAPI 3.1, klucze Bearer przechowywane jako hash SHA-256 oraz webhooki podpisane HMAC-SHA256 zsynchronizowane z Property DNA.',
      )}
      headerFooter={
        <div className="space-y-4 pt-2 border-t border-[var(--color-border)]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Surface as="div" tone="subtle" padding="sm" className="space-y-1">
              <div className="text-xs font-bold text-[var(--color-text)]">relok8.online</div>
              <p className="text-xs text-[var(--color-text-muted)]">
                {say('Public discovery marketplace, SEO city pages & lease intake.', 'Publiczny marketplace, strony SEO i przyjmowanie zgłoszeń.')}
              </p>
            </Surface>
            <Surface as="div" tone="subtle" padding="sm" className="space-y-1">
              <div className="text-xs font-bold text-[var(--color-text)]">relok8.io</div>
              <p className="text-xs text-[var(--color-text-muted)]">
                {say('Unified Tenant & Landlord OS backed by Property DNA.', 'Zintegrowany system operacyjny dla najemców i właścicieli.')}
              </p>
            </Surface>
            <Surface as="div" tone="subtle" padding="sm" className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--color-text)]">relok8.tech · API v1</span>
                <Badge
                  tone={healthStatus === 'ok' ? 'success' : healthStatus === 'checking' ? 'neutral' : 'warning'}
                  icon={<Activity className="h-3 w-3" />}
                >
                  {healthStatus === 'ok' ? 'operational' : healthStatus}
                </Badge>
              </div>
              <p className="text-xs font-mono text-[var(--color-text-muted)] truncate">{apiOrigin}/api/v1</p>
            </Surface>
          </div>

          {feedback && (
            <StatusMessage tone={feedback.kind === 'ok' ? 'success' : 'error'}>
              {feedback.text}
            </StatusMessage>
          )}
        </div>
      }
    >
      {/* API Endpoints Reference & Integration Code */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Surface padding="md" className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileCode2 size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[var(--color-text)]">
                {say('REST API v1 & OpenAPI 3.1', 'REST API v1 i OpenAPI 3.1')}
              </h2>
            </div>
            <a
              href={`${apiOrigin}/api/v1/openapi.json`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center text-xs font-semibold text-[var(--color-primary-text)] hover:underline"
            >
              openapi.json
            </a>
          </div>

          <Table
            caption={say('REST API v1 endpoints', 'Punkty końcowe REST API v1')}
            rowKey={(ep) => ep.path}
            rows={endpoints}
            columns={[
              {
                key: 'endpoint',
                header: say('Endpoint', 'Endpoint'),
                render: (ep) => (
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="success" className="font-mono">
                        {ep.method}
                      </Badge>
                      <code className="font-mono text-xs font-semibold text-[var(--color-text)]">{ep.path}</code>
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)]">{ep.desc}</p>
                  </div>
                ),
              },
              {
                key: 'auth',
                header: say('Auth', 'Autoryzacja'),
                render: (ep) => <Badge tone="neutral">{ep.auth}</Badge>,
              },
            ]}
          />
        </Surface>

        <Surface tone="dark" padding="md" className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">
              {say('Quickstart & Signature Verification', 'Szybki start i weryfikacja podpisu')}
            </h2>
            {healthPayload && (
              <Badge tone="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />} className="font-mono">
                200 OK
              </Badge>
            )}
          </div>
          <pre className="text-xs font-mono leading-relaxed overflow-x-auto text-slate-100 bg-slate-950/80 rounded-[var(--radius-control)] p-4 border border-slate-800">{`# 1. Public catalog (relok8.online + relok8.tech)
curl "${apiOrigin}/api/v1/listings?city=Lublin&limit=10"

# 2. Authenticated Property DNA portfolio
curl -H "Authorization: Bearer r8_test_your_secret_key" \\
  "${apiOrigin}/api/v1/properties"

# 3. Verify webhook X-Relok8-Signature (HMAC-SHA256)
# signatureHeader = "sha256=" + hmacSha256Hex(signingSecretHash, rawBody)`}</pre>
        </Surface>
      </div>

      {/* Authenticated Credential & Webhook Consoles */}
      {!isAuthLoading && !isAuthenticated ? (
        <Surface padding="lg">
          <EmptyState
            icon={<Lock className="h-8 w-8 text-[var(--color-primary)]" />}
            title={say('Sign in to manage API keys and webhooks', 'Zaloguj się, aby zarządzać kluczami API i webhookami')}
            description={say(
              'Generate sandbox or live Bearer credentials and subscribe HTTPS endpoints to Property DNA lifecycle events.',
              'Generuj klucze sandbox lub produkcyjne oraz subskrybuj zdarzenia Property DNA przez HTTPS.',
            )}
            action={
              <Button variant="primary" size="md" onClick={onRequireLogin}>
                {say('Sign in to Developer Console', 'Zaloguj się do Konsoli Dewelopera')}
              </Button>
            }
          />
        </Surface>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* API Keys */}
          <Surface padding="md" className="space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[var(--color-text)]">{say('API Keys', 'Klucze API')}</h2>
            </div>

            {revealedKeySecret && (
              <StatusMessage
                tone="success"
                title={say('Copy your new API secret now:', 'Skopiuj swój nowy sekret API teraz:')}
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    leadingIcon={<Copy className="h-3.5 w-3.5" />}
                    onClick={() => void copyText(revealedKeySecret)}
                  >
                    {say('Copy', 'Kopiuj')}
                  </Button>
                }
              >
                <code className="block truncate rounded-[var(--radius-sm)] bg-white px-2.5 py-1.5 text-xs font-mono text-[var(--color-text)] border border-[var(--color-success-border)]">
                  {revealedKeySecret}
                </code>
              </StatusMessage>
            )}

            <Surface as="div" tone="subtle" padding="md">
              <form onSubmit={handleCreateKey} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FormField
                    label={say('Key label', 'Nazwa klucza')}
                    htmlFor="dev-key-name"
                    required
                    className="sm:col-span-2"
                  >
                    <Input
                      id="dev-key-name"
                      type="text"
                      required
                      value={keyName}
                      onChange={(e) => setKeyName(e.target.value)}
                      placeholder={say('e.g. PMS Sync', 'np. PMS Sync')}
                    />
                  </FormField>
                  <FormField label={say('Environment', 'Środowisko')} htmlFor="dev-key-env">
                    <Select
                      id="dev-key-env"
                      value={keyEnv}
                      onChange={(e) => setKeyEnv(e.target.value as 'sandbox' | 'live')}
                    >
                      <option value="sandbox">sandbox</option>
                      <option value="live">live</option>
                    </Select>
                  </FormField>
                </div>

                <fieldset className="space-y-2">
                  <legend className="text-xs font-semibold text-[var(--color-text)]">
                    {say('Token scopes', 'Uprawnienia klucza')}
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ALL_SCOPES.map((scope) => (
                      <Checkbox
                        key={scope}
                        id={`scope-${scope}`}
                        checked={selectedScopes.includes(scope)}
                        onChange={() => toggleScope(scope)}
                        label={<span className="font-mono text-xs">{scope}</span>}
                      />
                    ))}
                  </div>
                </fieldset>

                <Button type="submit" variant="primary" size="sm">
                  {say('Create API Key', 'Utwórz klucz API')}
                </Button>
              </form>
            </Surface>

            <div className="space-y-2.5">
              {developerBackendPending ? (
                <StatusMessage tone="warning">
                  {say(
                    'Deploy updated Convex functions (`npx convex deploy`) to activate live API key storage on this database.',
                    'Wdróż zaktualizowane funkcje Convex (`npx convex deploy`), aby aktywować klucze API.',
                  )}
                </StatusMessage>
              ) : apiKeys === undefined ? (
                <LoadingState compact label={say('Loading keys…', 'Ładowanie kluczy…')} />
              ) : apiKeys.length === 0 ? (
                <EmptyState
                  compact
                  title={say('No API keys created yet', 'Brak utworzonych kluczy API')}
                  description={say('Create a scoped key above to query Property DNA endpoints.', 'Utwórz klucz powyżej, aby korzystać z API.')}
                />
              ) : (
                apiKeys.map((key) => (
                  <Surface
                    key={key._id}
                    as="article"
                    padding="sm"
                    className="flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[var(--color-text)]">{key.name}</span>
                        <Badge tone="neutral" className="font-mono uppercase">
                          {key.environment}
                        </Badge>
                        <Badge tone={key.status === 'active' ? 'success' : 'neutral'} dot>
                          {key.status}
                        </Badge>
                      </div>
                      <p className="text-xs font-mono text-[var(--color-text-muted)] break-all">
                        {key.keyPrefix}•••••••• · {key.scopes.join(', ')}
                      </p>
                    </div>
                    {key.status === 'active' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        leadingIcon={<Trash2 className="h-3.5 w-3.5 text-[var(--color-danger)]" />}
                        className="border-[var(--color-danger-border)] text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)] shrink-0"
                        onClick={() =>
                          void revokeApiKey({ keyId: key._id }).catch((err) =>
                            setFeedback({ kind: 'err', text: String(err) }),
                          )
                        }
                      >
                        {say('Revoke', 'Unieważnij')}
                      </Button>
                    )}
                  </Surface>
                ))
              )}
            </div>
          </Surface>

          {/* Webhooks */}
          <Surface padding="md" className="space-y-4">
            <div className="flex items-center gap-2">
              <Webhook size={18} className="text-[var(--color-primary)]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[var(--color-text)]">{say('Webhooks', 'Webhooki')}</h2>
            </div>

            {revealedWebhookSecret && (
              <StatusMessage
                tone="success"
                title={say('Signing secret (saved as SHA-256 on server):', 'Sekret podpisu:')}
                action={
                  <Button
                    variant="primary"
                    size="sm"
                    leadingIcon={<Copy className="h-3.5 w-3.5" />}
                    onClick={() => void copyText(revealedWebhookSecret)}
                  >
                    {say('Copy', 'Kopiuj')}
                  </Button>
                }
              >
                <code className="block truncate rounded-[var(--radius-sm)] bg-white px-2.5 py-1.5 text-xs font-mono text-[var(--color-text)] border border-[var(--color-success-border)]">
                  {revealedWebhookSecret}
                </code>
              </StatusMessage>
            )}

            <Surface as="div" tone="subtle" padding="md">
              <form onSubmit={handleCreateWebhook} className="space-y-3">
                <FormField label={say('HTTPS endpoint URL', 'Adres URL webhooka HTTPS')} htmlFor="dev-webhook-url" required>
                  <Input
                    id="dev-webhook-url"
                    type="url"
                    required
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://partner.example.com/webhooks/relok8"
                  />
                </FormField>

                <FormField label={say('Endpoint description (optional)', 'Opis endpointu (opcjonalnie)')} htmlFor="dev-webhook-desc">
                  <Input
                    id="dev-webhook-desc"
                    type="text"
                    value={webhookDesc}
                    onChange={(e) => setWebhookDesc(e.target.value)}
                    placeholder={say('Production tenancy sync', 'Synchronizacja umów')}
                  />
                </FormField>

                <fieldset className="space-y-2">
                  <legend className="text-xs font-semibold text-[var(--color-text)]">
                    {say('Subscribed events', 'Subskrybowane zdarzenia')}
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ALL_EVENTS.map((evt) => (
                      <Checkbox
                        key={evt}
                        id={`evt-${evt}`}
                        checked={selectedEvents.includes(evt)}
                        onChange={() => toggleEvent(evt)}
                        label={<span className="font-mono text-xs">{evt}</span>}
                      />
                    ))}
                  </div>
                </fieldset>

                <Button type="submit" variant="primary" size="sm">
                  {say('Register Endpoint', 'Zarejestruj endpoint')}
                </Button>
              </form>
            </Surface>

            <div className="space-y-2.5">
              {developerBackendPending ? (
                <StatusMessage tone="warning">
                  {say(
                    'Deploy updated Convex functions (`npx convex deploy`) to activate webhook persistence on this database.',
                    'Wdróż zaktualizowane funkcje Convex (`npx convex deploy`), aby aktywować webhooki.',
                  )}
                </StatusMessage>
              ) : webhookData === undefined ? (
                <LoadingState compact label={say('Loading endpoints…', 'Ładowanie endpointów…')} />
              ) : webhookData.endpoints.length === 0 ? (
                <EmptyState
                  compact
                  title={say('No webhook endpoints configured yet', 'Brak skonfigurowanych webhooków')}
                  description={say('Register an HTTPS URL above to receive signed lifecycle notifications.', 'Zarejestruj adres HTTPS, aby otrzymywać zdarzenia.')}
                />
              ) : (
                webhookData.endpoints.map((ep) => (
                  <Surface key={ep._id} as="article" padding="sm" className="space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-mono text-xs font-semibold text-[var(--color-text)] truncate">{ep.url}</p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                          <Badge tone={ep.status === 'active' ? 'success' : 'neutral'} dot>
                            {ep.status}
                          </Badge>
                          <span className="font-mono">{ep.events.join(', ')}</span>
                        </div>
                      </div>
                      {ep.status === 'active' && (
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <Button
                            variant="tertiary"
                            size="sm"
                            leadingIcon={<Send className="h-3.5 w-3.5" />}
                            onClick={() =>
                              void queueTestWebhookDelivery({
                                endpointId: ep._id,
                                eventType: ep.events[0] || 'listing.published',
                              })
                                .then(() =>
                                  setFeedback({
                                    kind: 'ok',
                                    text: say('Signed test delivery queued.', 'Podpisana dostawa testowa zakolejkowana.'),
                                  }),
                                )
                                .catch((err) => setFeedback({ kind: 'err', text: String(err) }))
                            }
                          >
                            {say('Test', 'Testuj')}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            className="border-[var(--color-danger-border)] text-[var(--color-danger)] hover:bg-[var(--color-danger-bg)]"
                            onClick={() =>
                              void revokeWebhookEndpoint({ endpointId: ep._id }).catch((err) =>
                                setFeedback({ kind: 'err', text: String(err) }),
                              )
                            }
                          >
                            {say('Disable', 'Wyłącz')}
                          </Button>
                        </div>
                      )}
                    </div>
                  </Surface>
                ))
              )}

              {!!webhookData?.recentDeliveries?.length && (
                <div className="pt-3 border-t border-[var(--color-border)] space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                    {say('Recent Queued Deliveries', 'Ostatnie dostawy')}
                  </h3>
                  {webhookData.recentDeliveries.slice(0, 5).map((d) => (
                    <div
                      key={d._id}
                      className="rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-3 py-2 text-xs font-mono text-[var(--color-text)] flex items-center justify-between gap-2"
                    >
                      <span className="truncate">
                        {d.eventType} · {d.eventId}
                      </span>
                      <Badge tone="primary">{d.status}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Surface>
        </div>
      )}
    </WorkspaceLayout>
  );
}
