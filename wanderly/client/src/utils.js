export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
export const errMsg = (err) =>
  err?.response?.data?.message || err?.message || 'Something went wrong';
export const CATEGORIES = ['beach', 'mountain', 'city', 'heritage', 'adventure', 'wildlife', 'wellness'];

// Cover colours per category (used when a destination has no image URL)
export const COVER = {
  beach: ['#0b7285', '#f4a62a'],
  mountain: ['#1b3a57', '#7fb7d9'],
  city: ['#3b2f63', '#e2573b'],
  heritage: ['#7a3b2e', '#f1c27d'],
  adventure: ['#16423c', '#e2a336'],
  wildlife: ['#26452a', '#c9b458'],
  wellness: ['#2f6f62', '#bfe3c6'],
};

export const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
