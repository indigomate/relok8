// Only the tenant and applicant share the enquiry. The landlord reviews the
// formal request in their own property conversation, never the enquiry history.
export function conversationPath(place: string, applicant: string, landlord: boolean, requestId: string) {
  return landlord
    ? '/messages?place=' + encodeURIComponent(place) + '&request=' + encodeURIComponent(requestId) + '&workspace=landlord'
    : '/messages?thread=' + encodeURIComponent(place + ':' + applicant);
}

// Existing rooms without a scope keep their original email key until the next message.
export function unreadEmailPrefix(thread: { _id: string; kind: string; data: { roomScopeId?: string } }) {
  const scope =
    thread.kind === 'room-thread' && thread.data.roomScopeId ? thread.data.roomScopeId : thread._id;
  return (
    'unread-message:' +
    String(scope)
      .replace(/[^A-Za-z0-9_.-]/g, '_')
      .slice(0, 180) +
    ':'
  );
}
