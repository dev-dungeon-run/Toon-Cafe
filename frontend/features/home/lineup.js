// Programs and weekly lineup for the home-page TV guide.
//
// When the café server lists real airings (admin → "Airing schedules"), the
// guide shows those. Until then it falls back to SAMPLE lineup below, which the
// page labels clearly as a sample — these are not real broadcast times.

// Image paths are relative to the site root and resolved with assetUrl().
export const PROGRAMS = [
  {
    key: "adventure-time",
    id: "0f7608db-c3e5-4e1f-b2f6-39817600a001",
    title: "Adventure Time",
    type: "show",
    poster: "images/showTimesImg/airingShows/AdventureTime.jpg",
    wide: "images/showTimesImg/fanFavoritsCarasoul/AdventureTimeFF.jpg",
    blurb: "Finn and Jake roam the Land of Ooo looking for adventure — and it usually finds them first."
  },
  {
    key: "gumball",
    id: "0f7608db-c3e5-4e1f-b2f6-39817600a002",
    title: "The Amazing World of Gumball",
    type: "show",
    poster: "images/showTimesImg/theaterRoomShowsCarousel/AmazingWorldOfGumball.jpg",
    wide: "images/showTimesImg/fanFavoritsCarasoul/AmazingWorldOfGumball.jpg",
    blurb: "A blue cat and his goldfish brother turn ordinary days in Elmore into total chaos."
  },
  {
    key: "regular-show",
    id: "0f7608db-c3e5-4e1f-b2f6-39817600a003",
    title: "Regular Show",
    type: "show",
    poster: "images/showTimesImg/fanFavoritsCarasoul/regularShow.jpg",
    wide: "images/showTimesImg/fanFavoritsCarasoul/regularShow.jpg",
    blurb: "Two park groundskeepers just want to slack off. The universe rarely lets them."
  },
  {
    key: "over-the-garden-wall",
    id: null,
    title: "Over the Garden Wall",
    type: "show",
    poster: "images/showTimesImg/theaterRoomShowsCarousel/OverTheGardenWall.jpg",
    wide: null,
    blurb: "Two brothers lost in a strange autumn forest try to find their way back home."
  },
  {
    key: "big-hero-6",
    id: "0f7608db-c3e5-4e1f-b2f6-39817600a004",
    title: "Big Hero 6",
    type: "movie",
    poster: "images/showTimesImg/theaterRoomMoviesCarousel/BigHero6.jpg",
    wide: null,
    blurb: "A young inventor and a huggable healthcare robot team up to protect San Fransokyo."
  },
  {
    key: "incredibles-2",
    id: "0f7608db-c3e5-4e1f-b2f6-39817600a005",
    title: "Incredibles 2",
    type: "movie",
    poster: "images/showTimesImg/theaterRoomMoviesCarousel/Incedibles2.jpg",
    wide: null,
    blurb: "The super-powered Parr family juggles saving the city with everyday family life."
  },
  {
    key: "iron-giant",
    id: "0f7608db-c3e5-4e1f-b2f6-39817600a006",
    title: "The Iron Giant",
    type: "movie",
    poster: "images/showTimesImg/airingShows/TheIronGiant.jpg",
    wide: null,
    blurb: "A curious boy befriends a giant robot from outer space in a sleepy 1950s town."
  }
];

export const FEATURED_KEYS = ["adventure-time", "gumball", "regular-show", "incredibles-2", "big-hero-6"];

export const PERIODS = [
  { id: "morning", label: "Morning", range: "6 AM – 12 PM", from: 6, to: 12, icon: "☀" },
  { id: "afternoon", label: "Afternoon", range: "12 PM – 6 PM", from: 12, to: 18, icon: "☼" },
  { id: "night", label: "Night", range: "6 PM – 11 PM", from: 18, to: 23, icon: "☾" }
];

const SHOW_KEYS = PROGRAMS.filter((program) => program.type === "show").map((program) => program.key);
const MOVIE_KEYS = PROGRAMS.filter((program) => program.type === "movie").map((program) => program.key);

// Slot templates as [start, end] in "HH:MM"; "show" slots rotate through the
// shows and "movie" slots through the movies, shifted by weekday.
const SLOTS = [
  ["show", "06:00", "06:30"],
  ["show", "06:30", "07:00"],
  ["show", "07:00", "08:00"],
  ["show", "09:00", "10:00"],
  ["show", "11:00", "11:30"],
  ["show", "12:30", "13:30"],
  ["movie", "14:00", "15:45"],
  ["show", "16:00", "17:00"],
  ["movie", "18:00", "19:45"],
  ["show", "20:00", "20:30"],
  ["movie", "21:00", "22:50"]
];

// Saturday morning gets a cartoon marathon, because of course it does.
const SATURDAY_EXTRA = [
  ["show", "08:00", "09:00"],
  ["show", "10:00", "11:00"]
];

function atTime(date, time) {
  const [hours, minutes] = time.split(":").map(Number);
  const result = new Date(date);
  result.setHours(hours, minutes, 0, 0);
  return result;
}

export function sampleLineupFor(date) {
  const day = date.getDay();
  const slots = day === 6 ? [...SLOTS, ...SATURDAY_EXTRA] : SLOTS;
  let showIndex = day;
  let movieIndex = day;

  return slots
    .map(([kind, start, end]) => {
      const pool = kind === "movie" ? MOVIE_KEYS : SHOW_KEYS;
      const key = kind === "movie" ? pool[movieIndex++ % pool.length] : pool[showIndex++ % pool.length];
      return { key, startsAt: atTime(date, start), endsAt: atTime(date, end) };
    })
    .sort((left, right) => left.startsAt - right.startsAt);
}
