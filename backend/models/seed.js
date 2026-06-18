module.exports = function seedDatabase(db) {
  const roomCount = db.prepare('SELECT COUNT(*) AS c FROM rooms').get().c;
  if (roomCount > 0) return;

  const insertRoom = db.prepare(
    'INSERT INTO rooms (number, type, floor, ratePerNight, status) VALUES (?, ?, ?, ?, ?)'
  );

  const roomDefs = [
    // Floor 1
    ['101', 'single', 1, 89,  'available'],
    ['102', 'single', 1, 89,  'available'],
    ['103', 'double', 1, 129, 'occupied'],
    ['104', 'double', 1, 129, 'occupied'],
    ['105', 'double', 1, 129, 'cleaning'],
    // Floor 2
    ['201', 'single', 2, 89,  'occupied'],
    ['202', 'single', 2, 89,  'available'],
    ['203', 'double', 2, 129, 'available'],
    ['204', 'double', 2, 129, 'maintenance'],
    ['205', 'deluxe', 2, 199, 'occupied'],
    // Floor 3
    ['301', 'double', 3, 129, 'available'],
    ['302', 'double', 3, 129, 'occupied'],
    ['303', 'deluxe', 3, 199, 'occupied'],
    ['304', 'deluxe', 3, 199, 'available'],
    ['305', 'suite',  3, 299, 'occupied'],
    // Floor 4
    ['401', 'deluxe', 4, 199, 'available'],
    ['402', 'deluxe', 4, 199, 'cleaning'],
    ['403', 'suite',  4, 299, 'available'],
    ['404', 'suite',  4, 299, 'occupied'],
    ['405', 'suite',  4, 299, 'available'],
  ];

  const insertRoomTx = db.transaction(() => {
    for (const [number, type, floor, rate, status] of roomDefs) {
      insertRoom.run(number, type, floor, rate, status);
    }
  });
  insertRoomTx();

  const insertGuest = db.prepare(
    'INSERT INTO guests (firstName, lastName, email, phone, idNumber) VALUES (?, ?, ?, ?, ?)'
  );

  const guestDefs = [
    ['James',   'Harrison',  'james.harrison@email.com',  '+1-555-0101', 'PP-US-44821'],
    ['Sophia',  'Nguyen',    'sophia.nguyen@email.com',   '+1-555-0102', 'PP-US-77345'],
    ['Oliver',  'Patel',     'oliver.patel@email.com',    '+44-7911-0234','PP-GB-12233'],
    ['Emma',    'Williams',  'emma.williams@email.com',   '+1-555-0104', 'PP-US-98812'],
    ['Liam',    'Kowalski',  'liam.kowalski@email.com',   '+48-600-112233','PP-PL-55671'],
    ['Ava',     'Martinez',  'ava.martinez@email.com',    '+1-555-0106', 'PP-US-31156'],
    ['Noah',    'Chen',      'noah.chen@email.com',       '+1-555-0107', 'PP-US-66234'],
    ['Isabella','Rossi',     'isabella.rossi@email.com',  '+39-340-1234567','PP-IT-88891'],
    ['Ethan',   'Kim',       'ethan.kim@email.com',       '+82-10-9988-1234','PP-KR-20045'],
    ['Mia',     'Thompson',  'mia.thompson@email.com',    '+1-555-0110', 'PP-US-47729'],
    ['Lucas',   'Müller',    'lucas.muller@email.com',    '+49-170-9988776','PP-DE-33412'],
    ['Charlotte','Davis',    'charlotte.davis@email.com', '+1-555-0112', 'PP-US-91120'],
  ];

  const insertGuestTx = db.transaction(() => {
    for (const g of guestDefs) insertGuest.run(...g);
  });
  insertGuestTx();

  const insertRes = db.prepare(
    `INSERT INTO reservations (guestId, roomId, checkInDate, checkOutDate, status, adults, children, notes, actualCheckIn, actualCheckOut)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  // roomId mapping: 101=1, 102=2, 103=3, ... (sequential from roomDefs)
  const resDefs = [
    // checked_in today
    [1,  3,  '2026-06-18', '2026-06-22', 'checked_in',  2, 0, 'Early arrival requested', '2026-06-18T08:30:00.000Z', null],
    [2,  4,  '2026-06-18', '2026-06-21', 'checked_in',  2, 1, 'Crib requested',          '2026-06-18T09:45:00.000Z', null],
    [3,  6,  '2026-06-17', '2026-06-20', 'checked_in',  1, 0, null,                      '2026-06-17T14:00:00.000Z', null],
    [4,  10, '2026-06-16', '2026-06-19', 'checked_in',  2, 0, 'Anniversary — flowers',  '2026-06-16T15:00:00.000Z', null],
    [5,  12, '2026-06-18', '2026-06-24', 'checked_in',  1, 0, null,                      '2026-06-18T10:00:00.000Z', null],
    [6,  13, '2026-06-15', '2026-06-19', 'checked_in',  2, 2, 'Family package',          '2026-06-15T12:00:00.000Z', null],
    [7,  15, '2026-06-14', '2026-06-20', 'checked_in',  2, 0, 'Business trip',           '2026-06-14T13:30:00.000Z', null],
    [8,  20, '2026-06-17', '2026-06-22', 'checked_in',  2, 0, 'Honeymoon suite',         '2026-06-17T16:00:00.000Z', null],
    // confirmed – arriving today
    [9,  1,  '2026-06-18', '2026-06-21', 'confirmed',   1, 0, null,                      null, null],
    [10, 7,  '2026-06-18', '2026-06-20', 'confirmed',   2, 0, 'Late check-in ~10pm',     null, null],
    // confirmed – future
    [11, 2,  '2026-06-20', '2026-06-23', 'confirmed',   1, 0, null,                      null, null],
    [12, 8,  '2026-06-21', '2026-06-25', 'confirmed',   2, 1, null,                      null, null],
    // checked_out
    [1,  5,  '2026-06-12', '2026-06-16', 'checked_out', 2, 0, null,                      '2026-06-12T14:00:00.000Z', '2026-06-16T11:00:00.000Z'],
    [3,  9,  '2026-06-10', '2026-06-14', 'checked_out', 1, 0, null,                      '2026-06-10T15:00:00.000Z', '2026-06-14T10:00:00.000Z'],
    [5,  11, '2026-06-08', '2026-06-11', 'checked_out', 2, 0, null,                      '2026-06-08T13:00:00.000Z', '2026-06-11T11:30:00.000Z'],
    // cancelled
    [6,  16, '2026-06-22', '2026-06-25', 'cancelled',   2, 0, 'Cancelled by guest',      null, null],
  ];

  const insertResTx = db.transaction(() => {
    for (const r of resDefs) insertRes.run(...r);
  });
  insertResTx();

  const insertFolio = db.prepare(
    'INSERT INTO folio (reservationId, description, amount, type) VALUES (?, ?, ?, ?)'
  );

  const folioDefs = [
    // res 1 – 4 nights double = 4×129=516 room + extras
    [1, 'Room 103 – 4 nights × $129',   516.00, 'room'],
    [1, 'Room service – dinner',           42.50, 'food'],
    [1, 'Minibar',                          18.00, 'minibar'],
    // res 2 – 3 nights double
    [2, 'Room 104 – 3 nights × $129',   387.00, 'room'],
    [2, 'Breakfast (3 days)',               45.00, 'food'],
    [2, 'Laundry service',                  22.00, 'laundry'],
    // res 3 – 3 nights single
    [3, 'Room 201 – 3 nights × $89',    267.00, 'room'],
    [3, 'Minibar',                          12.00, 'minibar'],
    // res 4 – 3 nights deluxe
    [4, 'Room 205 – 3 nights × $199',   597.00, 'room'],
    [4, 'Spa treatment',                    80.00, 'other'],
    [4, 'Room service – breakfast',         35.00, 'food'],
    [4, 'Minibar',                          24.00, 'minibar'],
    // res 5 – 6 nights double
    [5, 'Room 302 – 6 nights × $129',   774.00, 'room'],
    [5, 'Restaurant (2 dinners)',           88.00, 'food'],
    // res 6 – 4 nights deluxe
    [6, 'Room 303 – 4 nights × $199',   796.00, 'room'],
    [6, 'Breakfast (4 days)',               72.00, 'food'],
    [6, 'Laundry',                          30.00, 'laundry'],
    // res 7 – 6 nights suite
    [7, 'Room 305 – 6 nights × $299',  1794.00, 'room'],
    [7, 'Business center',                  50.00, 'other'],
    [7, 'Room service (multiple)',         110.00, 'food'],
    // res 8 – 5 nights suite
    [8, 'Room 405 – 5 nights × $299',  1495.00, 'room'],
    [8, 'Champagne on arrival',             45.00, 'minibar'],
    [8, 'Couples spa',                     160.00, 'other'],
    // checked out res 13 – 4 nights double
    [13, 'Room 105 – 4 nights × $129',  516.00, 'room'],
    [13, 'Minibar',                          9.50, 'minibar'],
    // checked out res 14 – 4 nights single
    [14, 'Room 203 – 4 nights × $89',   356.00, 'room'],
    [14, 'Room service',                    28.00, 'food'],
    // checked out res 15 – 3 nights double
    [15, 'Room 301 – 3 nights × $129',  387.00, 'room'],
  ];

  const insertFolioTx = db.transaction(() => {
    for (const f of folioDefs) insertFolio.run(...f);
  });
  insertFolioTx();

  console.log('Database seeded with sample hotel data.');
};
