// Keep in sync with server/config/constants.js
export const CATEGORIES = ['Plumbing', 'Electrician', 'AC Repair', 'Home Cleaning', 'Doctor Visit', 'Lab Tests', 'Nursing Care', 'Physiotherapy'];
export const AREAS = ['Gulshan-e-Iqbal', 'Gulistan-e-Jauhar', 'DHA', 'Clifton', 'North Nazimabad', 'Nazimabad', 'PECHS', 'Saddar', 'Korangi', 'Malir', 'Bahadurabad', 'FB Area'];
export const STATUSES = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];
export const FLOW = {
  Requested: ['Accepted', 'Cancelled'],
  Accepted: ['On the way', 'Cancelled'],
  'On the way': ['In Progress', 'Cancelled'],
  'In Progress': ['Completed'],
  Completed: [],
  Cancelled: [],
};
// Label for the provider's primary button at each step
export const NEXT_STEP = {
  Requested: { to: 'Accepted', label: 'Accept job' },
  Accepted: { to: 'On the way', label: "I'm on the way" },
  'On the way': { to: 'In Progress', label: 'Start work' },
  'In Progress': { to: 'Completed', label: 'Mark completed' },
};
export const homeFor = (role) => (role === 'admin' ? '/admin' : role === 'provider' ? '/provider' : '/dashboard');
