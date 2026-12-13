export const people = {
  aino: { name: 'Aino', role: 'Student', med: true },
  pentti: { name: 'Pentti', role: 'Retired', med: true },
  dani: { name: 'Dani', role: 'Driver', med: false, driver: true },
  noor: { name: 'Noor', role: 'New', med: false },
  sari: { name: 'Sari', role: 'Coordinator', med: true, coord: true },
};
const miro = 'Miro bites when picked up.';
const patka = 'Pätkä: medicine at 18:00.';
export const shifts = [
  { id: 'm14', day: 'Mon 14 Dec', time: '7–10', title: 'Morning feeding and cleaning', places: 2, who: ['aino', 'pentti'], notes: [miro] },
  { id: 'e14', day: 'Mon 14 Dec', time: '17–19', title: 'Evening feeding', places: 2, who: [], med: true, notes: [patka] },
  { id: 'm15', day: 'Tue 15 Dec', time: '7–10', title: 'Morning feeding and cleaning', places: 2, who: ['pentti'], notes: [miro] },
  { id: 'v16', day: 'Wed 16 Dec', time: '13–15', title: 'Vet trip', places: 1, who: [], driver: true,
    vet: { Cat: 'Miro', Carrier: 'Blue carrier, shelf 2', Clinic: 'Example Vet Clinic', Address: 'Esimerkkikatu 1, Kuopio' }, notes: [miro] },
  { id: 'e17', day: 'Thu 17 Dec', time: '17–19', title: 'Evening feeding', places: 2, who: ['aino'], med: true, notes: [patka] },
  { id: 'a19', day: 'Sat 19 Dec', time: '12–15', title: 'Adoption visits', places: 2, who: ['noor'], notes: [] },
  { id: 'k19', day: 'Sat 19 Dec', time: 'all week', title: 'Kitten foster at home', places: 1, who: [], notes: [] },
];
