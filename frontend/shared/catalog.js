// The program catalog from database/seeds/001_programs.sql, for when the café
// server isn't reachable (GitHub Pages, demo mode). It carries no airing times.
export const PROGRAM_CATALOG = [
  ["0f7608db-c3e5-4e1f-b2f6-39817600a001", "show", "Adventure Time", "images/showTimesImg/airingShows/AdventureTime2.jpg"],
  ["0f7608db-c3e5-4e1f-b2f6-39817600a002", "show", "Amazing World of Gumball", "images/showTimesImg/theaterRoomShowsCarousel/AmazingWorldOfGumball.jpg"],
  ["0f7608db-c3e5-4e1f-b2f6-39817600a003", "show", "Regular Show", "images/showTimesImg/fanFavoritsCarasoul/regularShow.jpg"],
  ["0f7608db-c3e5-4e1f-b2f6-39817600a004", "movie", "Big Hero 6", "images/showTimesImg/theaterRoomMoviesCarousel/BigHero6.jpg"],
  ["0f7608db-c3e5-4e1f-b2f6-39817600a005", "movie", "Incredibles 2", "images/showTimesImg/theaterRoomMoviesCarousel/Incedibles2.jpg"],
  ["0f7608db-c3e5-4e1f-b2f6-39817600a006", "movie", "The Iron Giant", "images/showTimesImg/theaterRoomMoviesCarousel/TheIronGiant.jpg"]
].map(([id, type, title, imageUrl]) => ({ id, type, title, imageUrl, description: "", genres: [], schedules: [] }));
