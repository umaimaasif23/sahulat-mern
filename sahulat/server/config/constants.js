const CATEGORIES = ['Plumbing', 'Electrician', 'AC Repair', 'Home Cleaning', 'Doctor Visit', 'Lab Tests', 'Nursing Care', 'Physiotherapy'];
const AREAS = ['Gulshan-e-Iqbal', 'Gulistan-e-Jauhar', 'DHA', 'Clifton', 'North Nazimabad', 'Nazimabad', 'PECHS', 'Saddar', 'Korangi', 'Malir', 'Bahadurabad', 'FB Area'];
const STATUSES = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];
// Allowed status transitions
const FLOW = {
  Requested: ['Accepted', 'Cancelled'],
  Accepted: ['On the way', 'Cancelled'],
  'On the way': ['In Progress', 'Cancelled'],
  'In Progress': ['Completed'],
  Completed: [],
  Cancelled: [],
};
const WELCOME_BONUS = 5000; // simulated wallet credit for new customers
module.exports = { CATEGORIES, AREAS, STATUSES, FLOW, WELCOME_BONUS };
