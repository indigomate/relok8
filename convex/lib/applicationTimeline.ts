export type ApplicationRole = 'applicant' | 'tenant' | 'landlord';
export type ApplicationNextAction =
  | 'connect_landlord' | 'review_request' | 'wait_for_landlord'
  | 'update_listing' | 'wait_for_listing'
  | 'confirm_terms' | 'wait_for_terms'
  | 'confirm_documents' | 'confirm_deposit' | 'confirm_keys'
  | 'wait_for_participants' | 'complete' | 'closed';

const steps = ['documents', 'deposit', 'keys'] as const;
const roles: ApplicationRole[] = ['applicant', 'tenant', 'landlord'];

export function applicationNextAction(
  application: { status: string; confirmations?: Record<string, Record<string, { confirmed?: boolean }>> },
  role: ApplicationRole,
  landlordConnected: boolean,
  listingRequestable: boolean,
  termsNeedReview = false,
): ApplicationNextAction {
  if (application.status === 'requested') {
    if (!landlordConnected) return role === 'tenant' ? 'connect_landlord' : 'wait_for_landlord';
    if (!listingRequestable) return role === 'tenant' ? 'update_listing' : 'wait_for_listing';
    if (termsNeedReview) return role === 'applicant' ? 'confirm_terms' : 'wait_for_terms';
    return role === 'landlord' ? 'review_request' : 'wait_for_landlord';
  }
  if (application.status === 'approved') {
    for (const step of steps) {
      if (roles.every(participant => application.confirmations?.[step]?.[participant]?.confirmed)) continue;
      if (application.confirmations?.[step]?.[role]?.confirmed) return 'wait_for_participants';
      return `confirm_${step}`;
    }
    return 'wait_for_participants';
  }
  return application.status === 'completed' ? 'complete' : 'closed';
}
