/**
 * Everything about the store lives here. Fields set to null are not known yet:
 * the site hides the matching button or line until a value is added.
 */
export const site = {
  name: "MKP's Waffle Cravings",
  tagline: 'Dip · Bite · Enjoy',
  description:
    "MKP's Waffle Cravings is a waffle shop in Anand Nagar Colony, Khairatabad, Hyderabad. Waffles, waffle sticks, dora cakes, bowl cakes, mini pancakes and fries.",

  // Contact: add to switch on the call and WhatsApp buttons.
  phone: null as string | null, // e.g. '+91 98765 43210'
  whatsapp: null as string | null, // digits with country code, e.g. '919876543210'
  instagram: null as string | null, // full link
  hours: null as string | null, // e.g. 'Every day, 11 am to 11 pm'

  address: {
    building: 'Renuka Apartment, Meeseva Lane',
    area: 'SVR Colony, Anand Nagar Colony',
    city: 'Khairatabad, Hyderabad',
    region: 'Telangana',
    pin: '500004',
    landmark: 'Near the HDFC Bank ATM',
  },
  // Google Maps pin for Renuka Apartment, opposite Anand Nagar Colony.
  geo: { lat: 17.4127421, lng: 78.4556232 },

  // Grand opening, from the launch poster. The notice changes itself after the day.
  opening: {
    startsAt: '2026-12-24T18:00:00+05:30',
    endsAt: '2026-12-24T23:59:00+05:30',
    before: 'Grand opening 24 December, 6 pm. Waffles from ₹20 on opening day.',
    during: 'Grand opening tonight. Waffles from ₹20, today only.',
    after: 'Now open in Anand Nagar Colony, Khairatabad.',
  },
};

const { lat, lng } = site.geo;
const place = encodeURIComponent('Renuka Apartment, Anand Nagar Colony, Khairatabad, Hyderabad 500004');
export const links = {
  directions: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
  embed: `https://www.google.com/maps?q=${place}&ll=${lat},${lng}&z=17&output=embed`,
};
