// Leon Song
function ticketHeaders() {
  const ticket = localStorage.getItem('ticket');
  return ticket ? { Authorization: 'Bearer ' + ticket } : {};
}

function checkResponse(response) {
  if (!response.ok) {
    const error = new Error(response.status === 404 ? 'Note not found.' : 'Request failed. Please try again.');
    error.status = response.status;
    throw error;
  }
}

export async function fetchPdf(id, signal) {
  const response = await fetch('/api/notes/' + encodeURIComponent(id) + '/pdf', { headers: ticketHeaders(), cache: 'no-store', signal });
  checkResponse(response);
  if (!response.headers.get('content-type')?.includes('application/pdf')) throw new Error('PDF unavailable.');
  return response.blob();
}

async function request(path, method = 'GET', body) {
  const response = await fetch('/api/notes' + path, {
    method,
    credentials: 'same-origin',
    headers: { ...ticketHeaders(), Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }) },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  checkResponse(response);
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The notes service is unavailable.');
  }
  return response.json();
}

const pathFor = id => '/' + encodeURIComponent(id);
const live = {
  list: () => request(''),
  get: id => request(pathFor(id)),
  remove: id => request(pathFor(id), 'DELETE'),
  react: (id, field, enabled) => request(pathFor(id) + '/' + field, enabled ? 'PUT' : 'DELETE'),
  comment: (id, text) => request(pathFor(id) + '/comments', 'POST', { text }),
};

export const preview = import.meta.env.DEV && import.meta.env.MODE === 'notes-preview';
export const notesApi = preview ? (await import('../../fixtures/notes/preview.js')).default : live;
