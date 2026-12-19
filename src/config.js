// Inställningar du lätt kan ändra.

export const CONFIG = {
  // Alla tider räknas i svensk tid, oavsett var telefonen befinner sig
  tidszon: 'Europe/Stockholm',

  // Deadline för anmälan/avanmälan utan "sen"-markering.
  // dagarFore: 1 = dagen innan middagen. tid = klockslag (HH:MM).
  // Ändringar som görs efter detta markeras som sena (rött/överstruket).
  deadline: { dagarFore: 1, tid: '23:59' },

  // Vilken måltid appen hanterar just nu (lunch kan läggas till senare)
  maltid: 'middag',

  // Snabbval för middagstid när man lägger in mat (man kan alltid välja valfri tid)
  middagstider: ['17:30', '18:00', '18:30', '19:00'],

  // Hur ofta appen hämtar nya uppgifter när den är öppen (millisekunder)
  pollMs: 20000,
}
