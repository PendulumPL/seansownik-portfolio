const cinemaOrigin = "https://seansownik-web-myszo.pabloxds.chatgpt.site";

async function get(path, signal) {
  const response = await fetch(cinemaOrigin + path, { headers: { accept: "application/json" }, signal });
  if (!response.ok) throw new Error(`Cinema API HTTP ${response.status}`);
  return response.json();
}

export async function getCinemaCities(signal) {
  const { cities } = await get("/api/cinema/cities", signal);
  return cities;
}

export function getCinemaProgramme(city, date, signal) {
  return get(`/api/cinema/repertoire?city=${encodeURIComponent(city)}&date=${encodeURIComponent(date)}`, signal);
}
