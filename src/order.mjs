/**
 * Verbatim English text of the UP FDA order dated 01 October 2026, as supplied
 * in the project requirements. Only the surrounding presentation is localised;
 * this wording is never translated or paraphrased.
 */

export const transcript = {
  office:
    'Office of the Commissioner, Food Safety and Drug Administration, Uttar Pradesh (U.P.), Lucknow',
  letterNo: 'F.S.D.A./A.K./2026-27/838',
  letterNote: 'number handwritten',
  date: '01/10/2026',
  title: 'ORDER',
  dpcoLead: 'Paragraph 25 of the Drug Price Control Order (DPCO), 2013 provides that:',
  dpcoQuote:
    '"Every retailer and dealer shall display the price list, as furnished by the manufacturer or importer, at a conspicuous place on the premises where he carries on business, so that it is easily accessible to any person wishing to see or know it."',
  dpcoSource: 'Paragraph 25, Drug Price Control Order (DPCO), 2013',
  beforeDirections: [
    'The above provision of the DPCO applies to all pharmacies, including hospital pharmacies.',
    'The facts found during enforcement action taken by UPFSDA in recent months make it clear that licensed firms are not taking the action required under this provision. It has come to light during inspection/enforcement that drug manufacturers, marketers and stockists give heavy discounts to pharmacies located in various hospitals and sell medicines to them at rates far below the Maximum Retail Price (MRP), but no benefit of this discount reaches patients. The MRP of many medicines has been found to be several multiples of their purchase price, and pharmacies sell medicines to patients at prices far higher than their own purchase price.',
    'Such a wide gap between the purchase price of medicines and their MRP/selling price also gives rise to the apprehension that the medicines may be counterfeit/spurious.',
    "It is noteworthy that the Hon'ble Supreme Court has also taken cognizance of these facts in W.P.(C) No. 717/2026, Sanjay Kulshreshtha vs. Union of India, and other cases.",
    'In view of the above facts, and in exercise of the powers conferred by Sections 18(B), 22(1)(cca) and 22(1)(d) of the Drugs and Cosmetics Act, 1940, all pharmacy licence holders located in the State are hereby directed as follows:'
  ],
  direction1Lead: 'It shall be mandatory for every pharmacy (Retail) to set up a public website and display the following information on it:',
  direction1Items: [
    'Licence details (name of the pharmacy, licence number, name of the licence holder and address of the licensed premises).',
    'Details of the pharmacist appointed by the pharmacy (firm/hospital): name, registration number and photograph.',
    'Stock details (weekly).'
  ],
  direction2: 'The above information shall be updated regularly.',
  direction3Lead:
    'Pharmacies operating within hospital premises, or operated for hospital in-patients, where patients have no practical alternative for buying medicines/medical devices/nutraceuticals, must display their price list on the website in the following format:',
  formatColumns: [
    'Manufacturer name',
    'Brand name',
    'Generic drug name',
    'PTR: Price to Retail (Hospital)',
    'PTC: Price to Consumer'
  ],
  direction3Defs: [
    {
      term: 'a. "Price to Retail"',
      text: 'means the rate at which the hospital pharmacy purchases medicines from the manufacturer/marketer.'
    },
    {
      term: 'b. "Price to Consumer"',
      text: 'means the price fixed by the hospital pharmacy for sale to the patient.'
    }
  ],
  direction4:
    'It shall be mandatory for all pharmacies to prominently display the website URL at their counter and to make it available to customers through an app, QR code, etc.',
  closing: [
    'UPFSDA is issuing the above directions in the wider public interest, keeping in view the uninterrupted supply of safe and quality medicines. This is not a price control order; it is based on self-disclosure of necessary information by pharmacies in the public interest.'
  ],
  letterLine:
    'Letter No.: F.S.D.A./A.K./2026-27/ (number left blank), of even date.',
  forwardedLabel: 'Copy forwarded to the following for information and necessary action:',
  forwarded: [
    'Secretary, Food Safety and Drug Administration, U.P., Lucknow.',
    'All Divisional Commissioners, U.P.',
    'Additional Commissioner (Administration), Food Safety and Drug Administration, U.P., Lucknow.',
    'All District Magistrates, U.P.',
    'Deputy Commissioner (Drugs), Food Safety and Drug Administration, U.P., Lucknow.',
    'All Assistant Commissioners (Drugs), Office of the Divisional Commissioner, Food Safety and Drug Administration, U.P.',
    'All Drug Inspectors, Office of the District Magistrate, Food Safety and Drug Administration, U.P., with the direction to ensure that a copy of the said order reaches all pharmacies in their area of work.',
    'All Chemist & Drugist Associations, U.P.',
    'Guard file.'
  ]
};
