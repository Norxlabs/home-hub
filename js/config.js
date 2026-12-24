/* ===== Home Hub settings: the file you edit most often ===== */
/* WEATHER_DEMO: true shows sample weather. false uses real weather (Open-Meteo, no key needed).
   LAT / LON: your home's coordinates. Leave null to use this device's location instead.
   UNIT: 'fahrenheit' or 'celsius'.
   The Supabase URL and anon key are meant to be public. Row-level security protects the data.
   Never put a service-role key, client secret or private key in this file. */
const CONFIG={
 IMPORT_URL:'',
 WEATHER_DEMO:false,
 ALLOW_SIGNUP:false,
 ALLOW_DEMO:false,
 VAPID_PUBLIC:'BG6hb7bY9zr815wwtDKl2NW2YHd0Pk0FB1ND9GHKNT5GKMZGeWCkgLh7mJeT3j109FKrnf5nRpmEpierulFXucI',
 SUPABASE_URL:'https://himutblvibrjfigjmnzn.supabase.co',
 SUPABASE_KEY:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhpbXV0Ymx2aWJyamZpZ2ptbnpuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3MzQ3NTQsImV4cCI6MjExMzMxMDc1NH0.F1P7Hwlz2GEdbnBdULttYobNR3HDgoSCbZMPyDr_JE8',
 LAT:null,
 LON:null,
 UNIT:'fahrenheit',
 PEOPLE:['Me','Partner']
};
