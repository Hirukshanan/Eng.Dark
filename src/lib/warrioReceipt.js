export const receiptFields = [
  ['name', 'Product name'],
  ['brand', 'Brand'],
  ['modelNumber', 'Model number'],
  ['serialNumber', 'Serial number'],
  ['purchaseDate', 'Purchase date'],
  ['warrantyMonths', 'Warranty months']
];

function validDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  if (year === 0 || (year === 1582 && month === 10 && day >= 5 && day <= 14)) return false;
  const leap = year % 4 === 0 && (year < 1582 || year % 100 !== 0 || year % 400 === 0);
  const monthLengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day >= 1 && day <= monthLengths[month - 1];
}

function validMonths(value) {
  return /^[+-]?[0-9]+$/.test(value) && Number(value) >= 1 && Number(value) <= 120;
}

export function receiptDraft(text) {
  const fields = text.split(/\r\n|\n|\r/).flatMap(line => {
    const separator = line.indexOf(':');
    const value = line.slice(separator + 1).trim();
    return separator >= 0 && value ? [[line.slice(0, separator).trim().toLowerCase(), value]] : [];
  });
  const values = (...labels) => fields.filter(([label]) => labels.includes(label)).map(([, value]) => value);
  const unique = items => {
    const distinct = [...new Set(items)];
    return distinct.length === 1 ? distinct[0] : '';
  };
  const field = (...labels) => unique(values(...labels));
  const names = values('product', 'product name', 'item');
  const singleProduct = names.length <= 1;
  const date = field('purchase date', 'date');
  const months = singleProduct ? unique([
    ...values('warranty months', 'warranty duration in months'),
    ...values('warranty').flatMap(value => /^([0-9]+)\s*months?$/i.exec(value)?.[1] ?? [])
  ]) : '';

  return {
    name: names.length === 1 ? names[0] : '',
    brand: singleProduct ? field('brand') : '',
    modelNumber: singleProduct ? field('model', 'model number') : '',
    serialNumber: singleProduct ? field('serial', 'serial number', 's/n') : '',
    purchaseDate: validDate(date) ? date : '',
    warrantyMonths: validMonths(months) ? months : ''
  };
}

export function reviewErrors(draft) {
  return {
    name: draft.name.trim() ? '' : 'Enter a product name.',
    brand: draft.brand.trim() ? '' : 'Enter a brand.',
    purchaseDate: validDate(draft.purchaseDate.trim()) ? '' : 'Enter a valid YYYY-MM-DD date.',
    warrantyMonths: validMonths(draft.warrantyMonths.trim()) ? '' : 'Enter whole months from 1 to 120.'
  };
}
