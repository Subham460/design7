/**
 * Single source of truth for the Awadh Hospital Pharmacy demonstration record.
 * Every visible date, count, price and identifier on the generated pages comes
 * from this file (directly or through src/i18n.mjs). All content is fictional
 * sample data until replaced by a real pharmacy's records.
 */

export const SITE_URL = 'https://subham460.github.io/design7/';
export const DEMO = true;

export const pharmacy = {
  name: 'Awadh Hospital Pharmacy',
  shortName: 'Awadh Pharmacy',
  holder: 'Smt. Meera Srivastava',
  address:
    'Shop No. G-04, Ground Floor, Awadh Multispeciality Hospital, Sector 14, Gomti Nagar, Lucknow, Uttar Pradesh 226010',
  shortLocation: 'Gomti Nagar, Lucknow 226010',
  licences: [
    { form: 'Form 20', number: 'LKO/20/2026/01847' },
    { form: 'Form 21', number: 'LKO/21/2026/01848' },
    { form: 'Form 20F', number: 'LKO/20F/2026/01849' }
  ],
  phoneDisplay: '+91 90000 00000',
  phoneHref: 'tel:+919000000000',
  email: 'records@awadhpharmacy.in',
  whatsapp: 'https://wa.me/919000000000'
};

export const order = {
  dateISO: '2026-10-01',
  letterNo: 'F.S.D.A./A.K./2026-27/838',
  signedBy: 'Dr. Roshan Jacob',
  signedRole: 'Commissioner'
};

export const dates = {
  stockUpdatedISO: '2026-12-28',
  stockNextISO: '2027-01-04',
  priceEffectiveISO: '2026-12-28'
};

export const pharmacists = [
  {
    id: 'ananya',
    name: 'Dr. Ananya Tripathi',
    roleKey: 'pharmacistInCharge',
    registration: 'UP/SPC/2014/04821',
    consentISO: '2026-08-14',
    photo: 'assets/img/pharmacist-ananya.webp'
  },
  {
    id: 'rohan',
    name: 'Rohan Srivastava',
    roleKey: 'hospitalPharmacist',
    registration: 'UP/SPC/2018/11276',
    consentISO: '2026-09-02',
    photo: 'assets/img/pharmacist-rohan.webp'
  }
];

const f = (en, hi) => ({ en, hi });

/** Weekly stock: 28 items — 20 in stock, 6 low, 2 out of stock. */
export const stock = [
  { name: 'Paracetamol 650 mg', form: f('Tablet · strip of 15', 'टैबलेट · 15 की पट्टी'), category: f('Pain & fever', 'दर्द और बुखार'), status: 'in' },
  { name: 'Aceclofenac 100 mg + Paracetamol 325 mg', form: f('Tablet · strip of 10', 'टैबलेट · 10 की पट्टी'), category: f('Pain & fever', 'दर्द और बुखार'), status: 'in' },
  { name: 'Pantoprazole 40 mg', form: f('Tablet · strip of 15', 'टैबलेट · 15 की पट्टी'), category: f('Gastro', 'पेट और पाचन'), status: 'in' },
  { name: 'Ondansetron 4 mg', form: f('Tablet · strip of 10', 'टैबलेट · 10 की पट्टी'), category: f('Gastro', 'पेट और पाचन'), status: 'low' },
  { name: 'Amoxicillin 500 mg', form: f('Capsule · strip of 10', 'कैप्सूल · 10 की पट्टी'), category: f('Antibiotics', 'एंटीबायोटिक'), status: 'in' },
  { name: 'Azithromycin 500 mg', form: f('Tablet · strip of 5', 'टैबलेट · 5 की पट्टी'), category: f('Antibiotics', 'एंटीबायोटिक'), status: 'low' },
  { name: 'Ceftriaxone 1 g', form: f('Injection · vial with diluent', 'इंजेक्शन · डिल्यूएंट सहित शीशी'), category: f('Antibiotics', 'एंटीबायोटिक'), status: 'in' },
  { name: 'Metronidazole 400 mg', form: f('Tablet · strip of 15', 'टैबलेट · 15 की पट्टी'), category: f('Antibiotics', 'एंटीबायोटिक'), status: 'in' },
  { name: 'Metformin 500 mg', form: f('Tablet · strip of 20', 'टैबलेट · 20 की पट्टी'), category: f('Diabetes', 'मधुमेह'), status: 'in' },
  { name: 'Glimepiride 2 mg', form: f('Tablet · strip of 10', 'टैबलेट · 10 की पट्टी'), category: f('Diabetes', 'मधुमेह'), status: 'in' },
  { name: 'Insulin glargine 100 IU/mL', form: f('Pre-filled pen · 3 mL', 'प्री-फिल्ड पेन · 3 mL'), category: f('Diabetes', 'मधुमेह'), status: 'low' },
  { name: 'Atorvastatin 10 mg', form: f('Tablet · strip of 15', 'टैबलेट · 15 की पट्टी'), category: f('Cardiac', 'हृदय'), status: 'in' },
  { name: 'Telmisartan 40 mg', form: f('Tablet · strip of 15', 'टैबलेट · 15 की पट्टी'), category: f('Cardiac', 'हृदय'), status: 'in' },
  { name: 'Amlodipine 5 mg', form: f('Tablet · strip of 15', 'टैबलेट · 15 की पट्टी'), category: f('Cardiac', 'हृदय'), status: 'in' },
  { name: 'Aspirin 75 mg', form: f('Tablet · strip of 14', 'टैबलेट · 14 की पट्टी'), category: f('Cardiac', 'हृदय'), status: 'low' },
  { name: 'Salbutamol 100 mcg', form: f('Inhaler · 200 metered doses', 'इनहेलर · 200 मीटर्ड डोज़'), category: f('Respiratory', 'श्वसन'), status: 'in' },
  { name: 'Budesonide 200 mcg', form: f('Rotacaps · pack of 30', 'रोटाकैप्स · 30 का पैक'), category: f('Respiratory', 'श्वसन'), status: 'low' },
  { name: 'Montelukast 10 mg + Levocetirizine 5 mg', form: f('Tablet · strip of 10', 'टैबलेट · 10 की पट्टी'), category: f('Respiratory', 'श्वसन'), status: 'in' },
  { name: 'Levothyroxine 50 mcg', form: f('Tablet · strip of 30', 'टैबलेट · 30 की पट्टी'), category: f('Hormonal', 'हार्मोन'), status: 'in' },
  { name: 'Vitamin D3 60,000 IU', form: f('Sachet · pack of 4', 'सैशे · 4 का पैक'), category: f('Nutraceuticals', 'पोषण और टॉनिक'), status: 'in' },
  { name: 'Oral rehydration salts 21.8 g', form: f('Sachet · pack of 5', 'सैशे · 5 का पैक'), category: f('Nutraceuticals', 'पोषण और टॉनिक'), status: 'in' },
  { name: 'Iron + Folic Acid', form: f('Tablet · strip of 30', 'टैबलेट · 30 की पट्टी'), category: f('Nutraceuticals', 'पोषण और टॉनिक'), status: 'out' },
  { name: 'Digital thermometer', form: f('Flexible tip · 1 unit', 'फ्लेक्सिबल टिप · 1 यूनिट'), category: f('Medical devices', 'चिकित्सा उपकरण'), status: 'in' },
  { name: 'Glucometer test strips', form: f('Pack of 25 strips', '25 स्ट्रिप का पैक'), category: f('Medical devices', 'चिकित्सा उपकरण'), status: 'low' },
  { name: 'Pulse oximeter', form: f('Fingertip · 1 unit', 'फिंगरटिप · 1 यूनिट'), category: f('Medical devices', 'चिकित्सा उपकरण'), status: 'out' },
  { name: 'N95 respirator masks', form: f('Pack of 5', '5 का पैक'), category: f('Medical devices', 'चिकित्सा उपकरण'), status: 'in' },
  { name: 'Sterile gauze dressing 10 × 10 cm', form: f('Pack of 5', '5 का पैक'), category: f('Medical devices', 'चिकित्सा उपकरण'), status: 'in' },
  { name: 'Hand sanitizer 500 mL', form: f('Pump bottle · 70% alcohol', 'पंप बोतल · 70% अल्कोहल'), category: f('Medical devices', 'चिकित्सा उपकरण'), status: 'in' }
];

/** Hospital price list: 20 fictional medicines, effective 28 December 2026. */
export const prices = [
  { manufacturer: 'Arogya Labs Pvt. Ltd.', brand: 'Arogya-P 650', generic: 'Paracetamol 650 mg tablet', ptr: 22.4, ptc: 26.0 },
  { manufacturer: 'Arogya Labs Pvt. Ltd.', brand: 'Arogya-Ace SP', generic: 'Aceclofenac 100 mg + Paracetamol 325 mg tablet', ptr: 74.0, ptc: 86.0 },
  { manufacturer: 'Ganga Therapeutics', brand: 'Ganga-Pant 40', generic: 'Pantoprazole 40 mg tablet', ptr: 68.5, ptc: 79.0 },
  { manufacturer: 'Ganga Therapeutics', brand: 'Ganga-On 4', generic: 'Ondansetron 4 mg tablet', ptr: 31.2, ptc: 36.0 },
  { manufacturer: 'Kashi Life Sciences', brand: 'Kashi-Mox 500', generic: 'Amoxicillin 500 mg capsule', ptr: 86.0, ptc: 99.0 },
  { manufacturer: 'Kashi Life Sciences', brand: 'Kashi-Zith 500', generic: 'Azithromycin 500 mg tablet', ptr: 112.0, ptc: 129.0 },
  { manufacturer: 'Saryu Pharma', brand: 'Saryu-Cef 1g', generic: 'Ceftriaxone 1 g injection', ptr: 348.0, ptc: 399.0 },
  { manufacturer: 'Saryu Pharma', brand: 'Saryu-Met 400', generic: 'Metronidazole 400 mg tablet', ptr: 24.0, ptc: 28.0 },
  { manufacturer: 'Awadh Biotech', brand: 'Awadh-Met 500', generic: 'Metformin 500 mg tablet', ptr: 34.5, ptc: 40.0 },
  { manufacturer: 'Awadh Biotech', brand: 'Awadh-Gli 2', generic: 'Glimepiride 2 mg tablet', ptr: 79.0, ptc: 92.0 },
  { manufacturer: 'Awadh Biotech', brand: 'Awadh-Glar 100', generic: 'Insulin glargine 100 IU/mL pen', ptr: 690.0, ptc: 780.0 },
  { manufacturer: 'Tulsipur Healthcare', brand: 'Tulsi-Stat 10', generic: 'Atorvastatin 10 mg tablet', ptr: 92.0, ptc: 105.0 },
  { manufacturer: 'Tulsipur Healthcare', brand: 'Tulsi-Tel 40', generic: 'Telmisartan 40 mg tablet', ptr: 64.0, ptc: 74.0 },
  { manufacturer: 'Tulsipur Healthcare', brand: 'Tulsi-Aml 5', generic: 'Amlodipine 5 mg tablet', ptr: 26.0, ptc: 30.0 },
  { manufacturer: 'Gomti Formulations', brand: 'Gomti-Asp 75', generic: 'Aspirin 75 mg tablet', ptr: 18.0, ptc: 21.0 },
  { manufacturer: 'Gomti Formulations', brand: 'Gomti-Sal 100', generic: 'Salbutamol 100 mcg inhaler', ptr: 138.0, ptc: 159.0 },
  { manufacturer: 'Bundelkhand Labs', brand: 'Bundel-Bud 200', generic: 'Budesonide 200 mcg rotacap', ptr: 196.0, ptc: 225.0 },
  { manufacturer: 'Bundelkhand Labs', brand: 'Bundel-Mont LC', generic: 'Montelukast 10 mg + Levocetirizine 5 mg tablet', ptr: 142.0, ptc: 164.0 },
  { manufacturer: 'Kashi Life Sciences', brand: 'Kashi-Thy 50', generic: 'Levothyroxine 50 mcg tablet', ptr: 118.0, ptc: 136.0 },
  { manufacturer: 'Arogya Labs Pvt. Ltd.', brand: 'Arogya-D3 60K', generic: 'Cholecalciferol 60,000 IU sachet', ptr: 39.0, ptc: 45.0 }
];

export const counts = {
  stock: stock.length,
  stockIn: stock.filter((item) => item.status === 'in').length,
  stockLow: stock.filter((item) => item.status === 'low').length,
  stockOut: stock.filter((item) => item.status === 'out').length,
  prices: prices.length,
  pharmacists: pharmacists.length
};
